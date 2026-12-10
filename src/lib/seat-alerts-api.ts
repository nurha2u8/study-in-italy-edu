import { ensureSeatAlertAttempts, claimSeatAlertAttempt, settleSeatAlertAttempts } from "./seat-alert-delivery";
/**
 * CEnT-S Seat Alerts Registration, Hook Diagnostic & Cron Notifier Handler
 *
 * Handles:
 * - POST /api/seat-alerts/register
 * - GET  /api/seat-alerts/hook-check (read-only health check, sends zero messages)
 * - Scheduled cron check (`syncCisiaSeatsAndNotify`)
 *
 * Phone normalization:
 * - `phone` (e.g. "+8801567986095") for D1 / Supabase / wp.alii.uk CRM storage
 * - `digits` (e.g. "8801567986095") for Meta WhatsApp Cloud API `to` field
 */

import {
  normalizeSeatAlertPhone,
  type PhoneNormalizationResult,
} from "./seat-alerts-phone";
import {
  OFFICIAL_CISIA_CALENDAR_URL,
  SHAHRIAR_CENTS_API_URL,
  parseCisiaAtHomeSessions,
  parseShahriarBoardTables,
  isTrulyBookableCasaSession,
  isDateStrictlyAfterRomeToday,
  fetchVerifiedLiveCentsSessions,
  type SessionItem,
} from "./cents";
import { getServerEnv } from "./server-env";
import { parseSessionCookie, verifySessionToken } from "./portal-api";

async function isSeatAlertsOperatorAuthorized(
  request: Request,
  env?: SeatAlertsEnv
): Promise<boolean> {
  const cronSecret = readConfigValue(env, "CRON_SECRET");
  const adminToken = readConfigValue(env, "ADMIN_TOKEN");
  const authHeader = request.headers.get("authorization") || "";
  const bearer = authHeader.toLowerCase().startsWith("bearer ")
    ? authHeader.slice(7).trim()
    : "";
  const headerSecret =
    request.headers.get("x-cron-secret")?.trim() ||
    request.headers.get("x-admin-token")?.trim() ||
    "";
  const provided = bearer || headerSecret;
  if (
    provided &&
    ((cronSecret && (await constantTimeEqual(provided, cronSecret))) ||
      (adminToken && (await constantTimeEqual(provided, adminToken))))
  ) {
    return true;
  }

  const rawCookie = parseSessionCookie(request);
  if (rawCookie) {
    const session = await verifySessionToken(
      rawCookie,
      env as Record<string, unknown> | undefined
    );
    if (session && session.role !== "student") {
      return true;
    }
  }

  return false;
}

async function constantTimeEqual(a: string, b: string): Promise<boolean> {
  const encoder = new TextEncoder();
  const [da, db] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(a)),
    crypto.subtle.digest("SHA-256", encoder.encode(b)),
  ]);
  const x = new Uint8Array(da);
  const y = new Uint8Array(db);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i]! ^ y[i]!;
  return diff === 0;
}

export const WP_CRM_BASE_URL = "https://wp.alii.uk";
export const META_GRAPH_API_VERSION = "v22.0";
export const DEFAULT_WHATSAPP_TEMPLATE = "hello_world";
export const DEFAULT_WHATSAPP_TEMPLATE_LANG = "en_US";
export const FALLBACK_UTILITY_TEMPLATE = "eurobangla_followup";
export const FALLBACK_UTILITY_TEMPLATE_LANG = "en";
export const CENTS_CRM_TAG = "cents-seat-alert";

export interface D1PreparedStatementLike {
  bind(...values: unknown[]): D1PreparedStatementLike;
  run(): Promise<{ meta?: { changes?: number } }>;
  first?<T = Record<string, unknown>>(): Promise<T | null>;
  all?<T = Record<string, unknown>>(): Promise<{ results?: T[] }>;
}

export interface D1DatabaseLike {
  prepare(query: string): D1PreparedStatementLike;
}

export interface SeatAlertsEnv {
  DB?: D1DatabaseLike;
  WACRM?: {
    fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response>;
  };
  WHATSAPP_TOKEN?: string;
  PHONE_NUMBER_ID?: string;
  WABA_ID?: string;
  WHATSAPP_CONFIRM_TEMPLATE?: string;
  WHATSAPP_CONFIRM_TEMPLATE_LANG?: string;
  WHATSAPP_ALERT_TEMPLATE?: string;
  WHATSAPP_ALERT_TEMPLATE_LANG?: string;
  CRON_SECRET?: string;
  ADMIN_TOKEN?: string;
  WACRM_API_URL?: string;
  WACRM_BASE_URL?: string;
  WACRM_API_KEY?: string;
  SEAT_ALERTS_SUPABASE_URL?: string;
  SEAT_ALERTS_SUPABASE_SERVICE_KEY?: string;
  [key: string]: unknown;
}

export interface StoredSeatAlertSubscriber {
  phone: string;
  full_name: string | null;
  email: string | null;
  is_active: boolean;
  preferred_lang?: "bn" | "en";
  notified_sessions?: string[];
  created_at: number;
  updated_at: number;
}

interface ResolvedTemplateConfig {
  templateName: string;
  templateLang: string;
  fallbackUtilityTemplate?: { name: string; lang: string };
}

interface MetaTemplateSendResult {
  sent: boolean;
  messageId?: string;
  templateUsed: string;
  sendKind: "template" | "text";
  httpStatus?: number;
  responseBody?: string;
  errorCode?: number;
  error?: string;
}

const MEM_SUBSCRIBERS = new Map<string, StoredSeatAlertSubscriber>();

type RateLimitEntry = { count: number; windowStart: number };
const IP_RATE_LIMITS = new Map<string, RateLimitEntry>();
const MAX_REQUESTS_PER_WINDOW = 10;
const WINDOW_DURATION_MS = 10 * 60 * 1000;

let WABA_TEMPLATE_CACHE: {
  wabaId: string;
  expiresAt: number;
  templates: Array<{ name: string; language: string; status: string; category: string }>;
} | null = null;

export function resetSeatAlertsMemoryForTest(): void {
  MEM_SUBSCRIBERS.clear();
  IP_RATE_LIMITS.clear();
  WABA_TEMPLATE_CACHE = null;
}

export function getSeatAlertsMemorySubscribersForTest(): Map<string, StoredSeatAlertSubscriber> {
  return MEM_SUBSCRIBERS;
}

export { normalizeSeatAlertPhone, type PhoneNormalizationResult };

export function readConfigValue(env: SeatAlertsEnv | undefined, key: string): string {
  const fromEnv = env?.[key];
  if (typeof fromEnv === "string" && fromEnv.trim()) {
    return fromEnv.trim();
  }
  const fromRuntime = getServerEnv(key);
  return typeof fromRuntime === "string" ? fromRuntime.trim() : "";
}

export async function wacrmFetch(
  env: SeatAlertsEnv | undefined,
  baseUrl: string,
  path: string,
  init?: RequestInit
): Promise<Response> {
  const targetUrl = `${baseUrl.replace(/\/+$/, "")}${path}`;
  if (env?.WACRM && typeof env.WACRM.fetch === "function") {
    return env.WACRM.fetch(new Request(targetUrl, init));
  }
  return fetch(targetUrl, init);
}

function summarizeMetaError(rawText: string, httpStatus: number): { errorCode?: number; concise: string } {
  try {
    const parsed = JSON.parse(rawText) as {
      error?: { message?: string; code?: number; error_subcode?: number; fbtrace_id?: string };
    };
    const err = parsed?.error;
    if (err?.message) {
      return {
        ...(typeof err.code === "number" ? { errorCode: err.code } : {}),
        concise: err.message,
      };
    }
  } catch {
    // Non-JSON error body
  }
  return { concise: `Meta HTTP ${httpStatus}${rawText ? `: ${rawText.slice(0, 180)}` : ""}` };
}

export function checkProxyIpRateLimit(ip: string): { allowed: boolean; resetMinutes: number } {
  const now = Date.now();
  const entry = IP_RATE_LIMITS.get(ip);

  if (IP_RATE_LIMITS.size > 1000) {
    for (const [key, val] of IP_RATE_LIMITS.entries()) {
      if (now - val.windowStart >= WINDOW_DURATION_MS) {
        IP_RATE_LIMITS.delete(key);
      }
    }
  }

  if (!entry || now - entry.windowStart >= WINDOW_DURATION_MS) {
    IP_RATE_LIMITS.set(ip, { count: 1, windowStart: now });
    return { allowed: true, resetMinutes: 10 };
  }

  if (entry.count >= MAX_REQUESTS_PER_WINDOW) {
    const remainingMs = entry.windowStart + WINDOW_DURATION_MS - now;
    return { allowed: false, resetMinutes: Math.max(1, Math.ceil(remainingMs / 60000)) };
  }

  entry.count += 1;
  return { allowed: true, resetMinutes: 10 };
}

