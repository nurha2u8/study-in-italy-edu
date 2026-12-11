import { parseSessionCookie, verifySessionToken } from "./portal-api";
import {
  normalizeSeatAlertPhone,
  wacrmFetch,
  type SeatAlertsEnv,
} from "./seat-alerts-api";
import { getServerEnv } from "./server-env";
import { createSupabaseServerClient, SupabaseConfigError } from "./supabase-server";

export const EXPECTED_DOCUMENT_OUTBOX_EVENT = "student_document_uploaded" as const;
export const MAX_OUTBOX_ATTEMPTS = 5;
export const DEFAULT_OUTBOX_BATCH_LIMIT = 10;
export const MAX_OUTBOX_BATCH_LIMIT = 20;
export const WACRM_SEND_TIMEOUT_MS = 8000;
export const DEFAULT_WP_CRM_BASE_URL = "https://wp.alii.uk";

export type OutboxConfigBlockReason =
  | "wacrm_not_configured"
  | "staff_recipient_not_configured"
  | "template_not_configured"
  | "supabase_not_configured";

export interface WacrmStaffNotificationConfig {
  apiKey: string;
  baseUrl: string;
  staffPhones: string[];
  templateName: string;
  templateLang: string;
}

export interface OutboxDispatchSummary {
  ok: boolean;
  skipped: boolean;
  reason?: OutboxConfigBlockReason | string;
  claimed: number;
  sent: number;
  failed: number;
  deadLettered: number;
  settlementFailed: number;
}

