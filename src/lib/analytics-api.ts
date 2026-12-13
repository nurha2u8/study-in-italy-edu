import analyticsSchemaSql from "../../d1/migrations/0001_site_analytics.sql?raw";
import { getServerEnv } from "./server-env";
import { authorizeStaffRequest } from "./staff-auth";
import {
  ANALYTICS_TIMEZONE,
  dhakaDate,
  shiftDate,
  type VisitorDay,
  type VisitorSummary,
  type VisitorTopPage,
  type VisitorTotals,
} from "./analytics-store";

export interface AnalyticsStatement {
  bind(...values: unknown[]): AnalyticsStatement;
  run(): Promise<{ meta?: { changes?: number } }>;
  all<T>(): Promise<{ results?: T[] }>;
  first<T>(): Promise<T | null>;
}

export interface AnalyticsDatabase {
  prepare(query: string): AnalyticsStatement;
  batch(statements: AnalyticsStatement[]): Promise<unknown>;
}

const BOT_USER_AGENT_PATTERN = /bot|spider|crawler|headless|curl|wget|uptime|facebookexternalhit/i;
const MAX_PATH_LENGTH = 200;
const TOP_PAGE_LIMIT = 10;
const HISTORY_DAYS = 30;
const FALLBACK_SALT = "eb-site-analytics-unconfigured-salt";

const SCHEMA_STATEMENTS = analyticsSchemaSql
  .split("\n")
  .filter((line) => !line.trim().startsWith("--"))
  .join("\n")
  .split(";")
  .map((statement) => statement.trim())
  .filter(Boolean);

let schemaReady = false;
let prunedForDate: string | null = null;

export function resetAnalyticsStateForTest(): void {
  schemaReady = false;
  prunedForDate = null;
}

export function isIgnoredUserAgent(userAgent: string): boolean {
  return userAgent.trim() === "" || BOT_USER_AGENT_PATTERN.test(userAgent);
}

