import { getLiveCallData } from "./aws-sync";
import { dhakaNow, daysLeft, deadlineStatus, type CallRow, type DeadlineStatus } from "./deadlines";
import { readDeadlinesSnapshot, rowToCallRow, type DeadlineRow, type DeadlinesD1 } from "./deadlines-store";
import { DEADLINE_SOURCE_LABEL, DEADLINE_SOURCE_URL, syncDeadlinesFromSource } from "./deadlines-sync";
import { getRuntimeDb, setRuntimeDb } from "./d1-runtime";
import { getServerEnv } from "./server-env";
import { parseSessionCookie, verifySessionToken } from "./portal-api";

const CORS = { "Access-Control-Allow-Origin": "*" };

export interface DeadlineApiItem {
  id: string;
  university_slug: string;
  university_name: string;
  call_label: string;
  call_name: string;
  level: string;
  degree_level: string;
  open_date: string | null;
  close_date: string | null;
  raw_date_text: string;
  open_date_str: string | null;
  deadline_str: string | null;
  fee: string | null;
  application_fee: string | null;
  english_requirement: string | null;
  certificate: string | null;
  moi_accepted: boolean;
  status: DeadlineStatus;
  days_left: number | null;
  portal_url: string | null;
  source_url: string;
}

function json(data: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...CORS, ...headers },
  });
}

function toItem(call: CallRow & { status?: DeadlineStatus | string | null }, now: Date): DeadlineApiItem {
  const status = deadlineStatus(call.open_date, call.close_date, now);
  return {
    id: call.id,
    university_slug: call.university_slug,
    university_name: call.university_name ?? call.university_slug,
    call_label: call.call_name.toLowerCase(),
    call_name: call.call_name,
    level: call.level,
    degree_level: call.level,
    open_date: call.open_date,
    close_date: call.close_date,
    raw_date_text: [call.open_date_str, call.deadline_str].filter(Boolean).join(" → ") || "TBA",
    open_date_str: call.open_date_str ?? null,
    deadline_str: call.deadline_str ?? null,
    fee: call.fee,
    application_fee: call.fee,
    english_requirement: call.certificate ?? null,
    certificate: call.certificate ?? null,
    moi_accepted: /\bMOI\b/i.test(call.certificate ?? ""),
    status,
    days_left: daysLeft(call.close_date, now),
    portal_url: call.portal_url ?? null,
    source_url: call.source_url ?? DEADLINE_SOURCE_URL,
  };
}

function rowsToItems(rows: DeadlineRow[], now: Date): DeadlineApiItem[] {
  return rows.map((row) => toItem(rowToCallRow(row, now), now));
}

/** Used only while D1 has no synced rows yet: the legacy live read. */
async function legacyItems(now: Date): Promise<{ items: DeadlineApiItem[]; source: string; sourceKind: "live" | "fallback"; fetchedAt: string | null }> {
  const live = await getLiveCallData(false);
  return {
    items: live.calls.map((call) => toItem(call, now)),
    source: live.source === "live" ? `${DEADLINE_SOURCE_LABEL}, live read, not yet synced to D1` : `${DEADLINE_SOURCE_LABEL}, bundled snapshot`,
    sourceKind: live.source === "live" ? "live" : "fallback",
    fetchedAt: live.fetchedAt,
  };
}

export async function buildDeadlinesPayload(db: DeadlinesD1 | null, now: Date = dhakaNow()) {
  if (db) {
    const snapshot = await readDeadlinesSnapshot(db);
    if (snapshot.rows.length > 0) {
      const items = rowsToItems(snapshot.rows, now);
      return payloadFor(items, {
        source: `${DEADLINE_SOURCE_LABEL}, synced to D1`,
        sourceKind: "d1",
        lastSyncedAt: snapshot.lastSuccess?.synced_at ?? null,
        lastAttempt: snapshot.lastAttempt,
      });
    }
  }
  const legacy = await legacyItems(now);
  return payloadFor(legacy.items, {
    source: legacy.source,
    sourceKind: legacy.sourceKind,
    lastSyncedAt: legacy.fetchedAt,
    lastAttempt: null,
  });
}

