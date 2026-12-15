import { describe, it, expect, beforeEach } from "vitest";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import {
  ensureAnalyticsSchema,
  getAnalyticsSummary,
  handleAnalyticsApiRequest,
  isIgnoredUserAgent,
  normalizeVisitPath,
  recordVisit,
  resetAnalyticsStateForTest,
  visitorHash,
  type AnalyticsDatabase,
  type AnalyticsStatement,
} from "./analytics-api";
import { dhakaDate, shiftDate } from "./analytics-store";
import { signSessionToken, SESSION_COOKIE_NAME } from "./portal-api";

const AUTH = { PORTAL_AUTH_SECRET: "synthetic-test-portal-secret-32-bytes" };
async function staffSummaryRequest(): Promise<Request> {
  const token = await signSessionToken(
    { id: "SYNTH-STAFF", name: "Synthetic", email: "synthetic@example.invalid", role: "admin", exp: Math.floor(Date.now() / 1000) + 600 },
    AUTH,
  );
  return new Request("https://it.alii.uk/api/analytics/summary", {
    headers: { Cookie: `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}` },
  });
}

const SALT = "test-salt";
const DESKTOP_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126.0 Safari/537.36";
const NOON_DEC_1_BDT = Date.parse("2026-12-01T06:00:00Z");

function createSqliteD1(): AnalyticsDatabase & { raw: DatabaseSync } {
  const raw = new DatabaseSync(":memory:");
  const statement = (sql: string, values: unknown[] = []): AnalyticsStatement => ({
    bind: (...next: unknown[]) => statement(sql, next),
    run: async () => {
      const result = raw.prepare(sql).run(...(values as SQLInputValue[]));
      return { meta: { changes: Number(result.changes) } };
    },
    all: async <T>() => ({ results: raw.prepare(sql).all(...(values as SQLInputValue[])) as unknown as T[] }),
    first: async <T>() => (raw.prepare(sql).get(...(values as SQLInputValue[])) as unknown as T | undefined) ?? null,
  });
  return {
    raw,
    prepare: (sql: string) => statement(sql),
    batch: async (statements: AnalyticsStatement[]) => {
      raw.exec("BEGIN");
      try {
        for (const stmt of statements) await stmt.run();
        raw.exec("COMMIT");
      } catch (error) {
        raw.exec("ROLLBACK");
        throw error;
      }
    },
  };
}

function count(db: ReturnType<typeof createSqliteD1>, sql: string): number {
  return Number((db.raw.prepare(sql).get() as { n: number }).n);
}

async function visit(
  db: AnalyticsDatabase,
  path: string,
  now: number,
  ip = "198.51.100.10",
  userAgent = DESKTOP_UA,
): Promise<boolean> {
  return recordVisit(db, { path, userAgent, ip, now, salt: SALT });
}

describe("analytics filtering", () => {
  beforeEach(() => resetAnalyticsStateForTest());

  it("ignores bots, crawlers, headless browsers, CLI tools, uptime monitors and empty agents", async () => {
    const db = createSqliteD1();
    await ensureAnalyticsSchema(db);
    const agents = [
      "Mozilla/5.0 (compatible; Googlebot/2.1)",
      "Mozilla/5.0 (compatible; bingbot/2.0)",
      "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/126.0",
      "Mozilla/5.0 (compatible; SemrushSpider/7.0)",
      "Mozilla/5.0 (compatible; AhrefsCrawler/1.0)",
      "curl/8.4.0",
      "Wget/1.21.4",
      "UptimeRobot/2.0",
      "facebookexternalhit/1.1",
      "",
    ];
    for (const ua of agents) {
      expect(isIgnoredUserAgent(ua)).toBe(true);
      expect(await visit(db, "/", NOON_DEC_1_BDT, "198.51.100.1", ua)).toBe(false);
    }
    expect(count(db, "SELECT COUNT(*) AS n FROM site_daily_stats")).toBe(0);
    expect(count(db, "SELECT COUNT(*) AS n FROM site_daily_visitors")).toBe(0);
  });

  it("keeps real browsers and rejects /api paths, absolute URLs and unsafe paths", () => {
    expect(isIgnoredUserAgent(DESKTOP_UA)).toBe(false);
    expect(normalizeVisitPath("/api/analytics/summary")).toBeNull();
    expect(normalizeVisitPath("/api")).toBeNull();
    expect(normalizeVisitPath("/api/")).toBeNull();
    expect(normalizeVisitPath("https://evil.example/")).toBeNull();
    expect(normalizeVisitPath("//evil.example")).toBeNull();
    expect(normalizeVisitPath("relative")).toBeNull();
    expect(normalizeVisitPath("/has space")).toBeNull();
    expect(normalizeVisitPath(`/${"a".repeat(200)}`)).toBeNull();
    expect(normalizeVisitPath(42)).toBeNull();
  });

  it("drops query strings and hashes and removes trailing slashes", () => {
    expect(normalizeVisitPath("/universities/?utm_source=x#top")).toBe("/universities");
    expect(normalizeVisitPath("/cents-seat-tracker")).toBe("/cents-seat-tracker");
    expect(normalizeVisitPath("/")).toBe("/");
  });
});