export function normalizeVisitPath(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const path = raw.split(/[?#]/, 1)[0] ?? "";
  if (path.length === 0 || path.length > MAX_PATH_LENGTH) return null;
  if (
    !path.startsWith("/") ||
    path.startsWith("//") ||
    /\s/.test(path) ||
    Array.from(path).some(
      (character) => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127,
    )
  )
    return null;
  if (path === "/api" || path.startsWith("/api/")) return null;
  return path.length > 1 ? path.replace(/\/+$/, "") : path;
}

export async function visitorHash(input: {
  salt: string;
  dateBdt: string;
  ip: string;
  userAgent: string;
}): Promise<string> {
  const bytes = new TextEncoder().encode(
    [input.salt, input.dateBdt, input.ip, input.userAgent].join("\n"),
  );
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function analyticsSalt(): string {
  return getServerEnv("ANALYTICS_SALT") || FALLBACK_SALT;
}

function clientIp(request: Request): string {
  const cf = request.headers.get("cf-connecting-ip")?.trim();
  if (cf) return cf;
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || "unknown";
}

export async function ensureAnalyticsSchema(db: AnalyticsDatabase): Promise<void> {
  if (schemaReady) return;
  await db.batch(SCHEMA_STATEMENTS.map((sql) => db.prepare(sql)));
  schemaReady = true;
}

async function pruneVisitorsBefore(db: AnalyticsDatabase, dateBdt: string): Promise<void> {
  if (prunedForDate === dateBdt) return;
  try {
    await db.prepare("DELETE FROM site_daily_visitors WHERE date_bdt < ?").bind(dateBdt).run();
    prunedForDate = dateBdt;
  } catch (error) {
    console.error(
      "[analytics] visitor prune failed",
      error instanceof Error ? error.message : "unknown error",
    );
  }
}

export async function recordVisit(
  db: AnalyticsDatabase,
  input: { path: string; userAgent: string; ip: string; now: number; salt?: string },
): Promise<boolean> {
  if (isIgnoredUserAgent(input.userAgent)) return false;

  const dateBdt = dhakaDate(input.now);
  const nowIso = new Date(input.now).toISOString();
  const digest = await visitorHash({
    salt: input.salt ?? analyticsSalt(),
    dateBdt,
    ip: input.ip,
    userAgent: input.userAgent,
  });

  await ensureAnalyticsSchema(db);
  await pruneVisitorsBefore(db, dateBdt);

  const inserted = await db
    .prepare(
      `INSERT OR IGNORE INTO site_daily_visitors (date_bdt, visitor_hash, first_path, last_path, hits, created_at)
       VALUES (?, ?, ?, ?, 1, ?)`,
    )
    .bind(dateBdt, digest, input.path, input.path, nowIso)
    .run();
  const isNewVisitor = (inserted.meta?.changes ?? 0) > 0;

  const statements: AnalyticsStatement[] = [
    db
      .prepare(
        `INSERT INTO site_daily_stats (date_bdt, unique_visitors, page_views, updated_at)
         VALUES (?, ?, 1, ?)
         ON CONFLICT(date_bdt) DO UPDATE SET
           unique_visitors = unique_visitors + excluded.unique_visitors,
           page_views = page_views + 1,
           updated_at = excluded.updated_at`,
      )
      .bind(dateBdt, isNewVisitor ? 1 : 0, nowIso),
    db
      .prepare(
        `INSERT INTO site_page_daily_stats (date_bdt, path, views) VALUES (?, ?, 1)
         ON CONFLICT(date_bdt, path) DO UPDATE SET views = views + 1`,
      )
      .bind(dateBdt, input.path),
  ];
  if (!isNewVisitor) {
    statements.push(
      db
        .prepare(
          `UPDATE site_daily_visitors SET hits = hits + 1, last_path = ? WHERE date_bdt = ? AND visitor_hash = ?`,
        )
        .bind(input.path, dateBdt, digest),
    );
  }
  await db.batch(statements);
  return true;
}

interface DailyStatRow {
  date_bdt: string;
  unique_visitors: number;
  page_views: number;
}

interface AllTimeRow {
  unique_visitors: number;
  page_views: number;
  tracking_since: string | null;
}

interface PageRow {
  path: string;
  views: number;
}

function sumTotals(days: VisitorDay[]): VisitorTotals {
  return days.reduce<VisitorTotals>(
    (acc, day) => ({
      uniqueVisitors: acc.uniqueVisitors + day.uniqueVisitors,
      pageViews: acc.pageViews + day.pageViews,
    }),
    { uniqueVisitors: 0, pageViews: 0 },
  );
}

export async function getAnalyticsSummary(
  db: AnalyticsDatabase,
  now: number,
): Promise<VisitorSummary> {
  await ensureAnalyticsSchema(db);
  const today = dhakaDate(now);
  const historyStart = shiftDate(today, -(HISTORY_DAYS - 1));

  const [historyResult, allTimeRow, todayPages, allTimePages] = await Promise.all([
    db
      .prepare(
        "SELECT date_bdt, unique_visitors, page_views FROM site_daily_stats WHERE date_bdt >= ? AND date_bdt <= ?",
      )
      .bind(historyStart, today)
      .all<DailyStatRow>(),
    db
      .prepare(
        `SELECT COALESCE(SUM(unique_visitors), 0) AS unique_visitors,
                COALESCE(SUM(page_views), 0) AS page_views,
                MIN(date_bdt) AS tracking_since
         FROM site_daily_stats`,
      )
      .first<AllTimeRow>(),
    db
      .prepare(
        "SELECT path, views FROM site_page_daily_stats WHERE date_bdt = ? ORDER BY views DESC, path ASC LIMIT ?",
      )
      .bind(today, TOP_PAGE_LIMIT)
      .all<PageRow>(),
    db
      .prepare(
        `SELECT path, SUM(views) AS views FROM site_page_daily_stats
         GROUP BY path ORDER BY views DESC, path ASC LIMIT ?`,
      )
      .bind(TOP_PAGE_LIMIT)
      .all<PageRow>(),
  ]);

  const storedByDate = new Map((historyResult.results ?? []).map((row) => [row.date_bdt, row]));
  const dailyHistory: VisitorDay[] = Array.from({ length: HISTORY_DAYS }, (_, offset) => {
    const date = shiftDate(today, -offset);
    const row = storedByDate.get(date);
    return {
      date,
      uniqueVisitors: Number(row?.unique_visitors ?? 0),
      pageViews: Number(row?.page_views ?? 0),
    };
  });

  const todayDay = dailyHistory[0] ?? { date: today, uniqueVisitors: 0, pageViews: 0 };
  const yesterdayDay = dailyHistory[1] ?? {
    date: shiftDate(today, -1),
    uniqueVisitors: 0,
    pageViews: 0,
  };
  const toTopPage = (row: PageRow): VisitorTopPage => ({
    path: row.path,
    views: Number(row.views),
  });

  return {
    timezone: ANALYTICS_TIMEZONE,
    generatedAt: new Date(now).toISOString(),
    today: todayDay,
    yesterday: yesterdayDay,
    last7Days: sumTotals(dailyHistory.slice(0, 7)),
    last30Days: sumTotals(dailyHistory),
    allTime: {
      uniqueVisitors: Number(allTimeRow?.unique_visitors ?? 0),
      pageViews: Number(allTimeRow?.page_views ?? 0),
      trackingSince: allTimeRow?.tracking_since ?? null,
    },
    dailyHistory,
    topPagesToday: (todayPages.results ?? []).map(toTopPage),
    topPagesAllTime: (allTimePages.results ?? []).map(toTopPage),
  };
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

function analyticsDb(env: unknown): AnalyticsDatabase | null {
  const db = env && typeof env === "object" ? (env as { DB?: unknown }).DB : undefined;
  return db && typeof (db as AnalyticsDatabase).prepare === "function"
    ? (db as AnalyticsDatabase)
    : null;
}

async function handleVisit(request: Request, env: unknown): Promise<Response> {
  if (isIgnoredUserAgent(request.headers.get("user-agent") ?? "")) {
    return json({ ok: true, recorded: false });
  }
  const db = analyticsDb(env);
  if (!db) return json({ ok: false, error: "Analytics storage unavailable" }, 503);

  let body: { path?: unknown };
  try {
    body = (await request.json()) as { path?: unknown };
  } catch {
    return json({ ok: false, error: "Invalid JSON body" }, 400);
  }

  const path = normalizeVisitPath(body?.path);
  if (!path) return json({ ok: true, recorded: false });

  try {
    const recorded = await recordVisit(db, {
      path,
      userAgent: request.headers.get("user-agent") ?? "",
      ip: clientIp(request),
      now: Date.now(),
    });
    return json({ ok: true, recorded });
  } catch (error) {
    console.error(
      "[analytics] visit failed",
      error instanceof Error ? error.message : "unknown error",
    );
    return json({ ok: false, error: "Failed to record visit" }, 500);
  }
}

async function handleSummary(env: unknown): Promise<Response> {
  const db = analyticsDb(env);
  if (!db) return json({ ok: false, error: "Analytics storage unavailable" }, 503);
  try {
    return json(await getAnalyticsSummary(db, Date.now()));
  } catch (error) {
    console.error(
      "[analytics] summary failed",
      error instanceof Error ? error.message : "unknown error",
    );
    return json({ ok: false, error: "Failed to load analytics summary" }, 500);
  }
}

export async function handleAnalyticsApiRequest(
  request: Request,
  env: unknown,
  _ctx: unknown,
): Promise<Response> {
  const path = new URL(request.url).pathname.replace(/\/+$/, "");

  if (path === "/api/analytics/visit") {
    if (request.method !== "POST") {
      return new Response("Method Not Allowed", { status: 405, headers: { Allow: "POST" } });
    }
    return handleVisit(request, env);
  }

  if (path === "/api/analytics/summary") {
    if (request.method !== "GET") {
      return new Response("Method Not Allowed", { status: 405, headers: { Allow: "GET" } });
    }
    // Visitor statistics are a staff report, like the /visitors page: admins and consultants only.
    const access = await authorizeStaffRequest(request, env);
    if (!access.ok) return json({ ok: false, error: access.error }, access.status);
    return handleSummary(env);
  }

  return json({ ok: false, error: "Not found" }, 404);
}
