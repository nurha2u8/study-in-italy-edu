import {
  parseStaffNotificationResponse,
  uncertainWacrmResult,
  type WacrmMessageResult,
} from "./wacrm-message-contract";
import { type SeatAlertsEnv } from "./seat-alerts-api";
import { recipientRegistryMatches } from "./outbox-recipients";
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
  | "wacrm_activation_unverified";

// Narrow capability implemented locally on the owner-proven Render baseline (3181c7a).
// New capability deployment, private configuration and owner activation remain unverified.
export const WACRM_DELIVERY_ACTIVATION_REVIEWED = false;

export interface WacrmStaffNotificationConfig {
  apiKey: string;
  baseUrl: string;
  recipientIds: string[];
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
  if (!/^[\x21-\x7e]{1,512}$/.test(apiKey)) {
    return { ok: false, reason: "wacrm_not_configured" };
  }

  // WACRM alone resolves phones. This private UUID set must equal the active local registry.
  let recipientIds: string[];
  try {
    const raw: unknown = JSON.parse(readServerConfigValue(env, "WACRM_STAFF_RECIPIENT_IDS"));
    if (
      !Array.isArray(raw) ||
      raw.length < 1 ||
      raw.length > 20 ||
      raw.some(
        (id) =>
          typeof id !== "string" ||
          !/^([0-9a-f]{8})-([0-9a-f]{4})-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(id),
      ) ||
      new Set(raw).size !== raw.length
    )
      throw new Error("registry");
    recipientIds = raw;
  } catch {
    return { ok: false, reason: "staff_recipient_not_configured" };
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
      recipientIds,
    },
  };
}

export async function sendStaffDocumentAlertViaWacrm(params: {
  env?: SeatAlertsEnv;
  config: WacrmStaffNotificationConfig;
  recipientId: string;
  idempotencyKey: string;
  fetcher?: (request: Request) => Promise<Response>;
}): Promise<WacrmMessageResult> {
  if (
    !/^[\x21-\x7e]{1,512}$/.test(params.config.apiKey) ||
    !params.config.recipientIds.includes(params.recipientId) ||
    !/^[0-9a-f]{64}$/.test(params.idempotencyKey)
  )
    return { ok: false, permanent: true, errorCode: "wacrm_permanent_400" };
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout>;
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(new DOMException("Notification transport deadline", "AbortError"));
    }, WACRM_SEND_TIMEOUT_MS);
  });

  try {
    // UUID-only capability payload — no phones, templates, student/document/Drive metadata.
    // Confirmed source contract; deployed revision is still gated.
    // Render Docker service: HTTPS is the primary transport. Ignore legacy Worker bindings.
    const res = await Promise.race([
      (async () => {
        // Attach the race before asynchronous hashing can delay request creation.
        const registryDigest = await recipientSetDigest(params.config.recipientIds);
        if (controller.signal.aborted)
          throw new DOMException("Notification transport deadline", "AbortError");
        return (params.fetcher ?? fetch)(
          new Request(`${params.config.baseUrl}/api/v1/notifications/staff-document`, {
            method: "POST",
            redirect: "error",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${params.config.apiKey}`,
              "X-Staff-Registry-Digest": registryDigest,
            },
            body: JSON.stringify({
              recipient_id: params.recipientId,
              idempotency_key: params.idempotencyKey,
              category: "staff_document_available",
            }),
            signal: controller.signal,
          }),
        );
      })(),
      deadline,
    ]);

    const text = await Promise.race([res.text().catch(() => ""), deadline]);
    return parseStaffNotificationResponse(res.status, text, res.headers.get("Retry-After"));
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === "AbortError";
    return uncertainWacrmResult(isTimeout ? "wacrm_timeout" : "wacrm_network_error");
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
    (!WACRM_DELIVERY_ACTIVATION_REVIEWED ||
      readServerConfigValue(env, "WACRM_OUTBOX_CONTRACT") !== "staff-notifications-v1-reviewed")
  ) {
    return { ...summary, reason: "wacrm_activation_unverified" };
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
  if (
    registry.error ||
    !recipientRegistryMatches(
      Object.fromEntries(cfg.config.recipientIds.map((id) => [id, "private"])),
      registry.data,
    )
  )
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
        !cfg.config.recipientIds.includes(r["recipient_id"])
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
        recipientId: recipient.recipient_id,
        idempotencyKey: await notificationRequestKey(row.id, recipient.recipient_id),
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
        configured: cfg.ok && WACRM_DELIVERY_ACTIVATION_REVIEWED,
        configStatus: cfg.ok ? "wacrm_activation_unverified" : cfg.reason,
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

/** Deterministic opaque domain-separated event/recipient key, independent of phone and retry cycle.
 * Existing event IDs are random UUIDs, never document/student/Drive identifiers. No schema change.
 */
export async function notificationRequestKey(
  eventId: string,
  recipientId: string,
): Promise<string> {
  if (!UUID.test(eventId) || !UUID.test(recipientId))
    throw new Error("Invalid notification identity");
  const bytes = new TextEncoder().encode(
    "study-staff-notification/v1:" + eventId.toLowerCase() + ":" + recipientId.toLowerCase(),
  );
  return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}

export async function recipientSetDigest(ids: string[]): Promise<string> {
  const bytes = new TextEncoder().encode([...ids].sort().join("\n"));
  return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}