function payloadFor(
  items: DeadlineApiItem[],
  meta: { source: string; sourceKind: "d1" | "live" | "fallback"; lastSyncedAt: string | null; lastAttempt: { status: string; error_message: string | null; synced_at: string } | null },
) {
  const count = (statuses: DeadlineStatus[]) => items.filter((i) => statuses.includes(i.status)).length;
  const universities = new Set(items.map((i) => i.university_name)).size;
  const openCallsCount = count(["open", "closing_soon"]);
  const upcomingCallsCount = count(["upcoming"]);
  const closedCallsCount = count(["closed"]);
  const rollingCallsCount = count(["rolling"]);
  const tbaCallsCount = count(["tba"]);
  const lastAttemptFailed = meta.lastAttempt?.status === "error";

  return {
    ok: true,
    success: true,
    source: meta.source,
    sourceKind: meta.sourceKind,
    lastSyncedAt: meta.lastSyncedAt,
    last_synced_at: meta.lastSyncedAt,
    lastSyncStatus: lastAttemptFailed ? "error" : meta.lastAttempt ? "ok" : null,
    lastSyncError: lastAttemptFailed ? meta.lastAttempt?.error_message ?? null : null,
    totalUniversities: universities,
    total_universities: universities,
    totalCalls: items.length,
    total_calls: items.length,
    openCallsCount,
    open_count: openCallsCount,
    upcomingCallsCount,
    upcoming_count: upcomingCallsCount,
    closedCallsCount,
    closed_count: closedCallsCount,
    rollingCallsCount,
    tbaCallsCount,
    tba_count: tbaCallsCount,
    deadlines: items,
    calls: items,
  };
}

function envValue(env: unknown, key: string): string | undefined {
  const fromEnv = env && typeof env === "object" ? (env as Record<string, unknown>)[key] : undefined;
  if (typeof fromEnv === "string" && fromEnv) return fromEnv;
  return getServerEnv(key) || undefined;
}

async function constantTimeEqual(a: string, b: string): Promise<boolean> {
  const [da, db] = await Promise.all([
    crypto.subtle.digest("SHA-256", new TextEncoder().encode(a)),
    crypto.subtle.digest("SHA-256", new TextEncoder().encode(b)),
  ]);
  const x = new Uint8Array(da);
  const y = new Uint8Array(db);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i]! ^ y[i]!;
  return diff === 0;
}

/** Admin session, or a shared token from ADMIN_TOKEN / CRON_SECRET. */
export async function isSyncAuthorized(request: Request, env: unknown): Promise<boolean> {
  const bearer = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim() || request.headers.get("x-sync-token")?.trim() || "";
  if (bearer) {
    for (const key of ["ADMIN_TOKEN", "CRON_SECRET"]) {
      const secret = envValue(env, key);
      if (secret && (await constantTimeEqual(bearer, secret))) return true;
    }
  }
  const cookie = parseSessionCookie(request);
  const resolvedEnv = env && typeof env === "object" ? (env as Record<string, unknown>) : undefined;
  const session = cookie ? await verifySessionToken(cookie, resolvedEnv) : null;
  return Boolean(session && session.role !== "student");
}

export async function handleDeadlinesApiRequest(request: Request, env?: unknown, _ctx?: unknown): Promise<Response> {
  const path = new URL(request.url).pathname.replace(/\/+$/, "");
  setRuntimeDb(env);

  if (request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: { ...CORS, "Access-Control-Allow-Methods": "GET, HEAD, POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization" },
    });
  }

  if (path === "/api/deadlines/sync") {
    if (request.method !== "POST") {
      return json({ ok: false, error: "Method Not Allowed" }, 405, { Allow: "POST, OPTIONS" });
    }
    if (!(await isSyncAuthorized(request, env))) {
      return json({ ok: false, error: "Unauthorized" }, 401, { "Cache-Control": "no-store" });
    }
    const db = getRuntimeDb();
    if (!db) return json({ ok: false, error: "Deadline storage unavailable" }, 503, { "Cache-Control": "no-store" });

    const outcome = await syncDeadlinesFromSource(db);
    const body = outcome.ok
      ? { ok: true, universities: outcome.universities, calls: outcome.calls, syncedAt: outcome.syncedAt }
      : { ok: false, reason: outcome.reason, universities: outcome.universities, calls: outcome.calls, syncedAt: outcome.syncedAt, error: outcome.error };
    const status = outcome.ok ? 200 : outcome.reason === "fetch_failed" ? 502 : 422;
    return json(body, status, { "Cache-Control": "no-store" });
  }

  if (request.method !== "GET" && request.method !== "HEAD") {
    return json({ error: "Method Not Allowed" }, 405, { Allow: "GET, HEAD, OPTIONS, POST" });
  }

  const payload = await buildDeadlinesPayload(getRuntimeDb());
  return json(payload, 200, { "Cache-Control": "public, max-age=60, s-maxage=60" });
}
