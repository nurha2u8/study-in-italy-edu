import { type SeatAlertsEnv } from "./seat-alerts-api";
import { parseRecipientPhoneMap, recipientRegistryMatches } from "./outbox-recipients";
import { requireOutboxAdmin } from "./outbox-admin";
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
  | "supabase_not_configured"
  | "recipient_registry_mismatch"
  | "wacrm_binding_unverified";

// Matching local Worker source has no messages-v1 route. No config flag can establish a contract.
// Change only after authoritative deployed-source/route/auth/schema evidence is reviewed.
export const WACRM_BOUND_CONTRACT_VERIFIED = false;

export interface WacrmStaffNotificationConfig {
  apiKey: string;
  baseUrl: string;
  staffPhones: string[];
  recipientPhones: Record<string, string>;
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

function readServerConfigValue(env: Record<string, unknown> | undefined, key: string): string {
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

  // No phone-derived IDs and no fallback to positional phone lists.
  const recipientPhones = parseRecipientPhoneMap(
    readServerConfigValue(env, "WACRM_STAFF_RECIPIENTS"),
  );
  if (!recipientPhones) {
    return { ok: false, reason: "staff_recipient_not_configured" };
  }
  const staffPhones = Object.values(recipientPhones);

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
  try {
    const parsed = new URL(baseUrl);
    if (
      parsed.protocol !== "https:" ||
      parsed.username ||
      parsed.password ||
      parsed.search ||
      parsed.hash ||
      parsed.pathname !== "/"
    )
      return { ok: false, reason: "wacrm_not_configured" };
  } catch {
    return { ok: false, reason: "wacrm_not_configured" };
  }

  return {
    ok: true,
    config: {
      apiKey,
      baseUrl,
      staffPhones,
      recipientPhones,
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
    (lower.includes("template") &&
      (lower.includes("not found") ||
        lower.includes("unapproved") ||
        lower.includes("paused") ||
        lower.includes("rejected")))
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
  { ok: true; messageId: string | null } | { ok: false; permanent: boolean; errorCode: string }
> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout>;
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(new DOMException("Notification transport deadline", "AbortError"));
    }, WACRM_SEND_TIMEOUT_MS);
  });

  try {
    // Strictly generic template payload — never include student PII, Drive IDs, or filenames.
    // Candidate messages-v1 adapter is exercised only with a mock transport until verified.
    // Binding only: never silently fall back to a public endpoint.
    if (!params.env?.WACRM || typeof params.env.WACRM.fetch !== "function")
      return { ok: false, permanent: false, errorCode: "wacrm_binding_unverified" };
    const res = await Promise.race([
      params.env.WACRM.fetch(
        new Request(`${params.config.baseUrl}/api/v1/messages`, {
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
        }),
      ),
      deadline,
    ]);

    const text = await Promise.race([res.text().catch(() => ""), deadline]);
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
      const parsed = JSON.parse(text) as {
        error?: unknown;
        success?: boolean;
        ok?: boolean;
        data?: { whatsapp_message_id?: string };
      };
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        return { ok: false, permanent: false, errorCode: "wacrm_invalid_response" };
      }
      if (parsed.error || parsed.success === false || parsed.ok === false) {
        const classified = classifyWacrmError(res.status, text);
        return {
          ok: false,
          permanent: true,
          errorCode: classified.permanent ? classified.code : "wacrm_provider_rejected",
        };
      }
      if (
        typeof parsed?.data?.whatsapp_message_id === "string" &&
        parsed.data.whatsapp_message_id.trim()
      ) {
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
    clearTimeout(timer!);
  }
}

export function computeOutboxBackoffIso(attemptCount: number, nowMs = Date.now()): string {
  const exponent = Math.max(0, attemptCount - 1);
  const delaySeconds = Math.min(60 * Math.pow(2, exponent), 3600);
  return new Date(nowMs + delaySeconds * 1000).toISOString();
}

