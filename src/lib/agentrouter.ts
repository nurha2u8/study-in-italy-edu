import { readLimitedBody } from "./request-security";
/** AgentRouter Responses transport. Credentials are read only inside a server-only boundary. */
import { createServerOnlyFn } from "@tanstack/react-start";
import { getServerEnv } from "@/lib/server-env";

export interface MessageInput {
  role: "user" | "assistant" | "system";
  content: string;
}

const MAX_CONCURRENT_REQUESTS = 8;
let activeRequests = 0;

type JsonObject = Record<string, unknown>;
function object(value: unknown): JsonObject | undefined {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? value as JsonObject : undefined;
}

export function extractAgentRouterText(value: unknown): string {
  const data = object(value);
  if (!data || data["error"]) return "";
  if (typeof data["output_text"] === "string") return data["output_text"].trim();
  const output = Array.isArray(data["output"]) ? data["output"] : [];
  const text = output.flatMap((item: unknown) => {
    const message = object(item);
    if (!message || (message["type"] !== "message" && message["role"] !== "assistant")) return [];
    if (typeof message["content"] === "string") return [message["content"]];
    return (Array.isArray(message["content"]) ? message["content"] : []).flatMap((part: unknown) => {
      const content = object(part);
      return typeof content?.["text"] === "string" ? [content["text"]] : [];
    });
  }).join("\n");
  return text.trim();
}

export async function readAgentRouterResponse(response: Response, maxBytes = 65536): Promise<string> {
  const rawText = new TextDecoder("utf-8", { fatal: true }).decode(await readLimitedBody(response, maxBytes, 45000));
  if (!response.headers.get("content-type")?.includes("text/event-stream")) {
    return extractAgentRouterText(JSON.parse(rawText));
  }
  let text = "", completed = "";
  for (const line of rawText.split("\n")) {
    if (!line.startsWith("data:")) continue;
    const payload = line.slice(5).trim();
    if (!payload || payload === "[DONE]") continue;
    const event = object(JSON.parse(payload));
    if (event?.["type"] === "response.failed" || event?.["type"] === "error") throw new Error("AgentRouter stream failed");
    if (event?.["type"] === "response.output_text.delta" && typeof event["delta"] === "string") text += event["delta"];
    if (event?.["type"] === "response.completed") completed = extractAgentRouterText(event["response"]);
  }
  return (completed || text).trim();
}

export const callAgentRouter = createServerOnlyFn(async ({
  prompt, messages, instructions, model,
}: {
  prompt?: string;
  messages?: MessageInput[];
  instructions?: string;
  model?: string;
}): Promise<string | null> => {
  if (activeRequests >= MAX_CONCURRENT_REQUESTS) return null;
  activeRequests++;
  try {
  let selectedModel =
    model ||
    getServerEnv("AI_MODEL")?.trim() ||
    getServerEnv("AGENTROUTER_MODEL")?.trim() ||
    "gpt-6.1-sol";
  const directAiKey =
    getServerEnv("AI_API_KEY")?.trim() || getServerEnv("OPENAI_API_KEY")?.trim() || "";
  const explicitBaseUrl = (
    getServerEnv("AI_BASE_URL") ||
    getServerEnv("OPENAI_BASE_URL") ||
    ""
  )
    .trim()
    .replace(/\/+$/, "");
  const baseUrl =
    explicitBaseUrl ||
    (directAiKey ? "https://api.xingchiapi.com/v1" : "https://agentrouter.org/v1");
  const responsesUrl = baseUrl.endsWith("/responses") ? baseUrl : `${baseUrl}/responses`;
  const isXingchi = /xingchiapi\.com/i.test(responsesUrl);
  const reasoningEffort =
    getServerEnv("AGENTROUTER_REASONING_EFFORT") ||
    (isXingchi ? "minimal" : selectedModel.includes("astra") ? "medium" : "low");
  const keys = (
    directAiKey ||
    getServerEnv("AGENTROUTER_API_KEYS") ||
    getServerEnv("AGENTROUTER_API_KEY") ||
    ""
  )
    .split(",").map(key => key.trim()).filter(Boolean);
  if (!keys.length) {
    console.warn("AgentRouter unavailable: configure a secure connection.");
    return null;
  }
  const input = messages?.length ? messages : prompt || "";
  const bengali = /[\u0980-\u09FF]/.test(typeof input === "string" ? input : input.map(m => m.content).join(" "));
  const languageInstruction = bengali ? "\nRespond in natural Bengali. Preserve official programme names and links. Never invent requirements, deadlines or guaranteed scholarships." : "";

  const started = Date.now();
  for (const key of keys.slice(0, 3)) {
    const remaining = 45000 - (Date.now() - started);
    if (remaining <= 0) break;
    try {
      const response = await fetch(responsesUrl, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
          Accept: "application/json, text/event-stream",
          "User-Agent": isXingchi ? "codex_cli_rs/0.39.0" : "RooCode/3.54.0",
          ...(isXingchi ? { "x-openai-actor-authorization": "local-image-extension" } : {}),
        },
        body: JSON.stringify({
          model: selectedModel,
          input,
          instructions: (instructions || "") + languageInstruction,
          reasoning: { effort: reasoningEffort },
          stream: true,
          store: false,
          ...(isXingchi ? { tool_choice: "none" } : {}),
          max_output_tokens: 2048,
        }),
        signal: AbortSignal.timeout(remaining),
      });
      if (!response.ok) {
        void response.body?.cancel().catch(() => {});
        console.warn(`AgentRouter request failed (HTTP ${response.status} on model ${selectedModel}).`);
        // If quota exhausted (402) on astra, automatically fall back to gpt-6.1-sol
        if (response.status === 402 && selectedModel !== "gpt-6.1-sol") {
          selectedModel = "gpt-6.1-sol";
          continue;
        }
        if (response.status === 401 || response.status === 402 || response.status === 429) continue;
        return null;
      }
      const text = await readAgentRouterResponse(response, 262144);
      if (text) return text;
      console.warn("AgentRouter returned no assistant text.");
    } catch {
      console.warn("AgentRouter request timed out or returned an invalid response.");
    }
  }
  return null;
  } finally { activeRequests--; }
});
