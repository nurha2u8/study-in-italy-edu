import { callAgentRouter, type MessageInput } from "@/lib/agentrouter";
import { getServerEnv } from "@/lib/server-env";
import { isAllowedRequestOrigin, readLimitedBody, RequestBodyError } from "./request-security";
import { checkRateLimit, SECURITY_TIERS, extractClientIp, validatePayloadSize } from "@/lib/rate-limiter";
import {
  SYSTEM_INSTRUCTIONS,
  NON_STUDY_REFUSAL_MESSAGE,
  NON_STUDY_REFUSAL_MESSAGE_BN,
  isExplicitNonStudyTopic,
  findRelevantUniversities,
  generateSmartEducationalFallback
} from "@/lib/bot-knowledge";

export async function handleBotApiRequest(request: Request): Promise<Response> {
  const jsonHeaders = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store, no-cache, must-revalidate",
  };

  if (request.method !== "POST") {
    return new Response(JSON.stringify({ error: "METHOD_NOT_ALLOWED" }), { status: 405, headers: { ...jsonHeaders, Allow: "POST" } });
  }
  if (!isAllowedRequestOrigin(request)) {
    return new Response(JSON.stringify({ error: "ORIGIN_NOT_ALLOWED" }), { status: 403, headers: jsonHeaders });
  }
  if (request.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase() !== "application/json") {
    return new Response(JSON.stringify({ error: "UNSUPPORTED_MEDIA_TYPE" }), { status: 415, headers: jsonHeaders });
  }

  // 1. Client IP & Rate Limiting
  const clientIp = extractClientIp(request.headers);
  const limit = checkRateLimit(clientIp, SECURITY_TIERS.AI_BOT);
  if (!limit.allowed) {
    return new Response(
      JSON.stringify({
        reply: `⚠️ Rate limit reached. Please wait ${limit.retryAfterSeconds} seconds before sending another message, or chat directly with our counselors on [WhatsApp (+880 1410-005623)](https://wa.me/8801410005623).`,
        error: "RATE_LIMITED",
      }),
      { status: 429, headers: { ...jsonHeaders, "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  // 2. Parse & Validate Payload
  let body: any;
  try {
    body = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(await readLimitedBody(request, 16384)));
  } catch (error) {
    return new Response(
      JSON.stringify({
        reply: generateSmartEducationalFallback("universities"),
        error: error instanceof RequestBodyError ? (error.status === 413 ? "PAYLOAD_TOO_LARGE" : "INVALID_BODY") : "INVALID_JSON",
      }),
      { status: error instanceof RequestBodyError ? error.status : 400, headers: jsonHeaders }
    );
  }

  if (!validatePayloadSize(body, 16384)) {
    return new Response(
      JSON.stringify({
        reply: "⚠️ Request payload is too large. Please shorten your message and try again.",
        error: "PAYLOAD_TOO_LARGE",
      }),
      { status: 413, headers: jsonHeaders }
    );
  }

  const rawMessages = Array.isArray(body?.messages) ? body.messages : [];
  const cleanMessages = rawMessages
    .filter((m: any) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .map((m: any) => ({
      role: m.role as "user" | "assistant",
      content: String(m.content).trim().slice(0, 2000),
    }));

  if (cleanMessages.length === 0) {
    return new Response(
      JSON.stringify({
        reply: "Welcome to Euro-Bangla Student Helpline! How can I assist you with your Italian university admissions today?",
      }),
      { status: 200, headers: jsonHeaders }
    );
  }

  // Bound conversation history to last 8 messages and 5000 character budget
  const boundedMessages = cleanMessages.slice(-8);
  let charBudget = 5000;
  const finalMessages: { role: "user" | "assistant"; content: string }[] = [];
  for (let i = boundedMessages.length - 1; i >= 0; i--) {
    const msg = boundedMessages[i];
    if (!msg) continue;
    if (charBudget <= 0) break;
    finalMessages.unshift({
      role: msg.role,
      content: msg.content.slice(0, Math.min(msg.content.length, charBudget)),
    });
    charBudget -= msg.content.length;
  }

  const lastUserMessage = finalMessages.filter((m) => m.role === "user").pop();
  if (!lastUserMessage) {
    return new Response(
      JSON.stringify({
        reply: "How can I assist you with your Italian university admissions or scholarships today?",
      }),
      { status: 200, headers: jsonHeaders }
    );
  }

  const query = lastUserMessage.content;

  // 3. Strict Non-Study Guardrail Refusal
  if (isExplicitNonStudyTopic(query, finalMessages)) {
    const isBengali = /[\u0980-\u09FF]/.test(query);
    return new Response(
      JSON.stringify({
        reply: isBengali ? NON_STUDY_REFUSAL_MESSAGE_BN : NON_STUDY_REFUSAL_MESSAGE,
      }),
      { status: 200, headers: jsonHeaders }
    );
  }

  // 4. Build Contextual Prompt
  let contextualInstructions = SYSTEM_INSTRUCTIONS;
  const contextUrl = typeof body?.contextUrl === "string" ? body.contextUrl.slice(0, 200) : undefined;
  if (contextUrl) {
    contextualInstructions += `\n\nCURRENT CONTEXT: The student is currently browsing page "${contextUrl}". Prioritize relevant details for this context.`;
  }

  const relevantUnis = findRelevantUniversities(query);
  if (relevantUnis.length > 0) {
    const facts = relevantUnis
      .map(
        (u) =>
          `• ${u.name} (${u.city}, ${u.region}) | Fee: ${u.fee || "Unverified"} | CGPA: ${u.cgpa || "Not published"} | English: ${u.english || "Check programme requirements"} | Slug: ${u.slug}`
      )
      .join("\n");
    contextualInstructions += `\n\nRELEVANT UNIVERSITIES MATCHED:\n${facts}`;
  }

  const messagesInput: MessageInput[] = finalMessages.map((m) => ({
    role: m.role,
    content: m.content,
  }));

  // 5. Query configured AI Responses provider (XingchiAPI gpt-6.1-sol or AgentRouter) & Fallbacks
  try {
    const aiReply = await callAgentRouter({
      messages: messagesInput,
      instructions: contextualInstructions,
      model: getServerEnv("AI_MODEL") || getServerEnv("AGENTROUTER_MODEL") || "gpt-6.1-sol",
    });

    if (aiReply && aiReply.trim()) {
      return new Response(
        JSON.stringify({
          reply: aiReply.trim(),
        }),
        { status: 200, headers: jsonHeaders }
      );
    }
  } catch {
    // Fall back to verified local educational knowledge
  }

  // 6. Verified Educational Fallback (guaranteed 200 OK under any upstream issue)
  const fallbackReply = generateSmartEducationalFallback(query, contextUrl, finalMessages);
  const isBengali = /[\u0980-\u09FF]/.test(query);
  const guidanceHeader = isBengali
    ? "📋 **অফিসিয়াল এডমিশন গাইডলাইন:**\n\n"
    : "📋 **Official Admissions Guidance:**\n\n";

  return new Response(
    JSON.stringify({
      reply: guidanceHeader + fallbackReply,
      error: "AI_UNAVAILABLE",
    }),
    { status: 200, headers: jsonHeaders }
  );
}