async function fetchWabaTemplates(
  wabaId: string,
  token: string,
  forceRefresh = false
): Promise<{
  ok: boolean;
  status?: number;
  templates: Array<{ name: string; language: string; status: string; category: string }>;
  error?: string;
}> {
  if (!wabaId || !token) {
    return { ok: false, templates: [], error: "WABA_ID or WHATSAPP_TOKEN missing" };
  }

  const now = Date.now();
  if (!forceRefresh && WABA_TEMPLATE_CACHE && WABA_TEMPLATE_CACHE.wabaId === wabaId && WABA_TEMPLATE_CACHE.expiresAt > now) {
    return { ok: true, status: 200, templates: WABA_TEMPLATE_CACHE.templates };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(
      `https://graph.facebook.com/${META_GRAPH_API_VERSION}/${wabaId}/message_templates?fields=name,language,status,category&limit=50`,
      {
        headers: { Authorization: `Bearer ${token}` },
        signal: controller.signal,
      }
    ).finally(() => clearTimeout(timer));

    const text = await res.text().catch(() => "");
    if (!res.ok) {
      return { ok: false, status: res.status, templates: [], error: text.slice(0, 300) };
    }

    const json = (() => {
      try {
        return JSON.parse(text) as {
          data?: Array<{ name?: string; language?: string; status?: string; category?: string }>;
        };
      } catch {
        return {};
      }
    })();

    const templates = (json.data || [])
      .filter((t) => t.name)
      .map((t) => ({
        name: String(t.name),
        language: String(t.language || DEFAULT_WHATSAPP_TEMPLATE_LANG),
        status: String(t.status || ""),
        category: String(t.category || ""),
      }));

    WABA_TEMPLATE_CACHE = {
      wabaId,
      expiresAt: now + 5 * 60 * 1000,
      templates,
    };

    return { ok: true, status: res.status, templates };
  } catch (err) {
    return {
      ok: false,
      templates: [],
      error: err instanceof Error ? err.message : "Failed to fetch WABA templates",
    };
  }
}

async function resolveConfirmationTemplateConfig(
  env: SeatAlertsEnv | undefined,
  purpose: "confirm" | "alert" = "confirm"
): Promise<ResolvedTemplateConfig> {
  let dbTemplate: string | null = null;
  let dbLang: string | null = null;

  if (env?.DB) {
    try {
      const tKey = purpose === "alert" ? "seat_alerts_alert_template" : "seat_alerts_template";
      const lKey = purpose === "alert" ? "seat_alerts_alert_template_lang" : "seat_alerts_template_lang";

      const tStmt = env.DB.prepare("SELECT value FROM bot_settings WHERE key = ?1").bind(tKey);
      if (typeof tStmt.first === "function") {
        const row = await tStmt.first<{ value?: string }>();
        if (row?.value?.trim()) dbTemplate = row.value.trim();
      }
      const lStmt = env.DB.prepare("SELECT value FROM bot_settings WHERE key = ?1").bind(lKey);
      if (typeof lStmt.first === "function") {
        const row = await lStmt.first<{ value?: string }>();
        if (row?.value?.trim()) dbLang = row.value.trim();
      }
    } catch {
      // bot_settings lookup is optional
    }
  }

  const envTemplateKey = purpose === "alert" ? "WHATSAPP_ALERT_TEMPLATE" : "WHATSAPP_CONFIRM_TEMPLATE";
  const envLangKey = purpose === "alert" ? "WHATSAPP_ALERT_TEMPLATE_LANG" : "WHATSAPP_CONFIRM_TEMPLATE_LANG";

  const envTemplate = readConfigValue(env, envTemplateKey) || readConfigValue(env, "WHATSAPP_CONFIRM_TEMPLATE");
  const envLang = readConfigValue(env, envLangKey) || readConfigValue(env, "WHATSAPP_CONFIRM_TEMPLATE_LANG");

  if (envTemplate || dbTemplate) {
    return {
      templateName: envTemplate || dbTemplate || DEFAULT_WHATSAPP_TEMPLATE,
      templateLang: envLang || dbLang || DEFAULT_WHATSAPP_TEMPLATE_LANG,
    };
  }

  const wabaId = readConfigValue(env, "WABA_ID");
  const waToken = readConfigValue(env, "WHATSAPP_TOKEN");
  if (wabaId && waToken) {
    const wabaRes = await fetchWabaTemplates(wabaId, waToken);
    if (wabaRes.ok) {
      const approved = wabaRes.templates.filter((t) => t.status === "APPROVED");
      const preferredPattern =
        purpose === "alert"
          ? /seat_alerts_alert|(cents|seat).*alert/i
          : /(cents.*confirm|seat.*confirm|seat_alert|cents)/i;
      const customMatch = approved.find(
        (t) => t.name !== DEFAULT_WHATSAPP_TEMPLATE && preferredPattern.test(t.name)
      );
      const followupApproved = approved.find((t) => t.name === FALLBACK_UTILITY_TEMPLATE);
      if (customMatch) {
        return {
          templateName: customMatch.name,
          templateLang: customMatch.language,
          ...(followupApproved && customMatch.name !== followupApproved.name
            ? { fallbackUtilityTemplate: { name: followupApproved.name, lang: followupApproved.language } }
            : {}),
        };
      }
      if (followupApproved) {
        return { templateName: followupApproved.name, templateLang: followupApproved.language };
      }
      const anyApproved = approved.find((t) => t.name !== DEFAULT_WHATSAPP_TEMPLATE && t.category === "UTILITY");
      if (anyApproved) {
        return { templateName: anyApproved.name, templateLang: anyApproved.language };
      }
    }
  }

  return {
    templateName: DEFAULT_WHATSAPP_TEMPLATE,
    templateLang: DEFAULT_WHATSAPP_TEMPLATE_LANG,
  };
}

async function logSeatAlertMessage(
  db: D1DatabaseLike | undefined,
  digitsOnly: string,
  sender: "student" | "ai",
  body: string,
  msgType: "text" | "system" | "error",
  waMessageId: string | null
): Promise<void> {
  if (!db) return;
  try {
    await db
      .prepare(
        `INSERT INTO messages (phone, sender, body, msg_type, wa_message_id, model_used, timestamp)
         VALUES (?1, ?2, ?3, ?4, ?5, NULL, ?6)`
      )
      .bind(digitsOnly, sender, body.slice(0, 1500), msgType, waMessageId, Date.now())
      .run();
  } catch {
    // Non-fatal if standalone D1 database does not contain bot messages table
  }
}

function parseNotifiedSessions(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw.map((x) => String(x)).filter(Boolean);
  }
  if (typeof raw === "string" && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.map((x) => String(x)).filter(Boolean) : [];
    } catch {
      return [];
    }
  }
  return [];
}

function mergeNotifiedSessions(existingRaw: unknown, newlySentIds: string[]): string[] {
  const merged = new Set(parseNotifiedSessions(existingRaw));
  for (const id of newlySentIds) {
    if (id) merged.add(id);
  }
  return Array.from(merged);
}

