import { z } from "zod";
import {
  checkProxyIpRateLimit,
  normalizeSeatAlertPhone,
  readConfigValue,
  wacrmFetch,
  WP_CRM_BASE_URL,
  type SeatAlertsEnv,
} from "./seat-alerts-api";
import { evaluateReadiness, readinessInputSchema, readinessTags } from "./readiness";

const leadSchema = readinessInputSchema.extend({
  name: z.string().trim().max(120).default(""),
  phone: z.string().trim().min(1).max(32),
});

const CRM_TIMEOUT_MS = 8000;

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

function clientIp(request: Request): string {
  const cf = request.headers.get("cf-connecting-ip")?.trim();
  if (cf) return cf;
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}

/**
 * POST /api/eligibility/lead
 *
 * Creates or updates the student's contact in wp.alii.uk with readiness tags.
 * It calls only the CRM contacts endpoint and never a messaging endpoint, so
 * submitting this form cannot send a WhatsApp message. The student's
 * "Ask a counsellor on WhatsApp" button works without it.
 */
export async function handleReadinessLeadRequest(
  request: Request,
  env: SeatAlertsEnv | undefined,
): Promise<Response> {
  if (request.method !== "POST") {
    return new Response("Method Not Allowed", { status: 405, headers: { Allow: "POST" } });
  }

  const limit = checkProxyIpRateLimit(clientIp(request));
  if (!limit.allowed) {
    return json({ ok: false, error: `Too many requests. Try again in ${limit.resetMinutes} minutes.` }, 429);
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return json({ ok: false, error: "Invalid JSON body" }, 400);
  }

  const parsed = leadSchema.safeParse(raw);
  if (!parsed.success) {
    return json({ ok: false, error: "Please check the highlighted details and try again." }, 400);
  }

  const phone = normalizeSeatAlertPhone(parsed.data.phone);
  if (!phone.ok) {
    return json({ ok: false, error: "Enter a valid Bangladeshi WhatsApp number, for example 01XXXXXXXXX." }, 400);
  }

  const { name, phone: _rawPhone, ...readinessFields } = parsed.data;
  const result = evaluateReadiness(readinessFields);
  const apiKey = readConfigValue(env, "WACRM_API_KEY");
  if (!apiKey) {
    return json({ ok: true, synced: false });
  }

  const baseUrl = (
    readConfigValue(env, "WACRM_API_URL") || readConfigValue(env, "WACRM_BASE_URL") || WP_CRM_BASE_URL
  ).replace(/\/+$/, "");

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CRM_TIMEOUT_MS);
  try {
    const crm = await wacrmFetch(env, baseUrl, "/api/v1/contacts", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        phone: phone.phone,
        ...(name ? { name } : {}),
        tags: readinessTags(readinessFields, result),
      }),
      signal: controller.signal,
    });
    if (!crm.ok) {
      console.error(`[readiness-lead] CRM contact sync failed (${crm.status})`);
      return json({ ok: true, synced: false });
    }
    return json({ ok: true, synced: true });
  } catch (error) {
    console.error("[readiness-lead] CRM request failed:", error instanceof Error ? error.name : "unknown");
    return json({ ok: true, synced: false });
  } finally {
    clearTimeout(timer);
  }
}
