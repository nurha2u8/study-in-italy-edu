import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import { handleDeadlinesApiRequest } from "./deadlines-api";
import { setRuntimeDb } from "./d1-runtime";
import { resetDeadlinesStoreForTest, type DeadlinesD1, type DeadlinesD1Statement } from "./deadlines-store";
import { DEADLINE_SOURCE_URL } from "./deadlines-sync";

const FIXTURE = fs.readFileSync(path.join(process.cwd(), "src", "lib", "fixtures", "shariar-uni-table.html"), "utf8");

function createSqliteD1(): DeadlinesD1 & { raw: DatabaseSync } {
  const raw = new DatabaseSync(":memory:");
  const statement = (sql: string, values: unknown[] = []): DeadlinesD1Statement => ({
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
    batch: async (statements: DeadlinesD1Statement[]) => {
      raw.exec("BEGIN");
      try {
        for (const s of statements) await s.run();
        raw.exec("COMMIT");
      } catch (error) {
        raw.exec("ROLLBACK");
        throw error;
      }
    },
  };
}

describe("Deadlines API Endpoint Handler (contract)", () => {
  beforeEach(() => {
    resetDeadlinesStoreForTest();
    setRuntimeDb(undefined);
    vi.stubGlobal("fetch", vi.fn(async () => new Response(FIXTURE, { status: 200, headers: { "content-type": "text/html" } })));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("handles OPTIONS preflight with CORS headers", async () => {
    const req = new Request("https://it.alii.uk/api/deadlines", { method: "OPTIONS" });
    const res = await handleDeadlinesApiRequest(req);
    expect(res.status).toBe(204);
    expect(res.headers.get("Access-Control-Allow-Origin")).toBe("*");
    expect(res.headers.get("Access-Control-Allow-Methods")).toContain("GET");
  });

  it("rejects POST on the read endpoint with 405", async () => {
    const req = new Request("https://it.alii.uk/api/deadlines", { method: "POST" });
    const res = await handleDeadlinesApiRequest(req);
    expect(res.status).toBe(405);
  });

  it("returns the fields the wacrm consumer and the page depend on", async () => {
    const req = new Request("https://it.alii.uk/api/deadlines", { method: "GET" });
    const res = await handleDeadlinesApiRequest(req);
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toContain("application/json");
    expect(res.headers.get("Access-Control-Allow-Origin")).toBe("*");

    const data = await res.json();
    expect(data.success).toBe(true);
    // The source is a third-party aggregator and is named as one, never as official.
    expect(data.source).toMatch(/^AbroadWithShariar Italian university list \(third-party aggregator\)/);
    expect(JSON.stringify(data)).not.toMatch(/official intake registry/i);
    expect(typeof data.total_calls).toBe("number");
    expect(Array.isArray(data.calls)).toBe(true);
    expect(data.deadlines).toEqual(data.calls);
    expect(data.calls.length).toBeGreaterThanOrEqual(20);

    const first = data.calls[0];
    expect(data.calls.every((c: { source_url: string }) => c.source_url === DEADLINE_SOURCE_URL)).toBe(true);
    expect(first).toHaveProperty("university_name");
    expect(first).toHaveProperty("status");
    expect(first).toHaveProperty("deadline_str");
  });
});

describe("Deadlines API with synced D1 rows", () => {
  let fetchStub: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    resetDeadlinesStoreForTest();
    fetchStub = vi.fn(async () => new Response(FIXTURE, { status: 200, headers: { "content-type": "text/html" } }));
    vi.stubGlobal("fetch", fetchStub);
    vi.stubEnv("ADMIN_TOKEN", "test-admin-token-123");
    vi.stubEnv("CRON_SECRET", "");
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    setRuntimeDb(undefined);
  });

  function syncRequest(headers: Record<string, string> = {}): Request {
    return new Request("https://it.alii.uk/api/deadlines/sync", { method: "POST", headers });
  }

  it("serves stored calls with counts and a last-synced time from D1", async () => {
    const db = createSqliteD1();
    const env = { DB: db, ADMIN_TOKEN: "test-admin-token-123" };
    const sync = await handleDeadlinesApiRequest(syncRequest({ authorization: "Bearer test-admin-token-123" }), env);
    expect(sync.status).toBe(200);
    expect(await sync.json()).toMatchObject({ ok: true, universities: 57, calls: 84 });

    const res = await handleDeadlinesApiRequest(new Request("https://it.alii.uk/api/deadlines"), env);
    const data = await res.json();
    expect(data).toMatchObject({ ok: true, totalUniversities: 57, totalCalls: 84, total_universities: 57 });
    expect(data.lastSyncedAt).toEqual(expect.any(String));
    expect(data.deadlines).toHaveLength(84);
    const macerata = data.deadlines.filter((d: { university_name: string }) => d.university_name === "University of Macerata");
    expect(macerata).toHaveLength(6);
    expect(data.openCallsCount + data.upcomingCallsCount + data.closedCallsCount + data.rollingCallsCount + data.tbaCallsCount).toBe(84);
  });

  it("requires an admin token or session to sync", async () => {
    const db = createSqliteD1();
    const env = { DB: db };
    const denied = await handleDeadlinesApiRequest(syncRequest(), env);
    expect(denied.status).toBe(401);
    const wrong = await handleDeadlinesApiRequest(syncRequest({ authorization: "Bearer nope" }), env);
    expect(wrong.status).toBe(401);
    expect(fetchStub).not.toHaveBeenCalled();
  });

  it("reports a failed upstream as 502 and keeps the last good rows", async () => {
    const db = createSqliteD1();
    const env = { DB: db, ADMIN_TOKEN: "test-admin-token-123" };
    const auth = { authorization: "Bearer test-admin-token-123" };
    await handleDeadlinesApiRequest(syncRequest(auth), env);

    fetchStub.mockImplementation(async () => new Response("down", { status: 503 }));
    const failed = await handleDeadlinesApiRequest(syncRequest(auth), env);
    expect(failed.status).toBe(502);

    const res = await handleDeadlinesApiRequest(new Request("https://it.alii.uk/api/deadlines"), env);
    const data = await res.json();
    expect(data.totalCalls).toBe(84);
    expect(data.lastSyncStatus).toBe("error");
    expect(data.lastSyncError).toMatch(/fetch failed/);
  });

  it("rejects a parse with too few universities with 422 and keeps the last good rows", async () => {
    const db = createSqliteD1();
    const env = { DB: db, ADMIN_TOKEN: "test-admin-token-123" };
    const auth = { authorization: "Bearer test-admin-token-123" };
    await handleDeadlinesApiRequest(syncRequest(auth), env);

    fetchStub.mockImplementationOnce(async () => new Response("<html>layout changed</html>", { status: 200 }));
    const guarded = await handleDeadlinesApiRequest(syncRequest(auth), env);
    expect(guarded.status).toBe(422);
    expect((await guarded.json()).reason).toBe("parse_guard_failed");
    expect(Number((db.raw.prepare("SELECT COUNT(*) AS n FROM university_deadlines").get() as { n: number }).n)).toBe(84);
  });

  it("rejects GET on the sync endpoint", async () => {
    const res = await handleDeadlinesApiRequest(new Request("https://it.alii.uk/api/deadlines/sync"), { DB: createSqliteD1() });
    expect(res.status).toBe(405);
  });
});

describe("Deadlines API timestamps by data path", () => {
  const LIVE_CACHE = Symbol.for("eurobangla.aws.callsCache");
  const LIVE_INFLIGHT = Symbol.for("eurobangla.aws.callsInflight");
  const clearLiveCache = () => {
    const scope = globalThis as Record<symbol, unknown>;
    delete scope[LIVE_CACHE];
    delete scope[LIVE_INFLIGHT];
  };
  const SYNCED_AT = "2026-12-14T06:00:00.000Z";
  const FETCHED_AT = "2026-12-14T19:36:00.000Z";
  const RENDER_TIME = "2026-12-15T09:00:00.000Z";

  beforeEach(() => {
    resetDeadlinesStoreForTest();
    setRuntimeDb(undefined);
    clearLiveCache();
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.stubEnv("ADMIN_TOKEN", "test-admin-token-123");
    vi.stubEnv("CRON_SECRET", "");
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    setRuntimeDb(undefined);
    clearLiveCache();
  });

  async function getPayload(env?: unknown) {
    const res = await handleDeadlinesApiRequest(new Request("https://it.alii.uk/api/deadlines"), env);
    expect(res.status).toBe(200);
    return res.json();
  }

  it("database: reports the logged sync time, not the time of the request", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(FIXTURE, { status: 200 })));
    const db = createSqliteD1();
    const env = { DB: db, ADMIN_TOKEN: "test-admin-token-123" };
    vi.setSystemTime(new Date(SYNCED_AT));
    const sync = await handleDeadlinesApiRequest(
      new Request("https://it.alii.uk/api/deadlines/sync", { method: "POST", headers: { authorization: "Bearer test-admin-token-123" } }),
      env,
    );
    expect(sync.status).toBe(200);
    vi.setSystemTime(new Date(RENDER_TIME));
    const data = await getPayload(env);
    expect(data).toMatchObject({ sourceKind: "d1", lastSyncedAt: SYNCED_AT, last_synced_at: SYNCED_AT });
  });

  it("live source: reports the time the page was actually fetched", async () => {
    vi.setSystemTime(new Date("2026-12-14T19:35:58.000Z"));
    vi.stubGlobal("fetch", vi.fn(async () => {
      vi.setSystemTime(new Date(FETCHED_AT)); // the page arrives: that is the fetch time
      return new Response(FIXTURE, { status: 200 });
    }));
    // An empty D1 (no synced rows yet) is what sends a request to the live read.
    const data = await getPayload({ DB: createSqliteD1() });
    expect(data).toMatchObject({ sourceKind: "live", lastSyncedAt: FETCHED_AT, last_synced_at: FETCHED_AT });
  });

  it("bundled fallback: reports no fetch time when no live fetch produced the rows", async () => {
    vi.setSystemTime(new Date(RENDER_TIME));
    vi.stubGlobal("fetch", vi.fn(async () => new Response("down", { status: 503 })));
    const data = await getPayload({ DB: createSqliteD1() });
    expect(data.sourceKind).toBe("fallback");
    expect(data.lastSyncedAt).toBeNull();
    expect(data.last_synced_at).toBeNull();
    expect(JSON.stringify(data)).not.toContain(RENDER_TIME);
  });

  it("bundled fallback after a page that fails the parse guard: still no fetch time for the snapshot rows", async () => {
    vi.setSystemTime(new Date(RENDER_TIME));
    vi.stubGlobal("fetch", vi.fn(async () => new Response("<html>layout changed</html>", { status: 200 })));
    const data = await getPayload({ DB: createSqliteD1() });
    expect(data).toMatchObject({ sourceKind: "fallback", lastSyncedAt: null });
  });
});