async function ensureSeatAlertColumns(db: D1DatabaseLike): Promise<void> {
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS seat_alert_subscribers (
        phone TEXT PRIMARY KEY,
        full_name TEXT,
        email TEXT,
        active INTEGER NOT NULL DEFAULT 1,
        created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000),
        notified_sessions TEXT NOT NULL DEFAULT '[]',
        preferred_lang TEXT NOT NULL DEFAULT 'bn'
      )`
    )
    .run();

  try {
    const infoStmt = db.prepare("PRAGMA table_info(seat_alert_subscribers)");
    if (typeof infoStmt.all === "function") {
      const cols = (await infoStmt.all<{ name?: string }>()).results || [];
      if (cols.length > 0) {
        const colNames = new Set(cols.map((c) => String(c.name || "")));
        if (!colNames.has("notified_sessions")) {
          await db
            .prepare("ALTER TABLE seat_alert_subscribers ADD COLUMN notified_sessions TEXT NOT NULL DEFAULT '[]'")
            .run()
            .catch((e) => {
              if (!/duplicate column/i.test(String(e))) throw e;
            });
        }
        if (!colNames.has("preferred_lang")) {
          await db
            .prepare("ALTER TABLE seat_alert_subscribers ADD COLUMN preferred_lang TEXT NOT NULL DEFAULT 'bn'")
            .run()
            .catch((e) => {
              if (!/duplicate column/i.test(String(e))) throw e;
            });
        }
      }
    }
  } catch {
    // non-fatal on mock DBs without PRAGMA support
  }
}

async function hasRecent24hInboundInD1(
  db: D1DatabaseLike | undefined,
  digitsOnly: string,
  normalizedPhone: string
): Promise<boolean> {
  if (!db) return false;
  try {
    const cutoff = Date.now() - 24 * 60 * 60 * 1000;
    const stmt = db
      .prepare(
        `SELECT timestamp FROM messages
         WHERE (phone = ?1 OR phone = ?2)
           AND sender = 'student'
           AND timestamp >= ?3
         LIMIT 1`
      )
      .bind(digitsOnly, normalizedPhone, cutoff);
    if (typeof stmt.first === "function") {
      const row = await stmt.first<{ timestamp?: number }>();
      return typeof row?.timestamp === "number";
    }
  } catch {
    // non-fatal if messages table is unavailable
  }
  return false;
}

async function upsertSubscriberInD1(
  db: D1DatabaseLike,
  normalizedPhone: string,
  digitsOnly: string,
  fullName: string | null,
  email: string | null,
  preferredLang: "bn" | "en" = "bn"
): Promise<void> {
  const now = Date.now();
  await ensureSeatAlertColumns(db);

  await db
    .prepare(
      `INSERT INTO seat_alert_subscribers (phone, full_name, email, active, created_at, notified_sessions, preferred_lang)
       VALUES (?1, ?2, ?3, 1, ?4, '[]', ?5)
       ON CONFLICT(phone) DO UPDATE SET
         full_name = COALESCE(?2, seat_alert_subscribers.full_name),
         email = COALESCE(?3, seat_alert_subscribers.email),
         active = 1,
         created_at = ?4,
         preferred_lang = COALESCE(?5, seat_alert_subscribers.preferred_lang)`
    )
    .bind(normalizedPhone, fullName, email, now, preferredLang)
    .run();

  if (digitsOnly && digitsOnly !== normalizedPhone) {
    await db
      .prepare("DELETE FROM seat_alert_subscribers WHERE phone = ?1")
      .bind(digitsOnly)
      .run()
      .catch(() => {});
  }

  try {
    await db
      .prepare(
        `INSERT INTO conversations (phone, student_name, alerts_subscribed, bot_paused, last_message_at)
         VALUES (?1, ?2, 1, 0, ?3)
         ON CONFLICT(phone) DO UPDATE SET
           student_name = COALESCE(?2, conversations.student_name),
           alerts_subscribed = 1,
           last_message_at = ?3`
      )
      .bind(digitsOnly, fullName, now)
      .run();

    const note = `[CEnT-S Seat Alerts Registered]: ${fullName || "Student"} (${normalizedPhone})${email ? ` • Email: ${email}` : ""}`;
    await logSeatAlertMessage(db, digitsOnly, "student", note, "system", null);
  } catch {
    // Non-fatal if standalone D1 database does not have bot messaging tables
  }
}

async function unsubscribeInD1(
  db: D1DatabaseLike,
  normalizedPhone: string,
  digitsOnly: string
): Promise<boolean> {
  try {
    await ensureSeatAlertColumns(db);
    const res = await db
      .prepare("UPDATE seat_alert_subscribers SET active = 0, notified_sessions = '[]' WHERE phone = ?1 OR phone = ?2")
      .bind(normalizedPhone, digitsOnly)
      .run();
    await db
      .prepare("UPDATE conversations SET alerts_subscribed = 0 WHERE phone = ?1 OR phone = ?2")
      .bind(digitsOnly, normalizedPhone)
      .run()
      .catch(() => {});
    return (res.meta?.changes || 0) > 0;
  } catch (err) {
    console.error("[seat-alerts] Failed to unsubscribe in D1:", err);
    throw err;
  }
}

async function upsertSubscriberInSupabase(
  supabaseUrl: string,
  serviceKey: string,
  normalizedPhone: string,
  fullName: string | null,
  email: string | null
): Promise<void> {
  const baseUrl = supabaseUrl.replace(/\/+$/, "");
  const res = await fetch(`${baseUrl}/rest/v1/seat_alert_subscribers?on_conflict=phone`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      Prefer: "resolution=merge-duplicates,return=minimal",
    },
    body: JSON.stringify({
      phone: normalizedPhone,
      full_name: fullName,
      email,
      is_active: true,
    }),
  });

  if (!res.ok) {
    const errBody = await res.text().catch(() => "");
    throw new Error(`Supabase upsert failed (${res.status}): ${errBody.slice(0, 300)}`);
  }
}

function sanitizeMetaTemplateParam(input: string, maxLen = 160): string {
  const cleaned = input
    .replace(/[\r\n\t]+/g, " ")
    .replace(/\s{2,}/g, " ")
    .trim();
  if (!cleaned) return "CEnT-S seat alert update";
  return cleaned.length > maxLen ? `${cleaned.slice(0, maxLen - 3).trimEnd()}...` : cleaned;
}

function buildConfirmTemplateParam(studentName: string, normalizedPhone: string): string {
  return sanitizeMetaTemplateParam(
    `CEnT-S seat alerts active for ${studentName} (${normalizedPhone}) on it.alii.uk/cents-seat-tracker`
  );
}

function buildSeatAlertTemplateParam(
  sessions: Array<{ university: string; testDate: string; seats?: number | null }>
): string {
  const summary = sessions
    .slice(0, 2)
    .map((s) => `${s.university} (${s.testDate}${s.seats != null ? `, ${s.seats} seats` : ""})`)
    .join("; ");
  return sanitizeMetaTemplateParam(`CEnT-S @CASA seat OPEN: ${summary} - book on it.alii.uk/cents-seat-tracker`);
}

function buildSeatAlertSessionText(
  sessions: Array<{ university: string; testDate: string; seats?: number | null }>,
  _preferredLang: "bn" | "en" = "en"
): string {
  const lines = sessions
    .slice(0, 4)
    .map(
      (s) =>
        `• ${s.university} — ${s.testDate}${s.seats != null ? ` (${s.seats} seats)` : ""}`
    )
    .join("\n");

  return (
    `🚨 CEnT-S (@CASA) SEAT ALERT — SEATS OPEN!\n\n` +
    `New at-home (@CASA) CEnT-S seats are available right now on CISIA:\n${lines}\n\n` +
    `🔗 Book immediately on CISIA:\n${OFFICIAL_CISIA_CALENDAR_URL}\n\n` +
    `📍 Live Tracker: https://it.alii.uk/cents-seat-tracker\n\n` +
    `Reply /stop anytime to unsubscribe.`
  );
}

function buildConfirmationText(studentName: string, normalizedPhone: string): string {
  return (
    `✅ Thank you for registering for CEnT-S Seat Alerts!\n\n` +
    `Hi ${studentName}, your WhatsApp number (${normalizedPhone}) is now subscribed with Euro-Bangla Student Helpline (https://it.alii.uk/cents-seat-tracker). We will alert you here as soon as at-home (@CASA) seats open.\n\n` +
    `Reply /stop anytime to unsubscribe.`
  );
}

async function sendMetaConfirmationWithFallback(
  phoneNumberId: string,
  token: string,
  recipientDigits: string,
  templateName: string,
  templateLang: string,
  fallbackTextBody: string,
  options?: {
    bodyParamText?: string | undefined;
    preferSessionTextFirst?: boolean | undefined;
    fallbackUtilityTemplate?: { name: string; lang: string } | undefined;
  }
): Promise<MetaTemplateSendResult> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);

  try {
    const postToMeta = async (payload: Record<string, unknown>, label: string, sendKind: "template" | "text") => {
      const res = await fetch(
        `https://graph.facebook.com/${META_GRAPH_API_VERSION}/${phoneNumberId}/messages`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
          signal: controller.signal,
        }
      );
      const rawText = await res.text().catch(() => "");
      const summary = summarizeMetaError(rawText, res.status);
      return {
        ok: res.ok,
        status: res.status,
        rawText,
        label,
        sendKind,
        ...(typeof summary.errorCode === "number" ? { errorCode: summary.errorCode } : {}),
        concise: summary.concise,
      };
    };

    const sendTemplateAttempt = (name: string, lang: string) => {
      const templateObj: Record<string, unknown> = {
        name,
        language: { code: lang },
      };
      if (name === FALLBACK_UTILITY_TEMPLATE) {
        templateObj["components"] = [
          {
            type: "body",
            parameters: [
              {
                type: "text",
                text: sanitizeMetaTemplateParam(options?.bodyParamText || fallbackTextBody),
              },
            ],
          },
        ];
      }
      return postToMeta(
        {
          messaging_product: "whatsapp",
          recipient_type: "individual",
          to: recipientDigits,
          type: "template",
          template: templateObj,
        },
        name,
        "template"
      );
    };

    const sendSessionTextAttempt = () =>
      postToMeta(
        {
          messaging_product: "whatsapp",
          recipient_type: "individual",
          to: recipientDigits,
          type: "text",
          text: { body: fallbackTextBody },
        },
        "session_text",
        "text"
      );

    // Inside active 24h window for seat alerts: send rich bilingual text first; fall back to template on #131047.
    if (options?.preferSessionTextFirst) {
      const directTextAttempt = await sendSessionTextAttempt();
      if (directTextAttempt.ok) {
        console.log(
          `[seat-alerts] Meta WhatsApp Cloud API delivered 24h session_text to ${recipientDigits}`
        );
        return {
          sent: true,
          ...((): { messageId?: string } => {
            try {
              const p = JSON.parse(directTextAttempt.rawText) as { messages?: Array<{ id?: string }> };
              return p?.messages?.[0]?.id ? { messageId: p.messages[0].id } : {};
            } catch {
              return {};
            }
          })(),
          templateUsed: directTextAttempt.label,
          sendKind: directTextAttempt.sendKind,
          httpStatus: directTextAttempt.status,
          responseBody: directTextAttempt.rawText,
        };
      }
    }

    let attempt = await sendTemplateAttempt(templateName, templateLang);

    // 1. If a primary custom template fails and eurobangla_followup is approved in WABA, try it before hello_world
    if (
      !attempt.ok &&
      options?.fallbackUtilityTemplate &&
      options.fallbackUtilityTemplate.name !== templateName
    ) {
      console.warn(
        `[seat-alerts] Primary template '${templateName}' failed (${attempt.status}); trying '${options.fallbackUtilityTemplate.name}'`
      );
      attempt = await sendTemplateAttempt(
        options.fallbackUtilityTemplate.name,
        options.fallbackUtilityTemplate.lang
      );
    }

    // 2. If a custom template fails/is pending, try hello_world template
    if (!attempt.ok && templateName !== DEFAULT_WHATSAPP_TEMPLATE) {
      console.error(
        `[seat-alerts] Meta template '${templateName}' (${templateLang}) failed (${attempt.status}): ${attempt.rawText}`
      );
      attempt = await sendTemplateAttempt(DEFAULT_WHATSAPP_TEMPLATE, DEFAULT_WHATSAPP_TEMPLATE_LANG);
    }

    // 3. Live production numbers cannot send hello_world (#131058); try free-form text for 24h-active users
    if (!attempt.ok && attempt.errorCode === 131058 && !options?.preferSessionTextFirst) {
      console.warn(
        `[seat-alerts] Meta rejected hello_world (#131058 on live phone), trying session text fallback for ${recipientDigits}`
      );
      const textAttempt = await sendSessionTextAttempt();
      if (textAttempt.ok) {
        attempt = textAttempt;
      } else {
        // Keep clearest reason (if text failed due to 24h window #131047, surface it; else keep #131058)
        attempt = textAttempt.errorCode === 131047 ? textAttempt : attempt;
      }
    }

    if (!attempt.ok) {
      console.error(
        `[seat-alerts] Meta WhatsApp Cloud API failed for ${recipientDigits} (${attempt.status}): ${attempt.rawText}`
      );
      return {
        sent: false,
        templateUsed: attempt.label,
        sendKind: attempt.sendKind,
        httpStatus: attempt.status,
        responseBody: attempt.rawText,
        ...(typeof attempt.errorCode === "number" ? { errorCode: attempt.errorCode } : {}),
        error: attempt.concise,
      };
    }

    const parsed = (() => {
      try {
        return JSON.parse(attempt.rawText) as { messages?: Array<{ id?: string }> };
      } catch {
        return {};
      }
    })();
    const messageId = parsed?.messages?.[0]?.id;

    console.log(
      `[seat-alerts] Meta WhatsApp Cloud API delivered ${attempt.sendKind} '${attempt.label}' to ${recipientDigits}: wamid=${messageId || "none"}`
    );

    return {
      sent: true,
      ...(messageId ? { messageId } : {}),
      templateUsed: attempt.label,
      sendKind: attempt.sendKind,
      httpStatus: attempt.status,
      responseBody: attempt.rawText,
    };
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : String(err);
    console.error(`[seat-alerts] Meta WhatsApp Cloud API request error for ${recipientDigits}:`, err);
    return { sent: false, templateUsed: templateName, sendKind: "template", error: errMsg };
  } finally {
    clearTimeout(timeoutId);
  }
}