function readServerConfigValue(
  env: Record<string, unknown> | undefined,
  key: string,
): string {
  const fromEnv = env && typeof env[key] === "string" ? (env[key] as string) : undefined;
  return (fromEnv ?? getServerEnv(key) ?? "").trim();
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

export function resolveWacrmStaffNotificationConfig(
  env?: Record<string, unknown>,
):
  | { ok: true; config: WacrmStaffNotificationConfig }
  | { ok: false; reason: OutboxConfigBlockReason } {
  if (typeof window !== "undefined") {
    throw new Error("WACRM staff notifications cannot run in browser context.");
  }

  const apiKey = readServerConfigValue(env, "WACRM_API_KEY");
  if (!apiKey) {
    return { ok: false, reason: "wacrm_not_configured" };
  }

  const rawPhones = readServerConfigValue(env, "WACRM_STAFF_PHONES");
  const staffPhones: string[] = [];
  if (rawPhones) {
    for (const part of rawPhones.split(",")) {
      const trimmed = part.trim();
      if (!trimmed) continue;
      const normalized = normalizeSeatAlertPhone(trimmed);
      if (!normalized.ok) return { ok: false, reason: "staff_recipient_not_configured" };
      if (!staffPhones.includes(normalized.phone)) {
        staffPhones.push(normalized.phone);
      }
    }
  }
  if (staffPhones.length === 0) {
    return { ok: false, reason: "staff_recipient_not_configured" };
  }

  const templateName = readServerConfigValue(env, "WACRM_STAFF_DOC_TEMPLATE");
  if (!/^[a-z0-9_]{1,512}$/.test(templateName)) {
    return { ok: false, reason: "template_not_configured" };
  }

  const templateLang = readServerConfigValue(env, "WACRM_STAFF_DOC_TEMPLATE_LANG") || "en";
  if (!/^[a-z]{2,3}(?:_[A-Z]{2})?$/.test(templateLang)) {
    return { ok: false, reason: "template_not_configured" };
  }
  const baseUrl = (
    readServerConfigValue(env, "WACRM_API_URL") ||
    readServerConfigValue(env, "WACRM_BASE_URL") ||
    DEFAULT_WP_CRM_BASE_URL
  ).replace(/\/+$/, "");

  return {
    ok: true,
    config: {
      apiKey,
      baseUrl,
      staffPhones,
      templateName,
      templateLang,
    },
  };
}

function classifyWacrmError(
  httpStatus: number,
  rawBody: string,
): { permanent: boolean; code: string } {
  const lower = rawBody.toLowerCase();
  if (
    lower.includes("132001") ||
    lower.includes("132012") ||
    lower.includes("131058") ||
    lower.includes("template") && (lower.includes("not found") || lower.includes("unapproved") || lower.includes("paused") || lower.includes("rejected"))
  ) {
    return { permanent: true, code: `wacrm_template_rejected_${httpStatus}` };
  }
  if (httpStatus === 401 || httpStatus === 403) {
    return { permanent: true, code: `wacrm_auth_${httpStatus}` };
  }
  if (httpStatus === 400 || httpStatus === 404 || httpStatus === 422) {
    return { permanent: true, code: `wacrm_permanent_${httpStatus}` };
  }
  if (httpStatus === 408 || httpStatus === 429 || httpStatus >= 500) {
    return { permanent: false, code: `wacrm_transient_${httpStatus}` };
  }
  return { permanent: false, code: `wacrm_http_${httpStatus}` };
}

export async function sendStaffDocumentAlertViaWacrm(params: {
  env?: SeatAlertsEnv;
  config: WacrmStaffNotificationConfig;
  staffPhone: string;
}): Promise<
  | { ok: true; messageId: string | null }
  | { ok: false; permanent: boolean; errorCode: string }
> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), WACRM_SEND_TIMEOUT_MS);

  try {
    // Strictly generic template payload — never include student PII, Drive IDs, or filenames.
    const res = await wacrmFetch(params.env, params.config.baseUrl, "/api/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${params.config.apiKey}`,
      },
      body: JSON.stringify({
        to: params.staffPhone,
        type: "template",
        template: {
          name: params.config.templateName,
          language: params.config.templateLang,
        },
      }),
      signal: controller.signal,
    });

    const text = await res.text().catch(() => "");
    if (!res.ok) {
      const classified = classifyWacrmError(res.status, text);
      return {
        ok: false,
        permanent: classified.permanent,
        errorCode: classified.code,
      };
    }

    let messageId: string | null = null;
    try {
      const parsed = JSON.parse(text) as { error?: unknown; success?: boolean; ok?: boolean; data?: { whatsapp_message_id?: string } };
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        return { ok: false, permanent: false, errorCode: "wacrm_invalid_response" };
      }
      if (parsed.error || parsed.success === false || parsed.ok === false) {
        const classified = classifyWacrmError(res.status, text);
        return { ok: false, permanent: true, errorCode: classified.permanent ? classified.code : "wacrm_provider_rejected" };
      }
      if (typeof parsed?.data?.whatsapp_message_id === "string" && parsed.data.whatsapp_message_id.trim()) {
        messageId = parsed.data.whatsapp_message_id.trim();
      }
    } catch {
      return { ok: false, permanent: false, errorCode: "wacrm_invalid_response" };
    }
    if (!messageId) return { ok: false, permanent: false, errorCode: "wacrm_missing_message_id" };
    return { ok: true, messageId };
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === "AbortError";
    return {
      ok: false,
      permanent: false,
      errorCode: isTimeout ? "wacrm_timeout" : "wacrm_network_error",
    };
  } finally {
    clearTimeout(timer);
  }
}

export function computeOutboxBackoffIso(attemptCount: number, nowMs = Date.now()): string {
  const exponent = Math.max(0, attemptCount - 1);
  const delaySeconds = Math.min(60 * Math.pow(2, exponent), 3600);
  return new Date(nowMs + delaySeconds * 1000).toISOString();
}

function isValidOutboxRow(row: unknown): row is {
  id: string;
  event_type: string;
  idempotency_key: string;
  attempt_count: number;
} {
  if (!row || typeof row !== "object") return false;
  const r = row as Record<string, unknown>;
  return (
    typeof r["id"] === "string" &&
    r["id"].trim().length > 0 &&
    typeof r["event_type"] === "string" &&
    typeof r["idempotency_key"] === "string" &&
    r["idempotency_key"].trim().length > 0 &&
    typeof r["attempt_count"] === "number"
  );
}

