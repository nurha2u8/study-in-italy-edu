import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { reviewSubmissionSchema, reportSubmissionSchema, consultationSubmissionSchema } from "./submission-schemas";
import { checkRateLimit, SECURITY_TIERS, getClientIpFromContext, validatePayloadSize } from "./rate-limiter";
import { processConsultationRequest, type ConsultationIntakeResult, type CrmOutcome } from "./consultation-intake";
import { readConfigValue, wacrmFetch, WP_CRM_BASE_URL } from "./seat-alerts-api";

const DEFAULT_SUPABASE_URL = "https://khmmjhnwqgnvaqzngriy.supabase.co";
const DEFAULT_SUPABASE_KEY = "sb_publishable_O2aftWEcZlE1eERl3_Pn6w_HRmpMv1M";

function getSubmissionSupabaseClient() {
  const url = process.env["SUPABASE_URL"] || DEFAULT_SUPABASE_URL;
  // Prioritize service role key if configured; otherwise use publishable key
  const key = process.env["SUPABASE_SERVICE_ROLE_KEY"] || process.env["SUPABASE_PUBLISHABLE_KEY"] || DEFAULT_SUPABASE_KEY;

  if (!url || !key) return null;

  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, storage: undefined },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key && key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
        if (key) h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}

export const LINK_REGEX = /(https?:\/\/|www\.|t\.me\/|wa\.me\/|bit\.ly\/|[a-zA-Z0-9-]+\.(xyz|top|ru|cn|biz|click|cc|pw))/i;

export interface ReviewSubmissionInput {
  name: string;
  country?: string | undefined;
  rating: number;
  comment: string;
  hp_website?: string | undefined;
}

export function validateAndFilterReview(
  data: ReviewSubmissionInput,
  clientIp: string = "test-client"
): { allowed: boolean; silentSuccess?: boolean; error?: string } {
  // 1. Payload size guard
  if (!validatePayloadSize(data, 4096)) {
    return { allowed: false, error: "Submission payload is too large." };
  }

  // 2. Honeypot check: Bots fill hidden inputs; silently succeed without saving
  if (data.hp_website) {
    return { allowed: false, silentSuccess: true };
  }

  // 3. Rate limiting per IP
  const limit = checkRateLimit(clientIp, SECURITY_TIERS.FORM_SUBMISSION);
  if (!limit.allowed) {
    return {
      allowed: false,
      error: `Submission limit reached. Please wait ${Math.ceil(limit.retryAfterSeconds / 60)} minutes before posting another review.`,
    };
  }

  // 4. Anti-spam / Anti-phishing link filter
  if (LINK_REGEX.test(data.comment) || LINK_REGEX.test(data.name)) {
    return {
      allowed: false,
      error: "Links and external URLs are not permitted in student reviews.",
    };
  }

  return { allowed: true };
}

export const submitReview = createServerFn({ method: "POST" })
  .validator((input: unknown) => reviewSubmissionSchema.parse(input))
  .handler(async ({ data }): Promise<{ success: boolean; error?: string }> => {
    const clientIp = await getClientIpFromContext();
    const check = validateAndFilterReview(data, clientIp);
    if (!check.allowed) {
      if (check.silentSuccess) return { success: true };
      return { success: false, error: check.error ?? "Submission rejected." };
    }

    try {
      const client = getSubmissionSupabaseClient();
      if (!client) {
        return { success: false, error: "Review service is temporarily unavailable. Please try again later." };
      }

      const { error } = await client.from("reviews").insert({
        name: data.name,
        country: data.country || null,
        rating: data.rating,
        comment: data.comment,
      });

      if (error) {
        console.warn("submitReview insert error:", error.message);
        return { success: false, error: "Could not save your review. Please try again later." };
      }

      return { success: true };
    } catch {
      return { success: false, error: "Failed to submit review." };
    }
  });

export interface ReportSubmissionInput {
  slug: string;
  level: string;
  issue_type: string;
  programme?: string | undefined;
  details: string;
  contact?: string | undefined;
  hp_website?: string | undefined;
}

export function validateAndFilterReport(
  data: ReportSubmissionInput,
  clientIp: string = "test-client"
): { allowed: boolean; silentSuccess?: boolean; error?: string } {
  if (!validatePayloadSize(data, 4096)) {
    return { allowed: false, error: "Payload exceeds size limits." };
  }

  if (data.hp_website) {
    return { allowed: false, silentSuccess: true };
  }

  const limit = checkRateLimit(clientIp, SECURITY_TIERS.FORM_SUBMISSION);
  if (!limit.allowed) {
    return {
      allowed: false,
      error: `Submission limit reached. Please wait ${Math.ceil(limit.retryAfterSeconds / 60)} minutes before sending another report.`,
    };
  }

  return { allowed: true };
}