async function syncToWpAliiCrm(
  env: SeatAlertsEnv | undefined,
  normalizedPhone: string,
  studentName: string,
  email: string | null,
  shouldSendViaCrm: boolean,
  templateName: string,
  templateLang: string,
  fallbackTextBody: string
): Promise<{
  synced: boolean;
  whatsappSent: boolean;
  messageId?: string;
  contactId?: string;
  reason?: string;
}> {
  const apiKey = readConfigValue(env, "WACRM_API_KEY");
  if (!apiKey) {
    return { synced: false, whatsappSent: false, reason: "WACRM_API_KEY not configured" };
  }

  const baseUrl = (
    readConfigValue(env, "WACRM_API_URL") ||
    readConfigValue(env, "WACRM_BASE_URL") ||
    WP_CRM_BASE_URL
  ).replace(/\/+$/, "");

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);

  try {
    // 1. Upsert contact + assign "cents-seat-alert" tag via wp.alii.uk /api/v1/contacts
    const contactRes = await wacrmFetch(env, baseUrl, "/api/v1/contacts", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        phone: normalizedPhone,
        name: studentName,
        ...(email ? { email } : {}),
        tags: [CENTS_CRM_TAG],
      }),
      signal: controller.signal,
    });

    const contactText = await contactRes.text().catch(() => "");
    if (!contactRes.ok) {
      console.error(
        `[seat-alerts] wp.alii.uk contact sync failed (${contactRes.status}): ${contactText.slice(0, 400)}`
      );
      return {
        synced: false,
        whatsappSent: false,
        reason: `wp.alii.uk contact sync HTTP ${contactRes.status}`,
      };
    }

    const contactJson = (() => {
      try {
        return JSON.parse(contactText) as { data?: { id?: string } };
      } catch {
        return {};
      }
    })();
    const contactId = contactJson?.data?.id;

    if (contactId && contactRes.status === 200) {
      await wacrmFetch(env, baseUrl, `/api/v1/contacts/${contactId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          name: studentName,
          ...(email ? { email } : {}),
        }),
        signal: controller.signal,
      }).catch(() => {});
    }

    // 2. Fallback dispatch via wp.alii.uk /api/v1/messages (matches route.ts exact schema: template.language as string)
    if (shouldSendViaCrm) {
      const sendViaCrm = async (body: Record<string, unknown>) => {
        const res = await wacrmFetch(env, baseUrl, "/api/v1/messages", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify(body),
          signal: controller.signal,
        });
        const text = await res.text().catch(() => "");
        return { ok: res.ok, status: res.status, text };
      };

      let msgRes = await sendViaCrm({
        to: normalizedPhone,
        type: "template",
        name: studentName,
        template: {
          name: templateName,
          language: templateLang,
        },
      });

      // If hello_world fails on live number (#131058), fall back to v1 text send (succeeds inside 24h window & persists in wacrm inbox)
      if (!msgRes.ok && (msgRes.text.includes("131058") || templateName === DEFAULT_WHATSAPP_TEMPLATE)) {
        const textAttempt = await sendViaCrm({
          to: normalizedPhone,
          type: "text",
          name: studentName,
          text: fallbackTextBody,
        });
        if (textAttempt.ok) {
          msgRes = textAttempt;
        }
      }

      if (!msgRes.ok) {
        const parsedErr = (() => {
          try {
            const j = JSON.parse(msgRes.text) as { error?: { message?: string } | string };
            return typeof j.error === "string" ? j.error : j.error?.message || msgRes.text.slice(0, 220);
          } catch {
            return msgRes.text.slice(0, 220);
          }
        })();
        console.error(
          `[seat-alerts] wp.alii.uk message dispatch failed (${msgRes.status}): ${msgRes.text.slice(0, 400)}`
        );
        return {
          synced: true,
          ...(contactId ? { contactId } : {}),
          whatsappSent: false,
          reason: `wp.alii.uk (${msgRes.status}): ${parsedErr}`,
        };
      }

      const msgJson = (() => {
        try {
          return JSON.parse(msgRes.text) as { data?: { whatsapp_message_id?: string } };
        } catch {
          return {};
        }
      })();
      const waMsgId = msgJson?.data?.whatsapp_message_id;

      return {
        synced: true,
        ...(contactId ? { contactId } : {}),
        whatsappSent: true,
        ...(waMsgId ? { messageId: waMsgId } : {}),
      };
    }

    return {
      synced: true,
      ...(contactId ? { contactId } : {}),
      whatsappSent: false,
    };
  } catch (err) {
    console.error("[seat-alerts] wp.alii.uk outbound sync error:", err);
    return {
      synced: false,
      whatsappSent: false,
      reason: err instanceof Error ? err.message : "CRM sync error",
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

const CENTS_CACHE_MAX_AGE_MS = 15 * 60 * 1000;

function getTodayIsoInDhaka(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

function parseExamDateToIso(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  const isoMatch = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})\b/);
  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2]!.padStart(2, "0")}-${isoMatch[3]!.padStart(2, "0")}`;
  }
  const dmyMatch = trimmed.match(/\b(\d{1,2})[/-](\d{1,2})[/-](\d{4})\b/);
  if (dmyMatch) {
    return `${dmyMatch[3]}-${dmyMatch[2]!.padStart(2, "0")}-${dmyMatch[1]!.padStart(2, "0")}`;
  }
  return null;
}

function isSessionDateOnOrAfterDhakaToday(
  testDate: string | null | undefined,
  now = new Date()
): boolean {
  const iso = parseExamDateToIso(testDate);
  if (!iso) return true;
  return iso >= getTodayIsoInDhaka(now);
}

/**
 * Read-only health check for /api/seat-alerts/hook-check.
 * Never sends outbound WhatsApp messages.
 */