export async function dispatchNotificationOutbox(
  env?: Record<string, unknown>,
  options?: { limit?: number },
): Promise<OutboxDispatchSummary> {
  const cfgResult = resolveWacrmStaffNotificationConfig(env);
  if (!cfgResult.ok) {
    return {
      ok: false,
      skipped: true,
      reason: cfgResult.reason,
      claimed: 0,
      sent: 0,
      failed: 0,
      deadLettered: 0,
      settlementFailed: 0,
    };
  }

  let supabase: ReturnType<typeof createSupabaseServerClient>;
  try {
    supabase = createSupabaseServerClient(env);
  } catch (err) {
    if (err instanceof SupabaseConfigError) {
      return {
        ok: false,
        skipped: true,
        reason: "supabase_not_configured",
        claimed: 0,
        sent: 0,
        failed: 0,
        deadLettered: 0,
        settlementFailed: 0,
      };
    }
    throw err;
  }

  const requestedLimit = options?.limit ?? DEFAULT_OUTBOX_BATCH_LIMIT;
  const boundedLimit = Math.max(1, Math.min(requestedLimit, MAX_OUTBOX_BATCH_LIMIT));

  const { data: claimedRows, error: claimError } = await supabase.rpc(
    "claim_notification_outbox",
    { p_limit: boundedLimit },
  );

  if (claimError) {
    console.error("[outbox-dispatcher] claim_notification_outbox failed");
    return {
      ok: false,
      skipped: false,
      reason: "claim_failed",
      claimed: 0,
      sent: 0,
      failed: 0,
      deadLettered: 0,
      settlementFailed: 0,
    };
  }

  const rows = Array.isArray(claimedRows) ? claimedRows : [];
  let sent = 0;
  let failed = 0;
  let deadLettered = 0;
  let settlementFailed = 0;

  for (const rawRow of rows) {
    if (!isValidOutboxRow(rawRow) || rawRow.event_type !== EXPECTED_DOCUMENT_OUTBOX_EVENT) {
      const rowId =
        rawRow && typeof (rawRow as Record<string, unknown>)["id"] === "string"
          ? ((rawRow as Record<string, unknown>)["id"] as string)
          : "";
      if (rowId) {
        const { error: settleErr } = await supabase.rpc("settle_notification_outbox", {
          p_outbox_id: rowId,
          p_status: "dead_letter",
          p_error_code: "unexpected_event_or_malformed_payload",
        });
        if (settleErr) settlementFailed++;
      }
      deadLettered++;
      continue;
    }

    const messageIds: string[] = [];
    let anySuccess = false;
    let lastErrorCode = "wacrm_send_failed";
    let allPermanent = true;

    for (const staffPhone of cfgResult.config.staffPhones) {
      const sendRes = await sendStaffDocumentAlertViaWacrm({
        env: env as SeatAlertsEnv,
        config: cfgResult.config,
        staffPhone,
      });
      if (sendRes.ok) {
        anySuccess = true;
        if (sendRes.messageId) messageIds.push(sendRes.messageId);
      } else {
        lastErrorCode = sendRes.errorCode;
        if (!sendRes.permanent) {
          allPermanent = false;
        }
      }
    }

    if (anySuccess && messageIds.length === cfgResult.config.staffPhones.length) {
      const { data: settled, error: settleErr } = await supabase.rpc(
        "settle_notification_outbox",
        {
          p_outbox_id: rawRow.id,
          p_status: "sent",
          p_provider_message_id: messageIds.length > 0 ? messageIds.join(",") : null,
          p_error_code: null,
        },
      );
      if (settleErr || settled !== true) {
        console.error(`[outbox-dispatcher] settlement failed after WACRM send for outbox=${rawRow.id}`);
        settlementFailed++;
      } else {
        sent++;
      }
      continue;
    }

    // Without durable recipient state, partial success requires manual review to avoid resending accepted recipients.
    const shouldDeadLetter = anySuccess || allPermanent || rawRow.attempt_count >= MAX_OUTBOX_ATTEMPTS;
    const nextStatus = shouldDeadLetter ? "dead_letter" : "failed";
    const { data: settled, error: settleErr } = await supabase.rpc(
      "settle_notification_outbox",
      {
        p_outbox_id: rawRow.id,
        p_status: nextStatus,
        p_error_code: anySuccess ? "partial_acceptance_requires_review" : lastErrorCode,
        ...(shouldDeadLetter ? {} : { p_next_retry_at: computeOutboxBackoffIso(rawRow.attempt_count) }),
      },
    );

    if (settleErr || settled !== true) {
      console.error(`[outbox-dispatcher] failure settlement failed for outbox=${rawRow.id}`);
      settlementFailed++;
    } else if (shouldDeadLetter) {
      deadLettered++;
    } else {
      failed++;
    }
  }

  return {
    ok: settlementFailed === 0,
    skipped: false,
    claimed: rows.length,
    sent,
    failed,
    deadLettered,
    settlementFailed,
  };
}