interface ClaimedNotification {
  id: string;
  event_type: typeof EXPECTED_DOCUMENT_OUTBOX_EVENT;
  notification_payload: { kind: typeof EXPECTED_DOCUMENT_OUTBOX_EVENT };
  lease_token: string;
  lease_expires_at: string;
  attempt_count: number;
  retry_cycle: number;
  cycle_attempt_count: number;
}
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function isValidOutboxRow(value: unknown): value is ClaimedNotification {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const r = value as Record<string, unknown>;
  const allowed = [
    "id",
    "event_type",
    "notification_payload",
    "lease_token",
    "lease_expires_at",
    "attempt_count",
    "retry_cycle",
    "cycle_attempt_count",
  ];
  const payload = r["notification_payload"];
  return (
    Object.keys(r).every((key) => allowed.includes(key)) &&
    typeof r["id"] === "string" &&
    UUID.test(r["id"]) &&
    r["event_type"] === EXPECTED_DOCUMENT_OUTBOX_EVENT &&
    typeof r["lease_token"] === "string" &&
    UUID.test(r["lease_token"]) &&
    typeof r["lease_expires_at"] === "string" &&
    Date.parse(r["lease_expires_at"]) > Date.now() &&
    Number.isSafeInteger(r["attempt_count"]) &&
    Number(r["attempt_count"]) > 0 &&
    Number.isSafeInteger(r["retry_cycle"]) &&
    Number(r["retry_cycle"]) >= 0 &&
    Number.isInteger(r["cycle_attempt_count"]) &&
    Number(r["cycle_attempt_count"]) >= 1 &&
    Number(r["cycle_attempt_count"]) <= MAX_OUTBOX_ATTEMPTS &&
    !!payload &&
    typeof payload === "object" &&
    !Array.isArray(payload) &&
    Object.keys(payload).length === 1 &&
    (payload as Record<string, unknown>)["kind"] === EXPECTED_DOCUMENT_OUTBOX_EVENT
  );
}

// Local contract types are maintained separately from the generated schema snapshot.
// RPC names/arguments match accepted v2 migrations. Missing RPCs fail closed, never v1 fallback.
type RpcClient = {
  rpc: (
    name: string,
    args?: Record<string, unknown>,
  ) => PromiseLike<{ data: unknown; error: unknown }>;
};
function v2Client(client: ReturnType<typeof createSupabaseServerClient>): RpcClient {
  return client as unknown as RpcClient;
}

