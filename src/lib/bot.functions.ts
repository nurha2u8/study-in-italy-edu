import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { callAgentRouter, type MessageInput } from "@/lib/agentrouter";
import { getServerEnv } from "@/lib/server-env";
import { checkRateLimit, SECURITY_TIERS, getClientIpFromContext, validatePayloadSize } from "@/lib/rate-limiter";
import {
  SYSTEM_INSTRUCTIONS,
  NON_STUDY_REFUSAL_MESSAGE,
  NON_STUDY_REFUSAL_MESSAGE_BN,
  isExplicitNonStudyTopic,
  findRelevantUniversities,
  generateSmartEducationalFallback,
  type UniversityItem
} from "@/lib/bot-knowledge";

export interface BotRequest {
  messages: { role: "user" | "assistant"; content: string }[];
  contextUrl?: string;
}

export interface BotResponse {
  reply: string;
  suggestedActions?: { label: string; action: string }[];
  error?: string;
}

export { generateSmartEducationalFallback, type UniversityItem };

export const askHelpMeBot = createServerFn({ method: "POST" })
  .validator((d: unknown): BotRequest => {
    const req = z.object({
      messages: z.array(z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().trim().min(1).max(2000),
      })).min(1).max(100),
      contextUrl: z.string().max(200).optional(),
    }).parse(d);
    const boundedMessages = req.messages.slice(-8);
    let charBudget = 5000;
    const finalMessages: BotRequest["messages"] = [];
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

    return {
      messages: finalMessages,
      ...(req.contextUrl ? { contextUrl: req.contextUrl } : {}),
    };
  })
  .handler(async ({ data }): Promise<BotResponse> => {
    // DDoS Protection: Payload size guard
    if (!validatePayloadSize(data, 16384)) {
      return {
        reply: "⚠️ Request payload is too large. Please shorten your message and try again.",
        error: "PAYLOAD_TOO_LARGE"
      };
    }

    // DDoS Protection: Sliding-window rate limit per client IP
    const clientIp = await getClientIpFromContext();
    const limit = checkRateLimit(clientIp, SECURITY_TIERS.AI_BOT);
    if (!limit.allowed) {
      return {
        reply: `⚠️ Rate limit reached. Please wait ${limit.retryAfterSeconds} seconds before sending another message, or message our counselors directly on WhatsApp (+880 1410-005623).`,
        error: "RATE_LIMITED"
      };
    }

    const lastUserMessage = data.messages[data.messages.length - 1];
    if (!lastUserMessage || lastUserMessage.role !== "user") {
      return { reply: "How can I help you with your Italian university admissions today?" };
    }

    const query = lastUserMessage.content.toLowerCase();

    // Fast local heuristic to block explicit non-study topics immediately
    if (isExplicitNonStudyTopic(query, data.messages)) {
      const isBengali = /[\u0980-\u09FF]/.test(lastUserMessage.content);
      return {
        reply: isBengali ? NON_STUDY_REFUSAL_MESSAGE_BN : NON_STUDY_REFUSAL_MESSAGE,
      };
    }

    // Convert messages for AgentRouter API
    const messagesInput: MessageInput[] = data.messages.map((m) => ({
      role: m.role,
      content: m.content,
    }));

    // Add contextual hint if user is currently on a specific university or page
    let contextualInstructions = SYSTEM_INSTRUCTIONS;
    if (data.contextUrl) {
      contextualInstructions += `\n\nCURRENT CONTEXT: The student is currently browsing page "${data.contextUrl}". Prioritize relevant details for this context.`;
    }

    // If a specific university is mentioned, inject its facts directly
    const relevantUnis = findRelevantUniversities(lastUserMessage.content);
    if (relevantUnis.length > 0) {
      const facts = relevantUnis.map(u => `• ${u.name} (${u.city}, ${u.region}) | Fee: ${u.fee || 'Unverified'} | CGPA: ${u.cgpa || 'Not published'} | English: ${u.english || 'Check programme requirements'} | Guide: /blog/${u.slug}`).join('\n');
      contextualInstructions += `\n\nRELEVANT UNIVERSITIES MATCHED:\n${facts}`;
    }

    try {
      const aiReply = await callAgentRouter({
        messages: messagesInput,
        instructions: contextualInstructions,
        model: getServerEnv("AGENTROUTER_MODEL") || "gpt-6-astra",
      });

      if (aiReply && aiReply.trim()) {
        return {
          reply: aiReply.trim(),
        };
      }
    } catch {
      // Fallback below
    }

    // High quality intelligent topic-aware fallback ensures the user ALWAYS receives verified answers
    const isBengali = /[\u0980-\u09FF]/.test(lastUserMessage.content);
    const guidanceHeader = isBengali
      ? "📋 **অফিসিয়াল এডমিশন গাইডলাইন:**\n\n"
      : "📋 **Official Admissions Guidance:**\n\n";

    return {
      reply: guidanceHeader + generateSmartEducationalFallback(lastUserMessage.content, data.contextUrl, data.messages),
      error: "AI_UNAVAILABLE",
    };
  });