export async function handleNotificationOutboxAdminRequest(
  request: Request,
  env?: Record<string, unknown>,
): Promise<Response | null> {
  const url = new URL(request.url);
  const path = url.pathname;

  if (path === "/api/portal/admin/notifications/outbox" && request.method === "GET") {
    const rawCookie = parseSessionCookie(request);
    const session = rawCookie ? await verifySessionToken(rawCookie, env) : null;
    if (!session) return json({ ok: false, error: "Unauthorized" }, 401);
    if (session.role === "student") return json({ ok: false, error: "Forbidden" }, 403);

    let supabase: ReturnType<typeof createSupabaseServerClient>;
    try {
      supabase = createSupabaseServerClient(env);
    } catch {
      return json({ ok: false, error: "Notification storage is not configured." }, 503);
    }

    const { data, error } = await supabase
      .from("notification_outbox")
      .select(
        "id, event_type, delivery_status, attempt_count, error_code, created_at, last_attempt_at, next_retry_at, delivered_at",
      )
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) {
      return json({ ok: false, error: "Failed to load notification outbox status." }, 500);
    }

    const rows = data ?? [];
    const counts = {
      pending: 0,
      processing: 0,
      sent: 0,
      failed: 0,
      dead_letter: 0,
    };
    for (const row of rows) {
      if (row.delivery_status in counts) {
        counts[row.delivery_status as keyof typeof counts]++;
      }
    }

    const cfg = resolveWacrmStaffNotificationConfig(env);
    return json(
      {
        ok: true,
        configured: cfg.ok,
        ...(cfg.ok ? {} : { configStatus: cfg.reason }),
        counts,
        events: rows,
      },
      200,
    );
  }

  if (path === "/api/portal/admin/notifications/outbox/dispatch" && request.method === "POST") {
    const rawCookie = parseSessionCookie(request);
    const session = rawCookie ? await verifySessionToken(rawCookie, env) : null;
    if (!session) return json({ ok: false, error: "Unauthorized" }, 401);
    if (session.role !== "admin") return json({ ok: false, error: "Forbidden" }, 403);

    const summary = await dispatchNotificationOutbox(env);
    return json(summary, summary.skipped ? 503 : summary.ok ? 200 : 500);
  }

  const retryMatch = path.match(/^\/api\/portal\/admin\/notifications\/outbox\/([^/]+)\/retry$/);
  if (retryMatch && request.method === "POST") {
    const rawCookie = parseSessionCookie(request);
    const session = rawCookie ? await verifySessionToken(rawCookie, env) : null;
    if (!session) return json({ ok: false, error: "Unauthorized" }, 401);
    if (session.role !== "admin") return json({ ok: false, error: "Forbidden" }, 403);

    const outboxId = decodeURIComponent(retryMatch[1]!);
    let supabase: ReturnType<typeof createSupabaseServerClient>;
    try {
      supabase = createSupabaseServerClient(env);
    } catch {
      return json({ ok: false, error: "Notification storage is not configured." }, 503);
    }

    const { data, error } = await supabase.rpc("requeue_notification_outbox", {
      p_outbox_id: outboxId,
    });
    if (error) {
      return json({ ok: false, error: "Failed to requeue notification." }, 500);
    }
    if (data !== true) {
      return json({ ok: false, error: "Notification not eligible for retry." }, 404);
    }
    return json({ ok: true, requeued: true, id: outboxId }, 200);
  }

  return null;
}