async function handleHookCheck(
  env: SeatAlertsEnv | undefined,
  corsHeaders: Record<string, string>,
  requestUrl?: URL,
  includeDiagnostics = false
): Promise<Response> {
  const phoneNumberId = readConfigValue(env, "PHONE_NUMBER_ID");
  const wabaId = readConfigValue(env, "WABA_ID");
  const waToken = readConfigValue(env, "WHATSAPP_TOKEN");
  const wacrmApiUrl = (
    readConfigValue(env, "WACRM_API_URL") ||
    readConfigValue(env, "WACRM_BASE_URL") ||
    WP_CRM_BASE_URL
  ).replace(/\/+$/, "");
  const wacrmApiKey = readConfigValue(env, "WACRM_API_KEY");
  const configuredConfirmTemplate = readConfigValue(env, "WHATSAPP_CONFIRM_TEMPLATE") || null;

  let metaPhoneInfo: Record<string, unknown> | null = null;
  let metaPhoneError: string | null = null;
  let wabaTemplatesRes: { ok: boolean; templates: Array<{ name: string; status: string; language?: string; category?: string }>; error?: string } = {
    ok: false,
    templates: [],
  };
  let approvedTemplates: Array<{ name: string; status: string; language?: string; category?: string }> = [];
  let customApprovedTemplates: Array<{ name: string; status: string; language?: string; category?: string }> = [];
  let wacrmHookConnected = false;
  let wacrmDetails: Record<string, unknown> | null = null;
  let wacrmError: string | null = null;
  let recentDeliveryLogs: Array<Record<string, unknown>> = [];

  if (includeDiagnostics) {
    // 1 & 2. Meta Phone + WABA Templates (read-only GETs, operator-only)
    if (phoneNumberId && waToken) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 5000);
        const r = await fetch(
          `https://graph.facebook.com/${META_GRAPH_API_VERSION}/${phoneNumberId}?fields=verified_name,display_phone_number,quality_rating,account_mode,status`,
          {
            headers: { Authorization: `Bearer ${waToken}` },
            signal: controller.signal,
          }
        ).finally(() => clearTimeout(timer));
        const body = await r.json().catch(() => ({})) as Record<string, unknown>;
        if (r.ok) {
          metaPhoneInfo = body;
        } else {
          metaPhoneError = JSON.stringify(body).slice(0, 300);
        }
      } catch (err) {
        metaPhoneError = err instanceof Error ? err.message : "Meta phone lookup failed";
      }
    } else {
      metaPhoneError = "PHONE_NUMBER_ID or WHATSAPP_TOKEN missing";
    }

    wabaTemplatesRes =
      wabaId && waToken
        ? await fetchWabaTemplates(wabaId, waToken, true)
        : { ok: false, templates: [], error: "WABA_ID or WHATSAPP_TOKEN missing" };

    approvedTemplates = wabaTemplatesRes.templates.filter((t) => t.status === "APPROVED");
    customApprovedTemplates = approvedTemplates.filter((t) => t.name !== DEFAULT_WHATSAPP_TEMPLATE);

    // 3. wp.alii.uk Hook Auth Check (GET /api/v1/me, operator-only)
    if (wacrmApiKey) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 5000);
        const r = await wacrmFetch(env, wacrmApiUrl, "/api/v1/me", {
          headers: {
            Authorization: `Bearer ${wacrmApiKey}`,
            Accept: "application/json",
          },
          signal: controller.signal,
        }).finally(() => clearTimeout(timer));
        const rawText = await r.text().catch(() => "");
        const body = (() => {
          try {
            return JSON.parse(rawText) as Record<string, unknown>;
          } catch {
            return null;
          }
        })();
        if (r.ok && body) {
          wacrmHookConnected = true;
          wacrmDetails = body;
        } else {
          wacrmError = `HTTP ${r.status}: ${rawText.slice(0, 250)}`;
        }
      } catch (err) {
        wacrmError = err instanceof Error ? err.message : "wp.alii.uk /api/v1/me failed";
      }
    } else {
      wacrmError = "WACRM_API_KEY missing";
    }

    // 4. Latest 3 D1 delivery logs for seat-alerts (operator-only)
    if (env?.DB) {
      try {
        const stmt = env.DB.prepare(
          `SELECT phone, sender, msg_type, wa_message_id, body, timestamp
           FROM messages
           WHERE sender = 'ai'
             AND (
               body LIKE '%Template%'
               OR body LIKE '%Seat Alert%'
               OR body LIKE '%CRM %'
               OR msg_type = 'error'
             )
           ORDER BY timestamp DESC
           LIMIT 3`
        );
        if (typeof stmt.all === "function") {
          const rows = (await stmt.all<Record<string, unknown>>()).results || [];
          recentDeliveryLogs = rows.map((row) => ({
            ...row,
            timestampIso:
              typeof row["timestamp"] === "number"
                ? new Date(row["timestamp"] as number).toISOString()
                : null,
          }));
        }
      } catch {
        // ignore if messages table not yet created
      }
    }
  }

  // 5. Read-only CEnT-S @CASA seat availability snapshot
  // Filters out any cached row whose test_date < today in Asia/Dhaka and refreshes automatically
  // when cached data is older than 15 minutes (or when ?live=1 is requested).
  let centsSnapshot: {
    openCount: number | null;
    totalSessions: number | null;
    openSessions: Array<{ id?: string; university: string; test_date: string; seats: number | null }>;
    lastChecked?: string | null;
    source: string;
  } = {
    openCount: null,
    totalSessions: null,
    openSessions: [],
    lastChecked: null,
    source: "none",
  };

  let cachedRows: Array<{
    id: string;
    university: string;
    test_date: string;
    seats: number | null;
    status: string;
    last_seen?: number | null;
  }> = [];
  let maxLastSeenMs = 0;

  if (env?.DB) {
    try {
      const stmt = env.DB.prepare(
        "SELECT id, university, test_date, seats, status, last_seen FROM cents_sessions_cache"
      );
      if (typeof stmt.all === "function") {
        cachedRows =
          (await stmt.all<{
            id: string;
            university: string;
            test_date: string;
            seats: number | null;
            status: string;
            last_seen?: number | null;
          }>()).results || [];
        for (const r of cachedRows) {
          if (typeof r.last_seen === "number" && r.last_seen > maxLastSeenMs) {
            maxLastSeenMs = r.last_seen;
          }
        }
      }
    } catch {
      // ignore if cents_sessions_cache not yet created
    }
  }

  const nowMs = Date.now();
  const forceLive = requestUrl?.searchParams.get("live") === "1";
  const cacheIsStale =
    cachedRows.length > 0 &&
    (maxLastSeenMs === 0 || nowMs - maxLastSeenMs > CENTS_CACHE_MAX_AGE_MS);

  let liveFetchError: string | null = null;
  if (forceLive || cacheIsStale) {
    let sessions: SessionItem[] = [];
    let resolvedSource = "cisia-live";
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 6000);
      const r = await fetch(OFFICIAL_CISIA_CALENDAR_URL, {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
          Accept: "text/html,application/xhtml+xml",
        },
        signal: controller.signal,
      }).finally(() => clearTimeout(timer));
      if (r.ok) {
        const html = await r.text();
        sessions = parseCisiaAtHomeSessions(html);
        if (sessions.length === 0) {
          liveFetchError = "CISIA returned 0 @CASA rows";
        }
      } else {
        liveFetchError = `CISIA HTTP ${r.status}`;
      }
    } catch (err) {
      liveFetchError = err instanceof Error ? err.message : "CISIA fetch failed";
    }

    // Mirror fallback if CISIA failed or returned 0 @CASA rows
    if (sessions.length === 0) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 6000);
        const mr = await fetch(SHAHRIAR_CENTS_API_URL, {
          headers: { "User-Agent": "Mozilla/5.0 EuroBangla/2.0", Accept: "application/json" },
          signal: controller.signal,
        }).finally(() => clearTimeout(timer));
        if (mr.ok) {
          const data = (await mr.json().catch(() => ({}))) as { tables?: string };
          const mirrorSessions = parseShahriarBoardTables(typeof data?.tables === "string" ? data.tables : "");
          if (mirrorSessions.length > 0) {
            sessions = mirrorSessions;
            resolvedSource = "shariar-live";
          }
        }
      } catch {
        // fall through to filtered D1 cache below
      }
    }

    if (sessions.length > 0) {
      const refNow = new Date();
      const validSessions = sessions.filter((s) => isDateStrictlyAfterRomeToday(s.testDate, refNow));
      const open = validSessions.filter((s) => isTrulyBookableCasaSession(s, refNow));
      const checkedAtMs = Date.now();

      if (env?.DB) {
        for (const s of sessions) {
          const effectiveStatus = isTrulyBookableCasaSession(s, refNow)
            ? "available"
            : s.status === "available"
              ? "closed"
              : s.status;
          await env.DB
            .prepare(
              `INSERT INTO cents_sessions_cache (id, university, test_date, seats, status, last_seen)
               VALUES (?1, ?2, ?3, ?4, ?5, ?6)
               ON CONFLICT(id) DO UPDATE SET
                 university = ?2,
                 test_date = ?3,
                 seats = ?4,
                 status = ?5,
                 last_seen = ?6`
            )
            .bind(s.id, s.university, s.testDate, s.seats, effectiveStatus, checkedAtMs)
            .run()
            .catch(() => {});
        }
      }

      centsSnapshot = {
        openCount: open.length,
        totalSessions: validSessions.length,
        openSessions: open.slice(0, 6).map((s) => ({
          id: s.id,
          university: s.university,
          test_date: s.testDate,
          seats: s.seats ?? null,
        })),
        lastChecked: new Date(checkedAtMs).toISOString(),
        source: resolvedSource,
      };
    }
  }

  if (centsSnapshot.openCount === null && cachedRows.length > 0) {
    const refNow = new Date();
    const validCached = cachedRows.filter((s) => isDateStrictlyAfterRomeToday(s.test_date, refNow));
    const open = validCached.filter(
      (s) => s.status === "available" && typeof s.seats === "number" && s.seats > 0
    );
    centsSnapshot = {
      openCount: open.length,
      totalSessions: validCached.length,
      openSessions: open.slice(0, 6).map((s) => ({
        id: s.id,
        university: s.university,
        test_date: s.test_date,
        seats: s.seats ?? null,
      })),
      lastChecked: maxLastSeenMs > 0 ? new Date(maxLastSeenMs).toISOString() : null,
      source: "d1-cache",
    };
  }

  if (!includeDiagnostics) {
    return new Response(
      JSON.stringify({
        ok: true,
        authorized: false,
        checkedAt: new Date().toISOString(),
        cents: {
          ...centsSnapshot,
          ...(liveFetchError ? { liveFetchError } : {}),
        },
      }),
      {
        status: 200,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
          "Cache-Control": "no-store",
        },
      }
    );
  }

  const metaConnected = Boolean(metaPhoneInfo && wabaTemplatesRes.ok);

  return new Response(
    JSON.stringify({
      ok: metaConnected && wacrmHookConnected,
      authorized: true,
      checkedAt: new Date().toISOString(),
      metaConnected,
      wacrmHookConnected,
      cents: {
        ...centsSnapshot,
        ...(liveFetchError ? { liveFetchError } : {}),
      },
      env: {
        hasDb: Boolean(env?.DB),
        hasPhoneNumberId: Boolean(phoneNumberId),
        phoneNumberId: phoneNumberId || null,
        hasWabaId: Boolean(wabaId),
        wabaId: wabaId || null,
        hasWhatsappToken: Boolean(waToken),
        wacrmApiUrl,
        hasWacrmApiKey: Boolean(wacrmApiKey),
        configuredConfirmTemplate,
      },
      meta: {
        phone: metaPhoneInfo,
        phoneError: metaPhoneError,
        approvedTemplates,
        allTemplates: wabaTemplatesRes.templates,
        templatesError: wabaTemplatesRes.error || null,
        customUtilityTemplateReady: customApprovedTemplates.length > 0,
        templateNote:
          customApprovedTemplates.length === 0 && metaPhoneInfo?.["account_mode"] === "LIVE"
            ? "Only 'hello_world' is approved in WABA; Meta rejects 'hello_world' (#131058) from LIVE numbers outside a 24h window. Add/approve a custom UTILITY template in Meta Business Manager for cold first-time outreach."
            : null,
      },
      wacrm: {
        url: wacrmApiUrl,
        connected: wacrmHookConnected,
        account: wacrmDetails,
        error: wacrmError,
      },
      recentDeliveryLogs,
    }),
    {
      status: 200,
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
      },
    }
  );
}