export async function dispatchNotificationOutbox(
  env?: Record<string, unknown>,
  options?: { limit?: number; transport?: typeof sendStaffDocumentAlertViaWacrm },
): Promise<OutboxDispatchSummary> {
  const summary: OutboxDispatchSummary = {
    ok: false,
    skipped: true,
    claimed: 0,
    sent: 0,
    failed: 0,
    deadLettered: 0,
    settlementFailed: 0,
  };
  const cfg = resolveWacrmStaffNotificationConfig(env);
  if (!cfg.ok) return { ...summary, reason: cfg.reason };
  // Must be set only after independent endpoint/auth/response evidence is reviewed.
  // This task does not provision the marker or enable real delivery.
  if (
    !options?.transport &&
    (!WACRM_BOUND_CONTRACT_VERIFIED ||
      readServerConfigValue(env, "WACRM_OUTBOX_CONTRACT") !== "messages-v1-reviewed" ||
      !env?.["WACRM"] ||
      typeof (env["WACRM"] as { fetch?: unknown }).fetch !== "function")
  ) {
    return { ...summary, reason: "wacrm_binding_unverified" };
  }
  let client: RpcClient;
  try {
    client = v2Client(createSupabaseServerClient(env));
  } catch (err) {
    if (err instanceof SupabaseConfigError)
      return { ...summary, reason: "supabase_not_configured" };
    throw err;
  }
  const requested = options?.limit ?? DEFAULT_OUTBOX_BATCH_LIMIT;
  const limit = Number.isFinite(requested)
    ? Math.max(1, Math.min(Math.trunc(requested), MAX_OUTBOX_BATCH_LIMIT))
    : DEFAULT_OUTBOX_BATCH_LIMIT;
  // Dependency injection is server-code-only for dedicated synthetic tests. No HTTP/env bypass exists.
  const registry = await client.rpc("notification_active_recipient_registry_v2");
  if (registry.error || !recipientRegistryMatches(cfg.config.recipientPhones, registry.data))
    return { ...summary, reason: "recipient_registry_mismatch" };
  const claim = await client.rpc("claim_notification_outbox_v2", { p_limit: limit });
  if (claim.error || !Array.isArray(claim.data))
    return { ...summary, skipped: false, reason: "claim_failed" };
  summary.skipped = false;
  summary.claimed = claim.data.length;
  for (const row of claim.data) {
    if (!isValidOutboxRow(row)) {
      summary.settlementFailed++;
      continue;
    }
    const lease = { p_outbox_id: row.id, p_lease_token: row.lease_token };
    const snapshot = await client.rpc("read_notification_recipients_v2", lease);
    if (
      snapshot.error ||
      !Array.isArray(snapshot.data) ||
      !snapshot.data.length ||
      snapshot.data.length > 20
    ) {
      summary.settlementFailed++;
      continue;
    }
    const recipients: { recipient_id: string; state: string }[] = [];
    const seen = new Set<string>();
    let invalid = false;
    for (const value of snapshot.data) {
      if (!value || typeof value !== "object" || Array.isArray(value)) {
        invalid = true;
        break;
      }
      const r = value as Record<string, unknown>;
      if (
        Object.keys(r).some((key) => !["recipient_id", "state"].includes(key)) ||
        typeof r["recipient_id"] !== "string" ||
        !UUID.test(r["recipient_id"]) ||
        seen.has(r["recipient_id"]) ||
        typeof r["state"] !== "string" ||
        !["pending", "accepted", "transient_failure", "permanent_failure"].includes(r["state"])
      ) {
        invalid = true;
        break;
      }
      seen.add(r["recipient_id"]);
      if (
        ["pending", "transient_failure"].includes(r["state"]) &&
        !cfg.config.recipientPhones[r["recipient_id"]]
      ) {
        invalid = true;
        break;
      }
      recipients.push({ recipient_id: r["recipient_id"], state: r["state"] });
    }
    if (invalid) {
      summary.settlementFailed++;
      continue;
    }
    let lost = false;
    for (const recipient of recipients) {
      if (!["pending", "transient_failure"].includes(recipient.state)) continue;
      if (Date.parse(row.lease_expires_at) <= Date.now() + WACRM_SEND_TIMEOUT_MS) {
        lost = true;
        break;
      }
      const args = { ...lease, p_recipient_id: recipient.recipient_id };
      const authorized = await client.rpc("authorize_notification_recipient_v2", args);
      if (authorized.error || authorized.data !== true) {
        lost = true;
        break;
      }
      const outcome = await (options?.transport ?? sendStaffDocumentAlertViaWacrm)({
        env: env as SeatAlertsEnv,
        config: cfg.config,
        staffPhone: cfg.config.recipientPhones[recipient.recipient_id]!,
      });
      const recorded = await client.rpc("record_notification_recipient_outcome_v2", {
        ...args,
        p_outcome: outcome.ok
          ? "accepted"
          : outcome.permanent
            ? "permanent_failure"
            : "transient_failure",
        p_error_code: outcome.ok ? null : outcome.errorCode,
      });
      // Stop immediately after uncertain persistence; do not continue sending remaining recipients.
      if (recorded.error || recorded.data !== true) {
        lost = true;
        break;
      }
    }
    if (lost) {
      summary.settlementFailed++;
      continue;
    }
    const settled = await client.rpc("settle_notification_outbox_v2", lease);
    if (settled.error || !["sent", "failed", "dead_letter"].includes(String(settled.data)))
      summary.settlementFailed++;
    else if (settled.data === "sent") summary.sent++;
    else if (settled.data === "failed") summary.failed++;
    else summary.deadLettered++;
  }
  summary.ok = summary.settlementFailed === 0;
  return summary;
}

