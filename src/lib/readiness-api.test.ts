import { describe, it, expect, vi, afterEach } from "vitest";
import { handleReadinessLeadRequest } from "./readiness-api";
import type { SeatAlertsEnv } from "./seat-alerts-api";

let ipCounter = 0;
const nextIp = () => `198.51.100.${ipCounter++ % 250}`;

const body = {
  target: "master",
  pathway: "honours_16",
  english: "ielts",
  englishScore: "6.5",
  dsuIsee: "ready",
  name: "Tanvir",
  phone: "01712345678",
};

function leadRequest(payload: unknown, ip = nextIp(), method = "POST"): Request {
  const headers = { "Content-Type": "application/json", "cf-connecting-ip": ip };
  if (payload === undefined) {
    return new Request("https://it.alii.uk/api/eligibility/lead", { method, headers });
  }
  const text = typeof payload === "string" ? payload : JSON.stringify(payload);
  return new Request("https://it.alii.uk/api/eligibility/lead", { method, headers, body: text });
}

function crmEnv(status = 200) {
  const calls: Array<{ url: string; method: string; auth: string | null; body: string }> = [];
  const fetchMock = vi.fn(async (req: Request) => {
    calls.push({
      url: req.url,
      method: req.method,
      auth: req.headers.get("authorization"),
      body: await req.text(),
    });
    return new Response(JSON.stringify({ ok: true }), { status });
  });
  const env: SeatAlertsEnv = {
    WACRM: { fetch: fetchMock as unknown as (input: RequestInfo | URL, init?: RequestInit) => Promise<Response> },
    WACRM_API_KEY: "test-crm-key",
  };
  return { env, calls };
}

describe("handleReadinessLeadRequest", () => {
  afterEach(() => vi.restoreAllMocks());

  it("only accepts POST", async () => {
    const { env } = crmEnv();
    const res = await handleReadinessLeadRequest(leadRequest(undefined, nextIp(), "GET"), env);
    expect(res.status).toBe(405);
    expect(res.headers.get("allow")).toBe("POST");
  });

  it("rejects malformed JSON and invalid answers", async () => {
    const { env } = crmEnv();
    expect((await handleReadinessLeadRequest(leadRequest("{nope"), env)).status).toBe(400);
    expect((await handleReadinessLeadRequest(leadRequest({ ...body, pathway: "99" }), env)).status).toBe(400);
  });

  it("rejects a phone number that is not a Bangladeshi WhatsApp number", async () => {
    const { env, calls } = crmEnv();
    const res = await handleReadinessLeadRequest(leadRequest({ ...body, phone: "12345" }), env);
    expect(res.status).toBe(400);
    expect(calls).toHaveLength(0);
  });

  it("creates the contact in the CRM with readiness tags and never calls a messaging endpoint", async () => {
    const { env, calls } = crmEnv();
    const res = await handleReadinessLeadRequest(leadRequest(body), env);
    expect(await res.json()).toEqual({ ok: true, synced: true });

    expect(calls).toHaveLength(1);
    const [call] = calls;
    expect(call?.method).toBe("POST");
    expect(call?.url).toMatch(/\/api\/v1\/contacts$/);
    expect(call?.auth).toBe("Bearer test-crm-key");
    const sent = JSON.parse(call?.body ?? "{}");
    expect(sent.phone).toBe("+8801712345678");
    expect(sent.name).toBe("Tanvir");
    expect(sent.tags).toEqual(["web-readiness", "readiness-master", "readiness-high", "dsu-ready"]);
    for (const c of calls) {
      expect(c.url).not.toMatch(/messages|send|graph\.facebook|template|broadcast/i);
    }
  });

  it("reports synced false without leaking CRM error text when the CRM rejects the lead", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { env } = crmEnv(500);
    const res = await handleReadinessLeadRequest(leadRequest(body), env);
    const text = await res.text();
    expect(res.status).toBe(200);
    expect(text).toBe('{"ok":true,"synced":false}');
  });

  it("succeeds without calling the CRM when no API key is configured", async () => {
    const { env, calls } = crmEnv();
    delete env.WACRM_API_KEY;
    const res = await handleReadinessLeadRequest(leadRequest(body), env);
    expect(await res.json()).toEqual({ ok: true, synced: false });
    expect(calls).toHaveLength(0);
  });

  it("rate limits repeated submissions from one IP", async () => {
    const { env } = crmEnv();
    const ip = nextIp();
    let last: Response | undefined;
    for (let i = 0; i < 11; i++) {
      last = await handleReadinessLeadRequest(leadRequest(body, ip), env);
    }
    expect(last?.status).toBe(429);
  });
});