/**
 * Scheduled CEnT-S @CASA seat-checker and template alert broadcaster.
 */
export async function syncCisiaSeatsAndNotify(env?: SeatAlertsEnv): Promise<{
  ok: boolean;
  totalSessions: number;
  newlyAvailableCount: number;
  subscribersAlerted: number;
  errors: number;
}> {
  if (!env?.DB) {
    return { ok: false, totalSessions: 0, newlyAvailableCount: 0, subscribersAlerted: 0, errors: 0 };
  }

  try {
    let sessions: SessionItem[] = [];
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(OFFICIAL_CISIA_CALENDAR_URL, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml",
      },
      signal: controller.signal,
    }).finally(() => clearTimeout(timer));

    if (res.ok) {
      const html = await res.text();
      sessions = parseCisiaAtHomeSessions(html);
    } else {
      console.warn(`[seat-alerts] Scheduled CISIA fetch returned ${res.status}, trying mirror`);
    }
    if (sessions.length === 0) return { ok: false, totalSessions: 0, newlyAvailableCount: 0, subscribersAlerted: 0, errors: 1 };
    await ensureSeatAlertColumns(env.DB);
    await ensureSeatAlertAttempts(env.DB);

    await env.DB
      .prepare(
        `CREATE TABLE IF NOT EXISTS cents_sessions_cache (
          id TEXT PRIMARY KEY,
          university TEXT NOT NULL,
          test_date TEXT NOT NULL,
          seats INTEGER,
          status TEXT NOT NULL,
          last_seen INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
        )`
      )
      .run();

    const cachedStmt = env.DB.prepare("SELECT id, status FROM cents_sessions_cache");
    const cachedRows = typeof cachedStmt.all === "function"
      ? (await cachedStmt.all<{ id: string; status: string }>()).results || []
      : [];
    const cachedMap = new Map(cachedRows.map((r) => [r.id, r.status]));

    const newlyAvailable = [];
    const closedSinceLastSync = new Set<string>();
    const nowDate = new Date();
    const allOpen = sessions.filter((s) => isTrulyBookableCasaSession(s, nowDate));
    const now = nowDate.getTime();
    for (const s of sessions) {
      const bookable = isTrulyBookableCasaSession(s, nowDate);
      const effectiveStatus = bookable ? "available" : s.status === "available" ? "closed" : s.status;
      const prevStatus = cachedMap.get(s.id);
      if (bookable && prevStatus !== "available") {
        newlyAvailable.push(s);
      } else if (prevStatus === "available" && !bookable) {
        closedSinceLastSync.add(s.id);
      }
      await env.DB
        .prepare(
          `INSERT INTO cents_sessions_cache (id, university, test_date, seats, status, last_seen)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6)
           ON CONFLICT(id) DO UPDATE SET
             university = ?2,
             test_date = ?3,
             seats = ?4,
             status = ?5,
             last_seen = ?6`
        )
        .bind(s.id, s.university, s.testDate, s.seats, effectiveStatus, now)
        .run();
    }

    for (const sessionId of closedSinceLastSync) {
      await env.DB.prepare("DELETE FROM seat_alert_attempts WHERE session_id = ?1").bind(sessionId).run();
    }
    const subStmt = env.DB.prepare(
      "SELECT phone, full_name, email, notified_sessions, preferred_lang FROM seat_alert_subscribers WHERE active = 1"
    );
    const subscribers = typeof subStmt.all === "function"
      ? (await subStmt.all<{
          phone: string;
          full_name: string | null;
          email: string | null;
          notified_sessions?: string | null;
          preferred_lang?: string | null;
        }>()).results || []
      : [];

    // Reopen reset: strip any session IDs that closed since last sync so they alert again if they reopen later
    if (closedSinceLastSync.size > 0 && subscribers.length > 0) {
      for (const sub of subscribers) {
        const prevNotified = parseNotifiedSessions(sub.notified_sessions);
        const remaining = prevNotified.filter((id) => !closedSinceLastSync.has(id));
        if (remaining.length !== prevNotified.length) {
          sub.notified_sessions = JSON.stringify(remaining);
          await env.DB
            .prepare("UPDATE seat_alert_subscribers SET notified_sessions = ?1 WHERE phone = ?2")
            .bind(JSON.stringify(remaining), sub.phone)
            .run()
            .catch(() => {});
        }
      }
    }

    if (allOpen.length === 0) {
      return { ok: true, totalSessions: sessions.length, newlyAvailableCount: 0, subscribersAlerted: 0, errors: 0 };
    }

    const waToken = readConfigValue(env, "WHATSAPP_TOKEN");
    const waPhoneId = readConfigValue(env, "PHONE_NUMBER_ID");
    const templateCfg = await resolveConfirmationTemplateConfig(env, "alert");

    let subscribersAlerted = 0;
    let errors = 0;

    for (const sub of subscribers) {
      const norm = normalizeSeatAlertPhone(sub.phone);
      if (!norm.ok) continue;

      const notifiedList = parseNotifiedSessions(sub.notified_sessions);
      const notifiedSet = new Set(notifiedList);
      const unnotifiedForSub: SessionItem[] = [];
      for (const session of allOpen) {
        if (!notifiedSet.has(session.id) && await claimSeatAlertAttempt(env.DB, norm.phone, session.id, now)) unnotifiedForSub.push(session);
      }
      if (unnotifiedForSub.length === 0) {
        continue;
      }

      const prefLang: "bn" | "en" = "en";
      const summaryText = unnotifiedForSub
        .slice(0, 3)
        .map((s) => `${s.university} (${s.testDate}${s.seats != null ? `, ${s.seats} seats` : ""})`)
        .join("; ");

      const alertTextBody = buildSeatAlertSessionText(unnotifiedForSub, prefLang);
      const alertParam = buildSeatAlertTemplateParam(unnotifiedForSub);
      const is24hActive = await hasRecent24hInboundInD1(env.DB, norm.digits, norm.phone);

      let dispatched = false;
      let metaFailReason: string | null = null;
      if (waToken && waPhoneId) {
        const sendRes = await sendMetaConfirmationWithFallback(
          waPhoneId,
          waToken,
          norm.digits,
          templateCfg.templateName,
          templateCfg.templateLang,
          alertTextBody,
          {
            bodyParamText: alertParam,
            preferSessionTextFirst: is24hActive,
            fallbackUtilityTemplate: templateCfg.fallbackUtilityTemplate,
          }
        );
        if (sendRes.sent) {
          dispatched = true;
          subscribersAlerted++;
          await logSeatAlertMessage(
            env.DB,
            norm.digits,
            "ai",
            `[Seat Alert ${sendRes.sendKind}: ${sendRes.templateUsed}] Open @CASA sessions: ${summaryText}`,
            "text",
            sendRes.messageId || null
          );
        } else {
          metaFailReason = sendRes.error || "Unknown Meta error";
          await logSeatAlertMessage(
            env.DB,
            norm.digits,
            "ai",
            `[Meta Seat Alert Error (${sendRes.templateUsed})]: ${metaFailReason}`,
            "error",
            null
          );
        }
      }

      if (!dispatched) {
        const crmRes = await syncToWpAliiCrm(
          env,
          norm.phone,
          sub.full_name || "Student",
          sub.email,
          true,
          templateCfg.templateName,
          templateCfg.templateLang,
          alertTextBody
        );
        if (crmRes.whatsappSent) {
          dispatched = true;
          subscribersAlerted++;
          await logSeatAlertMessage(
            env.DB,
            norm.digits,
            "ai",
            `[CRM Seat Alert: ${templateCfg.templateName}] Open @CASA sessions: ${summaryText}`,
            "text",
            crmRes.messageId || null
          );
        } else {
          errors++;
          await logSeatAlertMessage(
            env.DB,
            norm.digits,
            "ai",
            `[Seat Alert Dispatch Failed]: ${metaFailReason || crmRes.reason || "No WhatsApp credentials configured"}`,
            "error",
            null
          );
        }
      }

      await settleSeatAlertAttempts(env.DB, norm.phone, unnotifiedForSub.map((session) => session.id), dispatched ? "accepted" : "failed", now);
      if (dispatched) {
        const updatedNotified = mergeNotifiedSessions(
          notifiedList,
          unnotifiedForSub.map((s) => s.id)
        );
        await env.DB
          .prepare("UPDATE seat_alert_subscribers SET notified_sessions = ?1 WHERE phone = ?2")
          .bind(JSON.stringify(updatedNotified), sub.phone)
          .run()
          .catch(() => {});
      }
    }

    return {
      ok: true,
      totalSessions: sessions.length,
      newlyAvailableCount: newlyAvailable.length,
      subscribersAlerted,
      errors,
    };
  } catch (err) {
    console.error("[seat-alerts] Scheduled CISIA seat-checker error:", err);
    return { ok: false, totalSessions: 0, newlyAvailableCount: 0, subscribersAlerted: 0, errors: 1 };
  }
}