export async function handleNotificationOutboxAdminRequest(
  request: Request,
  env?: Record<string, unknown>,
): Promise<Response | null> {
  const url = new URL(request.url);
  const path = url.pathname;

  const matched =
    path === "/api/portal/admin/notifications/outbox" ||
    /^\/api\/portal\/admin\/notifications\/outbox\/(dispatch|[^/]+\/(retry|review|authorize-retry))$/.test(
      path,
    );
  if (!matched) return null;
  const authorization = await requireOutboxAdmin(request, env);
  if (!authorization.ok)
    return json(
      {
        ok: false,
        error:
          authorization.status === 401
            ? "Unauthorized"
            : authorization.status === 503
              ? "Admin identity verification unavailable."
              : "Forbidden",
      },
      authorization.status,
    );
  const session = authorization.session;

  if (path === "/api/portal/admin/notifications/outbox" && request.method === "GET") {
    let supabase: ReturnType<typeof createSupabaseServerClient>;
    try {
      supabase = createSupabaseServerClient(env);
    } catch {
      return json({ ok: false, error: "Notification storage is not configured." }, 503);
    }

    const { data, error } = await v2Client(supabase).rpc("notification_outbox_status_v2", {
      p_limit: 50,
    });

    if (error) {
      return json({ ok: false, error: "Failed to load notification outbox status." }, 500);
    }

    const statusFields = [
      "id",
      "event_type",
      "delivery_status",
      "attempt_count",
      "retry_cycle",
      "cycle_attempt_count",
      "review_revision",
      "error_code",
      "created_at",
      "last_attempt_at",
      "next_retry_at",
      "delivered_at",
      "accepted_count",
      "required_count",
    ];
    if (
      !Array.isArray(data) ||
      data.some((value: unknown) => !value || typeof value !== "object" || Array.isArray(value))
    ) {
      return json({ ok: false, error: "Invalid notification status response." }, 502);
    }
    // Explicit safe field projection even if a server response accidentally adds private columns.
    const rows = data.map((value: Record<string, unknown>) =>
      Object.fromEntries(statusFields.map((field) => [field, value[field]])),
    );
    const counts = {
      pending: 0,
      processing: 0,
      sent: 0,
      failed: 0,
      dead_letter: 0,
      quarantined: 0,
      cancelled: 0,
    };
    for (const row of rows) {
      if (typeof row["delivery_status"] === "string" && row["delivery_status"] in counts) {
        counts[row["delivery_status"] as keyof typeof counts]++;
      }
    }

    const cfg = resolveWacrmStaffNotificationConfig(env);
    return json(
      {
        ok: true,
        configured: cfg.ok && WACRM_BOUND_CONTRACT_VERIFIED,
        configStatus: cfg.ok ? "wacrm_binding_unverified" : cfg.reason,
        counts,
        events: rows,
      },
      200,
    );
  }

  if (path === "/api/portal/admin/notifications/outbox/dispatch" && request.method === "POST") {
    const summary = await dispatchNotificationOutbox(env);
    return json(summary, summary.skipped ? 503 : summary.ok ? 200 : 500);
  }

  // Quarantine assignment and retry authorization are separate admin operations.
  const reviewMatch = path.match(
    /^\/api\/portal\/admin\/notifications\/outbox\/([^/]+)\/(review|authorize-retry)$/,
  );
  if (reviewMatch && request.method === "POST") {
    const eventId = reviewMatch[1]!;
    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return json({ ok: false, error: "Invalid review request." }, 400);
    }
    if (
      !UUID.test(eventId) ||
      !body ||
      typeof body !== "object" ||
      Array.isArray(body) ||
      !Number.isSafeInteger(body["expectedRevision"]) ||
      Number(body["expectedRevision"]) < 0
    ) {
      return json({ ok: false, error: "Invalid review request." }, 400);
    }
    let name: string;
    let args: Record<string, unknown>;
    if (reviewMatch[2] === "review") {
      const recipients = body["recipients"];
      const accepted = body["provenAccepted"];
      const evidence = body["evidenceRef"];
      if (
        !Array.isArray(recipients) ||
        !recipients.length ||
        recipients.length > 20 ||
        !recipients.every((id: unknown) => typeof id === "string" && UUID.test(id)) ||
        new Set(recipients).size !== recipients.length ||
        !Array.isArray(accepted) ||
        !accepted.every((id: unknown) => recipients.includes(id)) ||
        typeof evidence !== "string" ||
        !UUID.test(evidence)
      )
        return json({ ok: false, error: "Reliable recipient evidence required." }, 400);
      name = "review_notification_quarantine_v2";
      args = {
        p_outbox_id: eventId,
        p_actor_id: session.id,
        p_expected_revision: body["expectedRevision"],
        p_recipients: recipients,
        p_accepted: accepted,
        p_evidence_ref: evidence,
      };
    } else {
      if (
        !["configuration_corrected", "transient_recovery", "legacy_review"].includes(
          String(body["reasonCode"]),
        ) ||
        !Number.isSafeInteger(body["expectedCycle"]) ||
        Number(body["expectedCycle"]) < 0 ||
        typeof body["requestId"] !== "string" ||
        !UUID.test(body["requestId"])
      )
        return json({ ok: false, error: "Explicit retry reason required." }, 400);
      name = "authorize_notification_quarantine_retry_v2";
      args = {
        p_outbox_id: eventId,
        p_actor_id: session.id,
        p_expected_revision: body["expectedRevision"],
        p_expected_cycle: body["expectedCycle"],
        p_request_id: body["requestId"],
        p_reason_code: body["reasonCode"],
      };
    }
    try {
      const result = await v2Client(createSupabaseServerClient(env)).rpc(name, args);
      if (result.error || !Number.isSafeInteger(result.data))
        return json({ ok: false, error: "Review conflict or ineligible event." }, 409);
      return json({ ok: true, revisionOrCycle: result.data });
    } catch {
      return json({ ok: false, error: "Notification storage unavailable." }, 503);
    }
  }

  const retryMatch = path.match(/^\/api\/portal\/admin\/notifications\/outbox\/([^/]+)\/retry$/);
  if (retryMatch && request.method === "POST") {
    const outboxId = decodeURIComponent(retryMatch[1]!);
    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return json({ ok: false, error: "Retry reason, cycle and request ID required." }, 400);
    }
    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body) ||
      !["configuration_corrected", "transient_recovery", "legacy_review"].includes(
        String(body["reasonCode"]),
      ) ||
      !Number.isSafeInteger(body["expectedCycle"]) ||
      Number(body["expectedCycle"]) < 0 ||
      typeof body["requestId"] !== "string" ||
      !UUID.test(body["requestId"]) ||
      !UUID.test(outboxId)
    ) {
      return json({ ok: false, error: "Invalid retry request." }, 400);
    }
    let supabase: ReturnType<typeof createSupabaseServerClient>;
    try {
      supabase = createSupabaseServerClient(env);
    } catch {
      return json({ ok: false, error: "Notification storage is not configured." }, 503);
    }

    const { data, error } = await v2Client(supabase).rpc("requeue_notification_outbox_v2", {
      p_outbox_id: outboxId,
      p_actor_id: session.id,
      p_reason_code: body["reasonCode"],
      p_expected_cycle: body["expectedCycle"],
      p_request_id: body["requestId"],
    });
    if (error || !Number.isSafeInteger(data)) {
      return json({ ok: false, error: "Notification not eligible or cycle changed." }, 409);
    }
    return json({ ok: true, requeued: true, id: outboxId }, 200);
  }

  return null;
}

/** Bounded DB-only retention job, independent of provider configuration and delivery flag. */
export async function purgeNotificationHistory(env?: Record<string, unknown>): Promise<boolean> {
  try {
    const result = await v2Client(createSupabaseServerClient(env)).rpc(
      "purge_expired_notification_history_v2",
      { p_limit: 100 },
    );
    return (
      !result.error &&
      Number.isSafeInteger(result.data) &&
      Number(result.data) >= 0 &&
      Number(result.data) <= 100
    );
  } catch {
    return false;
  }
}