export const submitProgramReport = createServerFn({ method: "POST" })
  .validator((input: unknown) => reportSubmissionSchema.parse(input))
  .handler(async ({ data }): Promise<{ success: boolean; error?: string }> => {
    const clientIp = await getClientIpFromContext();
    const check = validateAndFilterReport(data, clientIp);
    if (!check.allowed) {
      if (check.silentSuccess) return { success: true };
      return { success: false, error: check.error ?? "Submission rejected." };
    }

    try {
      const client = getSubmissionSupabaseClient();
      if (!client) {
        return { success: false, error: "Report service is temporarily unavailable. Please try again later." };
      }

      const { error } = await client.from("program_reports").insert({
        university_slug: data.slug,
        status: "open",
        admin_note: null,
        resolved_at: null,
        level: data.level,
        issue_type: data.issue_type,
        programme: data.programme || null,
        details: data.details,
        contact: data.contact || null,
      });

      if (error) {
        console.warn("submitProgramReport insert error:", error.message);
        return { success: false, error: "Could not submit report. Please try again." };
      }

      return { success: true };
    } catch {
      return { success: false, error: "Failed to submit report." };
    }
  });

export interface ConsultationSubmissionInput {
  name: string;
  phone: string;
  email?: string | undefined;
  city?: string | undefined;
  level: string;
  intake?: string | undefined;
  last_degree?: string | undefined;
  cgpa?: string | undefined;
  english_test?: string | undefined;
  message?: string | undefined;
  hp_website?: string | undefined;
}

export function validateAndFilterConsultation(
  data: ConsultationSubmissionInput,
  clientIp: string = "test-client"
): { allowed: boolean; silentSuccess?: boolean; error?: string } {
  if (!validatePayloadSize(data, 4096)) {
    return { allowed: false, error: "Payload exceeds size limits." };
  }

  if (data.hp_website) {
    return { allowed: false, silentSuccess: true };
  }

  const limit = checkRateLimit(clientIp, SECURITY_TIERS.FORM_SUBMISSION);
  if (!limit.allowed) {
    return {
      allowed: false,
      error: `Submission limit reached. Please wait ${Math.ceil(limit.retryAfterSeconds / 60)} minutes before sending another request.`,
    };
  }

  if (data.name.trim().length < 2) {
    return { allowed: false, error: "Please enter your full name (at least 2 characters)." };
  }

  if (data.phone.trim().length < 6) {
    return { allowed: false, error: "Please enter a valid phone or WhatsApp number." };
  }

  return { allowed: true };
}

export const submitConsultationRequest = createServerFn({ method: "POST" })
  .validator((input: unknown) => consultationSubmissionSchema.parse(input))
  .handler(async ({ data }): Promise<ConsultationIntakeResult | { success: boolean; error?: string }> => {
    const clientIp = await getClientIpFromContext();
    const check = validateAndFilterConsultation(data, clientIp);
    if (!check.allowed) {
      if (check.silentSuccess) return { success: true };
      return { success: false, error: check.error ?? "Submission rejected." };
    }

    return processConsultationRequest(data, {
      store: async (row) => {
        const client = getSubmissionSupabaseClient();
        if (!client) return "unconfigured";
        const { error } = await client.from("consultation_requests").insert({
          name: row.name,
          phone: row.phone,
          status: "new",
          email: row.email || null,
          city: row.city || null,
          level: row.level,
          intake: row.intake || null,
          last_degree: row.last_degree || null,
          cgpa: row.cgpa || null,
          english_test: row.english_test || null,
          message: row.message || null,
        });
        if (error) {
          console.warn("submitConsultationRequest db insert failed:", error.message);
          return "failed";
        }
        return "saved";
      },
      syncCrm: (contact) => syncConsultationContact(contact),
    });
  });

const CRM_TIMEOUT_MS = 8000;

/** Adds the requester to the staff CRM as a tagged contact. Contacts endpoint only: no message is sent. */
async function syncConsultationContact(contact: { phone: string; name: string; tags: string[] }): Promise<CrmOutcome> {
  const apiKey = readConfigValue(undefined, "WACRM_API_KEY");
  if (!apiKey) return "unconfigured";
  const baseUrl = (readConfigValue(undefined, "WACRM_API_URL") || readConfigValue(undefined, "WACRM_BASE_URL") || WP_CRM_BASE_URL).replace(/\/+$/, "");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CRM_TIMEOUT_MS);
  try {
    const res = await wacrmFetch(undefined, baseUrl, "/api/v1/contacts", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({ phone: contact.phone, name: contact.name, tags: contact.tags }),
      signal: controller.signal,
    });
    if (!res.ok) {
      console.warn(`submitConsultationRequest CRM contact sync failed (${res.status})`);
      return "failed";
    }
    return "synced";
  } catch (error) {
    console.warn("submitConsultationRequest CRM request failed:", error instanceof Error ? error.name : "unknown");
    return "failed";
  } finally {
    clearTimeout(timer);
  }
}