export async function handleSeatAlertsApiRequest(
  request: Request,
  env?: SeatAlertsEnv,
  _ctx?: unknown
): Promise<Response> {
  const origin = request.headers.get("origin") || "";
  const referer = request.headers.get("referer") || "";
  const url = new URL(request.url);

  const corsHeaders: Record<string, string> = {
    "Access-Control-Allow-Origin": origin || "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };

  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  // Read-only diagnostic endpoint: GET /api/seat-alerts/hook-check
  if (url.pathname === "/api/seat-alerts/hook-check" || url.pathname === "/api/seat-alerts/hook-check/") {
    if (request.method !== "GET") {
      return new Response(
        JSON.stringify({ ok: false, error: "Method Not Allowed" }),
        {
          status: 405,
          headers: { ...corsHeaders, "Content-Type": "application/json", Allow: "GET, OPTIONS" },
        }
      );
    }
    const includeDiagnostics = await isSeatAlertsOperatorAuthorized(request, env);
    return handleHookCheck(env, corsHeaders, url, includeDiagnostics);
  }

  // Protected manual cron trigger: GET or POST /api/seat-alerts/cron
  if (url.pathname === "/api/seat-alerts/cron" || url.pathname === "/api/seat-alerts/cron/") {
    if (request.method !== "GET" && request.method !== "POST") {
      return new Response(
        JSON.stringify({ ok: false, error: "Method Not Allowed" }),
        {
          status: 405,
          headers: { ...corsHeaders, "Content-Type": "application/json", Allow: "GET, POST, OPTIONS" },
        }
      );
    }
    const isAuthorized = await isSeatAlertsOperatorAuthorized(request, env);

    if (!isAuthorized) {
      return new Response(
        JSON.stringify({ ok: false, error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const summary = await syncCisiaSeatsAndNotify(env);
    return new Response(JSON.stringify(summary), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  // Same-Origin & Referer Protection for POST /api/seat-alerts/register
  const matchesHost = (rawUrl: string) => {
    try {
      return Boolean(rawUrl) && new URL(rawUrl).host === url.host;
    } catch {
      return false;
    }
  };
  const isAllowedOrigin =
    (!origin && !referer) ||
    matchesHost(origin) ||
    matchesHost(referer) ||
    origin.startsWith("https://it.alii.uk") ||
    origin.startsWith("http://localhost") ||
    origin.startsWith("http://127.0.0.1") ||
    referer.startsWith("https://it.alii.uk") ||
    referer.startsWith("http://localhost") ||
    referer.startsWith("http://127.0.0.1");

  if (!isAllowedOrigin) {
    return new Response(
      JSON.stringify({ ok: false, error: "Forbidden: Request origin not allowed." }),
      { status: 403, headers: { "Content-Type": "application/json" } }
    );
  }

  if (request.method !== "POST") {
    return new Response(
      JSON.stringify({ ok: false, error: "Method Not Allowed" }),
      {
        status: 405,
        headers: { ...corsHeaders, "Content-Type": "application/json", Allow: "POST, OPTIONS" },
      }
    );
  }

  const contentLength = parseInt(request.headers.get("content-length") || "0", 10);
  if (contentLength > 2048) {
    return new Response(
      JSON.stringify({ ok: false, error: "Payload Too Large: Maximum allowed body size is 2KB." }),
      { status: 413, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  const clientIp =
    request.headers.get("cf-connecting-ip") ||
    request.headers.get("x-real-ip") ||
    "anonymous-client";

  const rateLimit = checkProxyIpRateLimit(clientIp);
  if (!rateLimit.allowed) {
    return new Response(
      JSON.stringify({
        ok: false,
        error: `Too many registration attempts from this IP. Please try again in ${rateLimit.resetMinutes} minutes.`,
      }),
      {
        status: 429,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
          "Retry-After": String(rateLimit.resetMinutes * 60),
        },
      }
    );
  }

  try {
    const rawBody = await request.text();
    if (rawBody.length > 2048) {
      return new Response(
        JSON.stringify({ ok: false, error: "Payload Too Large: Maximum allowed body size is 2KB." }),
        { status: 413, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    let parsedBody: Record<string, unknown> = {};
    if (rawBody && rawBody.trim()) {
      try {
        parsedBody = JSON.parse(rawBody) as Record<string, unknown>;
      } catch {
        return new Response(
          JSON.stringify({ ok: false, error: "Invalid JSON payload." }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    const rawAction = String(parsedBody["action"] || "").trim().toLowerCase();
    const rawPhone = String(parsedBody["phone"] || parsedBody["whatsapp"] || "");
    const normalizedResult = normalizeSeatAlertPhone(rawPhone);

    if (!normalizedResult.ok) {
      return new Response(
        JSON.stringify({ ok: false, code: "INVALID_PHONE", error: normalizedResult.error }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const normalizedPhone = normalizedResult.phone;
    const digitsOnly = normalizedResult.digits;

    if (rawAction === "unsubscribe" || rawAction === "stop") {
      if (env?.DB) {
        await unsubscribeInD1(env.DB, normalizedPhone, digitsOnly);
      } else {
        const existing = MEM_SUBSCRIBERS.get(normalizedPhone);
        if (existing) {
          MEM_SUBSCRIBERS.set(normalizedPhone, {
            ...existing,
            is_active: false,
            notified_sessions: [],
            updated_at: Date.now(),
          });
        }
      }
      return new Response(
        JSON.stringify({
          ok: true,
          phone: normalizedPhone,
          is_active: false,
          message: "Unsubscribed from seat alerts.",
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (parsedBody["consent"] !== true) {
      return new Response(
        JSON.stringify({ ok: false, code: "CONSENT_REQUIRED", error: "Please accept WhatsApp seat alert notifications before subscribing." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const rawEmail = String(parsedBody["email"] ?? "").trim();
    let cleanEmail: string | null = null;
    if (rawEmail) {
      const candidate = rawEmail.slice(0, 100);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(candidate)) {
        return new Response(
          JSON.stringify({
            ok: false,
            code: "INVALID_EMAIL",
            error: "Please enter a valid email address.",
          }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      cleanEmail = candidate;
    }

    const rawName = String(
      parsedBody["name"] || parsedBody["fullName"] || parsedBody["full_name"] || ""
    );
    const cleanName = rawName.replace(/<[^>]*>/g, "").trim().slice(0, 80);
    const studentName = cleanName || "Student";

    const rawLang = String(parsedBody["preferred_lang"] || parsedBody["preferredLang"] || parsedBody["lang"] || "")
      .trim()
      .toLowerCase();
    const preferredLang: "bn" | "en" = "en";

    // Persist subscriber durably using upsert on normalized E.164 phone (D1 primary, Supabase fallback).
    // Never treat volatile MEM_SUBSCRIBERS as durable registration storage.
    let persistenceStore: "d1" | "supabase" | null = null;
    if (env?.DB) {
      try {
        await upsertSubscriberInD1(env.DB, normalizedPhone, digitsOnly, studentName, cleanEmail, preferredLang);
        persistenceStore = "d1";
      } catch (d1Err) {
        console.error("[seat-alerts] D1 subscriber upsert failed:", d1Err);
      }
    }

    if (!persistenceStore) {
      const supabaseUrl = readConfigValue(env, "SEAT_ALERTS_SUPABASE_URL");
      const supabaseServiceKey = readConfigValue(env, "SEAT_ALERTS_SUPABASE_SERVICE_KEY");
      if (supabaseUrl && supabaseServiceKey) {
        try {
          await upsertSubscriberInSupabase(
            supabaseUrl,
            supabaseServiceKey,
            normalizedPhone,
            studentName,
            cleanEmail
          );
          persistenceStore = "supabase";
        } catch (supaErr) {
          console.error("[seat-alerts] Supabase subscriber upsert failed:", supaErr);
        }
      }
    }

    if (!persistenceStore) {
      return new Response(
        JSON.stringify({
          ok: false,
          code: "PERSISTENCE_UNAVAILABLE",
          error: "Alert registration could not be saved right now because the database is temporarily unavailable. Please try again later.",
        }),
        { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Dispatch automatic Meta Cloud API confirmation (`to: "8801XXXXXXXXX"`)
    const confirmTemplateCfg = await resolveConfirmationTemplateConfig(env, "confirm");
    const { templateName, templateLang } = confirmTemplateCfg;
    const confirmationText = buildConfirmationText(studentName, normalizedPhone);
    const confirmParam = buildConfirmTemplateParam(studentName, normalizedPhone);

    let whatsappSent = false;
    let deliveryProvider: "meta" | "wacrm" | undefined;
    let metaMessageId: string | undefined;
    let deliveryError: string | undefined;
    let immediateSeatAlertSent = false;

    const waToken = readConfigValue(env, "WHATSAPP_TOKEN");
    const waPhoneId = readConfigValue(env, "PHONE_NUMBER_ID");

    if (waToken && waPhoneId) {
      const is24hActive = await hasRecent24hInboundInD1(env?.DB, digitsOnly, normalizedPhone);
      const metaRes = await sendMetaConfirmationWithFallback(
        waPhoneId,
        waToken,
        digitsOnly,
        templateName,
        templateLang,
        confirmationText,
        {
          bodyParamText: confirmParam,
          preferSessionTextFirst: is24hActive,
          fallbackUtilityTemplate: confirmTemplateCfg.fallbackUtilityTemplate,
        }
      );
      if (metaRes.sent) {
        whatsappSent = true;
        deliveryProvider = "meta";
        metaMessageId = metaRes.messageId;
        await logSeatAlertMessage(
          env?.DB,
          digitsOnly,
          "ai",
          `[${metaRes.sendKind === "text" ? "Session Text" : "Template"}: ${metaRes.templateUsed}] CEnT-S Seat Alerts confirmation delivered.`,
          "text",
          metaRes.messageId || null
        );
      } else {
        deliveryError = metaRes.error;
        await logSeatAlertMessage(
          env?.DB,
          digitsOnly,
          "ai",
          `[Meta Error (${metaRes.templateUsed})]: ${metaRes.responseBody || metaRes.error || "Unknown Meta error"}`,
          "error",
          null
        );
      }
    } else {
      deliveryError = "WHATSAPP_TOKEN or PHONE_NUMBER_ID missing";
      console.warn(`[seat-alerts] Direct Meta Cloud API skipped for ${digitsOnly}: ${deliveryError}`);
    }

    // Sync contact + "cents-seat-alert" tag to wp.alii.uk CRM (and fallback send if Meta didn't deliver)
    const crmResult = await syncToWpAliiCrm(
      env,
      normalizedPhone,
      studentName,
      cleanEmail,
      !whatsappSent,
      templateName,
      templateLang,
      confirmationText
    );
    if (!whatsappSent && crmResult.whatsappSent) {
      whatsappSent = true;
      deliveryProvider = "wacrm";
      metaMessageId = crmResult.messageId || metaMessageId;
      deliveryError = undefined;
      await logSeatAlertMessage(
        env?.DB,
        digitsOnly,
        "ai",
        `[CRM Delivery: ${templateName}] CEnT-S Seat Alerts confirmation delivered via wp.alii.uk.`,
        "text",
        crmResult.messageId || null
      );
    } else if (!whatsappSent && !deliveryError && crmResult.reason) {
      deliveryError = crmResult.reason;
      await logSeatAlertMessage(
        env?.DB,
        digitsOnly,
        "ai",
        `[CRM Error]: ${crmResult.reason}`,
        "error",
        null
      );
    }

    // Immediate open-seat alert on subscribe ONLY from a verified live CISIA/mirror check
    // (never fire from stale D1 cache or static fallback rows).
    if (env?.DB && whatsappSent && waToken && waPhoneId) {
      try {
        const liveCheck = await fetchVerifiedLiveCentsSessions(new Date());
    const realOpenSessions = liveCheck.source === "cisia-live" ? liveCheck.openSessions : [];

        if (realOpenSessions.length > 0) {
          const subRowStmt = env.DB
            .prepare("SELECT notified_sessions FROM seat_alert_subscribers WHERE phone = ?1")
            .bind(normalizedPhone);
          const subRow =
            typeof subRowStmt.first === "function"
              ? await subRowStmt.first<{ notified_sessions?: string | null }>()
              : null;
          const alreadyNotified = new Set(parseNotifiedSessions(subRow?.notified_sessions));
          await ensureSeatAlertAttempts(env.DB);
          const unnotifiedOpen = [];
          for (const session of realOpenSessions) {
            if (!alreadyNotified.has(session.id) && await claimSeatAlertAttempt(env.DB, normalizedPhone, session.id, Date.now())) {
              unnotifiedOpen.push({ id: session.id, university: session.university, testDate: session.testDate, seats: session.seats });
            }
          }

          if (unnotifiedOpen.length > 0) {
            const alertCfg = await resolveConfirmationTemplateConfig(env, "alert");
            const is24h = await hasRecent24hInboundInD1(env.DB, digitsOnly, normalizedPhone);
            const immRes = await sendMetaConfirmationWithFallback(
              waPhoneId,
              waToken,
              digitsOnly,
              alertCfg.templateName,
              alertCfg.templateLang,
              buildSeatAlertSessionText(unnotifiedOpen, "en"),
              {
                bodyParamText: buildSeatAlertTemplateParam(unnotifiedOpen),
                preferSessionTextFirst: is24h,
                fallbackUtilityTemplate: alertCfg.fallbackUtilityTemplate,
              }
            );
            await settleSeatAlertAttempts(env.DB, normalizedPhone, unnotifiedOpen.map((session) => session.id), immRes.sent ? "accepted" : "failed", Date.now());
            if (immRes.sent) {
              immediateSeatAlertSent = true;
              const updatedIds = mergeNotifiedSessions(
                subRow?.notified_sessions,
                unnotifiedOpen.map((s) => s.id)
              );
              await env.DB
                .prepare("UPDATE seat_alert_subscribers SET notified_sessions = ?1 WHERE phone = ?2")
                .bind(JSON.stringify(updatedIds), normalizedPhone)
                .run()
                .catch(() => {});
            }
          }
        }
      } catch {
        // non-fatal
      }
    }

    const responseMessage = whatsappSent
      ? "Alerts activated! WhatsApp accepted the confirmation message. Delivery may still be pending."
      : "Number saved for seat alerts, but WhatsApp did not accept the confirmation message right now";

    return new Response(
      JSON.stringify({
        ok: true,
        persistence: persistenceStore,
        phone: normalizedPhone,
        whatsapp_digits: digitsOnly,
        student_name: studentName,
        email: cleanEmail,
        is_active: true,
        preferred_lang: preferredLang,
        whatsappSent,
        whatsapp_sent: whatsappSent,
        wa_sent: whatsappSent,
        immediateSeatAlertSent,
        crm_synced: crmResult.synced,
        ...(metaMessageId ? { wamid: metaMessageId } : {}),
        ...(deliveryProvider ? { deliveryProvider } : {}),
        ...(deliveryError && !whatsappSent ? { deliveryError } : {}),
        message: responseMessage,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("[seat-alerts] Registration server error:", err);
    return new Response(
      JSON.stringify({
        ok: false,
        code: "SERVER_ERROR",
        error: "Server error while saving your alert subscription. Please try again shortly.",
      }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
}
