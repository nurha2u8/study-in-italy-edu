import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("@tanstack/react-start", () => ({ createServerOnlyFn: (fn: unknown) => fn }));
import { callAgentRouter, extractAgentRouterText, readAgentRouterResponse } from "./agentrouter";

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe("AgentRouter transport", () => {
  it("does not call the provider without a secure key", async () => {
    vi.stubEnv("AGENTROUTER_API_KEY", "");
    vi.stubEnv("AGENTROUTER_API_KEYS", "");
    const fetcher = vi.fn(); vi.stubGlobal("fetch", fetcher);
    expect(await callAgentRouter({ prompt: "Study in Italy" })).toBeNull();
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("reads all assistant output parts without including reasoning", () => {
    expect(extractAgentRouterText({ output: [
      { type: "reasoning", content: [{ text: "private reasoning" }] },
      { type: "message", content: [{ text: "Apply online" }, { text: "Check the official call" }] },
    ] })).toBe("Apply online\nCheck the official call");
  });
  it("parses split UTF-8 SSE deltas and an unterminated final event", async () => {
    const bytes = new TextEncoder().encode('data: {"type":"response.output_text.delta","delta":"বাংলা"}\n\ndata: {"type":"response.output_text.delta","delta":" reply"}');
    const stream = new ReadableStream({ start(controller) {
      controller.enqueue(bytes.slice(0, 63)); controller.enqueue(bytes.slice(63)); controller.close();
    } });
    expect(await readAgentRouterResponse(new Response(stream, { headers: { "content-type": "text/event-stream" } }))).toBe("বাংলা reply");
  });
  it("uses completed output when no deltas arrive", async () => {
    const event = { type: "response.completed", response: { output_text: "Official source" } };
    expect(await readAgentRouterResponse(new Response(`data: ${JSON.stringify(event)}\n\n`, {
      headers: { "content-type": "text/event-stream" },
    }))).toBe("Official source");
  });
  it("preserves Bengali input, includes recognized client header, and uses gpt-6.1-sol default", async () => {
    vi.stubEnv("AGENTROUTER_API_KEY", "test-only-credential"); vi.stubEnv("AGENTROUTER_API_KEYS", "");
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ output_text: "উত্তর" }), { headers: { "content-type": "application/json" } }));
    vi.stubGlobal("fetch", fetcher);
    const messages = [{ role: "user" as const, content: "মাস্টার্স এর জন্য কী লাগবে?" }];
    expect(await callAgentRouter({ messages })).toBe("উত্তর");
    const init = fetcher.mock.calls[0]?.[1] as RequestInit;
    expect(JSON.parse(String(init.body)).input).toEqual(messages);
    expect(JSON.parse(String(init.body)).stream).toBe(true);
    expect(JSON.parse(String(init.body)).model).toBe("gpt-6.1-sol");
    expect((init.headers as Record<string, string>)["User-Agent"]).toBe("RooCode/3.54.0");
    expect(fetcher.mock.calls[0]?.[0]).toBe("https://agentrouter.org/v1/responses");
  });
  it("rotates through configured keys upon 401/402/429 rate limits", async () => {
    vi.stubEnv("AGENTROUTER_API_KEYS", "key-1, key-2, key-3");
    const fetcher = vi.fn()
      .mockResolvedValueOnce(new Response("rate-limited", { status: 429 }))
      .mockResolvedValueOnce(new Response("exhausted", { status: 402 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ output_text: "Success on key 3" }), { headers: { "content-type": "application/json" } }));
    vi.stubGlobal("fetch", fetcher);
    expect(await callAgentRouter({ prompt: "Study in Italy" })).toBe("Success on key 3");
    expect(fetcher).toHaveBeenCalledTimes(3);
  });
  it("does not retry policy or malformed-request errors against alternate domains", async () => {
    vi.stubEnv("AGENTROUTER_API_KEY", "test-only-credential"); vi.stubEnv("AGENTROUTER_API_KEYS", "");
    const fetcher = vi.fn().mockResolvedValue(new Response("blocked", { status: 403 }));
    vi.stubGlobal("fetch", fetcher);
    expect(await callAgentRouter({ prompt: "Italian admissions" })).toBeNull();
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it("rejects failed streamed responses rather than showing partial answers", async () => {
    await expect(readAgentRouterResponse(new Response('data: {"type":"response.failed"}\n\n', {
      headers: { "content-type": "text/event-stream" },
    }))).rejects.toThrow("AgentRouter stream failed");
  });
});
describe("transport resource limits", () => {
  it("rejects oversized upstream responses before parsing", async () => {
    await expect(readAgentRouterResponse(new Response("x".repeat(70000)))).rejects.toMatchObject({ status: 413 });
  });
  it("caps simultaneous model calls and releases slots after failure", async () => {
    vi.stubEnv("AGENTROUTER_API_KEY", "test-only-credential");
    vi.stubEnv("AGENTROUTER_API_KEYS", "");
    let release!: () => void;
    const pending = new Promise<void>((resolve) => { release = resolve; });
    const fetcher = vi.fn(async () => { await pending; return new Response(null, { status: 503 }); });
    vi.stubGlobal("fetch", fetcher);
    const requests = Array.from({ length: 8 }, () => callAgentRouter({ prompt: "University" }));
    expect(await callAgentRouter({ prompt: "Overflow" })).toBeNull();
    expect(fetcher).toHaveBeenCalledTimes(8);
    release();
    await Promise.all(requests);
    await callAgentRouter({ prompt: "After release" });
    expect(fetcher).toHaveBeenCalledTimes(9);
  });
  it("caps model output and disables response storage", async () => {
    vi.stubEnv("AGENTROUTER_API_KEY", "test-only-credential");
    vi.stubEnv("AGENTROUTER_API_KEYS", "");
    const fetcher = vi.fn(async (_url: string, _init: RequestInit) => new Response(JSON.stringify({ output_text: "Reply" })));
    vi.stubGlobal("fetch", fetcher);
    await callAgentRouter({ prompt: "Scholarships" });
    const init = fetcher.mock.calls[0]?.[1] as RequestInit;
    expect(JSON.parse(String(init.body))).toMatchObject({ max_output_tokens: 2048, store: false });
  });

  it("supports XingchiAPI gpt-6.1-sol via AI_API_KEY, AI_BASE_URL, and AI_MODEL env vars", async () => {
    vi.stubEnv("AI_API_KEY", "test-only-xingchi-credential");
    vi.stubEnv("AI_BASE_URL", "https://api.xingchiapi.com/v1");
    vi.stubEnv("AI_MODEL", "gpt-6.1-sol");
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ output_text: "Italian admissions ready" }), {
        headers: { "content-type": "application/json" },
      })
    );
    vi.stubGlobal("fetch", fetcher);

    expect(await callAgentRouter({ prompt: "DSU scholarship info" })).toBe("Italian admissions ready");
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(fetcher.mock.calls[0]?.[0]).toBe("https://api.xingchiapi.com/v1/responses");
    const init = fetcher.mock.calls[0]?.[1] as RequestInit;
    const headers = init.headers as Record<string, string>;
    expect(headers["User-Agent"]).toBe("codex_cli_rs/0.39.0");
    expect(headers["x-openai-actor-authorization"]).toBe("local-image-extension");
    expect(JSON.parse(String(init.body))).toMatchObject({
      model: "gpt-6.1-sol",
      stream: true,
      store: false,
      tool_choice: "none",
      reasoning: { effort: "minimal" },
    });
  });
});