describe("daily counting (Asia/Dhaka)", () => {
  beforeEach(() => resetAnalyticsStateForTest());

  it("uses Bangladesh calendar days, switching at 18:00 UTC", () => {
    expect(dhakaDate(Date.parse("2026-12-01T17:59:59Z"))).toBe("2026-12-01");
    expect(dhakaDate(Date.parse("2026-12-01T18:00:00Z"))).toBe("2026-12-02");
    expect(shiftDate("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("counts a repeat visitor once per day but increments page views on every load", async () => {
    const db = createSqliteD1();
    await visit(db, "/", NOON_DEC_1_BDT);
    await visit(db, "/universities", NOON_DEC_1_BDT + 60_000);
    await visit(db, "/universities", NOON_DEC_1_BDT + 120_000);

    const stats = db.raw.prepare("SELECT unique_visitors, page_views FROM site_daily_stats WHERE date_bdt = '2026-12-01'").get();
    expect(stats).toEqual({ unique_visitors: 1, page_views: 3 });

    const visitors = db.raw.prepare("SELECT first_path, last_path, hits FROM site_daily_visitors").all();
    expect(visitors).toEqual([{ first_path: "/", last_path: "/universities", hits: 3 }]);

    const pages = db.raw.prepare("SELECT path, views FROM site_page_daily_stats ORDER BY path").all();
    expect(pages).toEqual([
      { path: "/", views: 1 },
      { path: "/universities", views: 2 },
    ]);
  });

  it("counts different visitors separately on the same day", async () => {
    const db = createSqliteD1();
    await visit(db, "/", NOON_DEC_1_BDT, "198.51.100.1");
    await visit(db, "/", NOON_DEC_1_BDT, "198.51.100.2");
    const stats = db.raw.prepare("SELECT unique_visitors, page_views FROM site_daily_stats").get();
    expect(stats).toEqual({ unique_visitors: 2, page_views: 2 });
  });

  it("starts a new unique count for the same visitor on the next Dhaka day", async () => {
    const db = createSqliteD1();
    await visit(db, "/", NOON_DEC_1_BDT);
    await visit(db, "/", NOON_DEC_1_BDT + 24 * 60 * 60 * 1000);
    const rows = db.raw.prepare("SELECT date_bdt, unique_visitors FROM site_daily_stats ORDER BY date_bdt").all();
    expect(rows).toEqual([
      { date_bdt: "2026-12-01", unique_visitors: 1 },
      { date_bdt: "2026-12-02", unique_visitors: 1 },
    ]);
  });

  it("stores only a daily salted hash, never the raw IP or user agent", async () => {
    const db = createSqliteD1();
    await visit(db, "/", NOON_DEC_1_BDT, "203.0.113.77");
    const [row] = db.raw.prepare("SELECT visitor_hash FROM site_daily_visitors").all() as Array<{ visitor_hash: string }>;
    expect(row?.visitor_hash).toMatch(/^[0-9a-f]{64}$/);
    expect(row?.visitor_hash).not.toContain("203.0.113.77");

    const sameDay = await visitorHash({ salt: SALT, dateBdt: "2026-12-01", ip: "203.0.113.77", userAgent: DESKTOP_UA });
    const nextDay = await visitorHash({ salt: SALT, dateBdt: "2026-12-02", ip: "203.0.113.77", userAgent: DESKTOP_UA });
    const otherSalt = await visitorHash({ salt: "other", dateBdt: "2026-12-01", ip: "203.0.113.77", userAgent: DESKTOP_UA });
    expect(row?.visitor_hash).toBe(sameDay);
    expect(nextDay).not.toBe(sameDay);
    expect(otherSalt).not.toBe(sameDay);
  });

  it("deletes visitor hashes from earlier days while keeping aggregate totals", async () => {
    const db = createSqliteD1();
    await visit(db, "/", NOON_DEC_1_BDT);
    await visit(db, "/", NOON_DEC_1_BDT + 24 * 60 * 60 * 1000);
    expect(count(db, "SELECT COUNT(*) AS n FROM site_daily_visitors WHERE date_bdt = '2026-12-01'")).toBe(0);
    expect(count(db, "SELECT COUNT(*) AS n FROM site_daily_visitors WHERE date_bdt = '2026-12-02'")).toBe(1);
    expect(count(db, "SELECT COUNT(*) AS n FROM site_daily_stats WHERE date_bdt = '2026-12-01'")).toBe(1);
  });
});

describe("schema", () => {
  beforeEach(() => resetAnalyticsStateForTest());

  it("creates the three site tables idempotently", async () => {
    const db = createSqliteD1();
    await ensureAnalyticsSchema(db);
    resetAnalyticsStateForTest();
    await ensureAnalyticsSchema(db);
    const tables = db.raw
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name LIKE 'site_%' ORDER BY name")
      .all()
      .map((row) => row["name"]);
    expect(tables).toEqual(["site_daily_stats", "site_daily_visitors", "site_page_daily_stats"]);
  });
});

describe("analytics summary", () => {
  beforeEach(() => resetAnalyticsStateForTest());

  it("returns zeroed totals and a full 30-day history before any visits", async () => {
    const db = createSqliteD1();
    const summary = await getAnalyticsSummary(db, NOON_DEC_1_BDT);
    expect(summary.today).toEqual({ date: "2026-12-01", uniqueVisitors: 0, pageViews: 0 });
    expect(summary.allTime).toEqual({ uniqueVisitors: 0, pageViews: 0, trackingSince: null });
    expect(summary.dailyHistory).toHaveLength(30);
    expect(summary.topPagesToday).toEqual([]);
  });

  it("aggregates today, yesterday, 7-day, 30-day, all-time, history and top pages", async () => {
    const db = createSqliteD1();
    const day = (date: string, hour = 6) => Date.parse(`${date}T${String(hour).padStart(2, "0")}:00:00Z`);

    await visit(db, "/", NOON_DEC_1_BDT, "198.51.100.1");
    await visit(db, "/", NOON_DEC_1_BDT + 1000, "198.51.100.1");
    await visit(db, "/cents-seat-tracker", NOON_DEC_1_BDT, "198.51.100.2");

    await visit(db, "/", day("2026-11-30"), "198.51.100.3");
    await visit(db, "/scholarships", day("2026-11-25"), "198.51.100.4");
    await visit(db, "/", day("2026-11-24"), "198.51.100.5");
    await visit(db, "/universities", day("2026-10-20"), "198.51.100.6");

    const summary = await getAnalyticsSummary(db, NOON_DEC_1_BDT);

    expect(summary.timezone).toBe("Asia/Dhaka");
    expect(summary.today).toEqual({ date: "2026-12-01", uniqueVisitors: 2, pageViews: 3 });
    expect(summary.yesterday).toEqual({ date: "2026-11-30", uniqueVisitors: 1, pageViews: 1 });
    expect(summary.last7Days).toEqual({ uniqueVisitors: 4, pageViews: 5 });
    expect(summary.last30Days).toEqual({ uniqueVisitors: 5, pageViews: 6 });
    expect(summary.allTime).toEqual({ uniqueVisitors: 6, pageViews: 7, trackingSince: "2026-10-20" });

    expect(summary.dailyHistory).toHaveLength(30);
    expect(summary.dailyHistory[0]?.date).toBe("2026-12-01");
    expect(summary.dailyHistory[29]?.date).toBe("2026-11-02");
    expect(summary.dailyHistory[0]).toEqual({ date: "2026-12-01", uniqueVisitors: 2, pageViews: 3 });

    expect(summary.topPagesToday).toEqual([
      { path: "/", views: 2 },
      { path: "/cents-seat-tracker", views: 1 },
    ]);
    expect(summary.topPagesAllTime).toEqual([
      { path: "/", views: 4 },
      { path: "/cents-seat-tracker", views: 1 },
      { path: "/scholarships", views: 1 },
      { path: "/universities", views: 1 },
    ]);
  });
});

describe("analytics HTTP handler", () => {
  beforeEach(() => resetAnalyticsStateForTest());

  function visitRequest(body: unknown, headers: Record<string, string> = {}): Request {
    return new Request("https://it.alii.uk/api/analytics/visit", {
      method: "POST",
      headers: { "Content-Type": "application/json", "user-agent": DESKTOP_UA, "cf-connecting-ip": "198.51.100.42", ...headers },
      body: typeof body === "string" ? body : JSON.stringify(body),
    });
  }

  it("records a page view via POST and serves the summary via GET", async () => {
    const db = createSqliteD1();
    const env = { DB: db, ...AUTH };

    const post = await handleAnalyticsApiRequest(visitRequest({ path: "/universities", referrer: "" }), env, {});
    expect(post.status).toBe(200);
    expect(await post.json()).toEqual({ ok: true, recorded: true });

    const get = await handleAnalyticsApiRequest(await staffSummaryRequest(), env, {});
    expect(get.status).toBe(200);
    expect(get.headers.get("cache-control")).toBe("no-store");
    const summary = (await get.json()) as { today: { uniqueVisitors: number; pageViews: number } };
    expect(summary.today).toMatchObject({ uniqueVisitors: 1, pageViews: 1 });
  });

  it("acknowledges bot and /api visits without recording them", async () => {
    const db = createSqliteD1();
    await ensureAnalyticsSchema(db);
    const bot = await handleAnalyticsApiRequest(visitRequest({ path: "/" }, { "user-agent": "Googlebot/2.1" }), { DB: db }, {});
    expect(await bot.json()).toEqual({ ok: true, recorded: false });
    const api = await handleAnalyticsApiRequest(visitRequest({ path: "/api/portal/me" }), { DB: db }, {});
    expect(await api.json()).toEqual({ ok: true, recorded: false });
    expect(count(db, "SELECT COUNT(*) AS n FROM site_daily_stats")).toBe(0);
  });

  it("rejects malformed bodies, wrong methods, unknown routes and missing storage", async () => {
    const db = createSqliteD1();
    const malformed = await handleAnalyticsApiRequest(visitRequest("{not json"), { DB: db }, {});
    expect(malformed.status).toBe(400);

    const getVisit = await handleAnalyticsApiRequest(new Request("https://it.alii.uk/api/analytics/visit"), { DB: db }, {});
    expect(getVisit.status).toBe(405);
    expect(getVisit.headers.get("allow")).toBe("POST");

    const postSummary = await handleAnalyticsApiRequest(
      new Request("https://it.alii.uk/api/analytics/summary", { method: "POST" }),
      { DB: db },
      {},
    );
    expect(postSummary.status).toBe(405);

    const unknown = await handleAnalyticsApiRequest(new Request("https://it.alii.uk/api/analytics/nope"), { DB: db }, {});
    expect(unknown.status).toBe(404);

    const noDb = await handleAnalyticsApiRequest(await staffSummaryRequest(), { ...AUTH }, {});
    expect(noDb.status).toBe(503);
  });
});
