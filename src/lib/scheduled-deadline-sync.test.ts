// @vitest-environment node
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEADLINE_SYNC_CRON, isDeadlineSyncCron } from "./deadline-sync-cron";
import { DEADLINE_SOURCE_URL, syncDeadlinesFromSource, type SyncOutcome } from "./deadlines-sync";
import { resetDeadlinesStoreForTest, type DeadlinesD1, type DeadlinesD1Statement } from "./deadlines-store";
import { ScheduledDeadlineSyncError, runScheduledDeadlineSync } from "./scheduled-deadline-sync";

const html = fs.readFileSync(path.join(process.cwd(), "src/lib/fixtures/shariar-uni-table.html"), "utf8");

/** In-memory SQLite behind the D1 interface; batch is one transaction, like D1. */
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

const fetchReturning = (body: string, status = 200): typeof fetch =>
  vi.fn(async () => new Response(body, { status, headers: { "content-type": "text/html" } })) as unknown as typeof fetch;

const controller = (cron: unknown, scheduledTime = Date.parse("2026-12-15T06:00:00Z")) => ({ cron, scheduledTime });

const rows = (db: ReturnType<typeof createSqliteD1>) =>
  (db.raw.prepare("SELECT COUNT(*) AS n FROM university_deadlines").get() as { n: number }).n;
const logs = (db: ReturnType<typeof createSqliteD1>) =>
  db.raw.prepare("SELECT status, universities_count, calls_count, error_message FROM deadline_sync_logs ORDER BY id").all() as {
    status: string;
    universities_count: number;
    calls_count: number;
    error_message: string | null;
  }[];

const quiet = () => ({ log: vi.fn(), logError: vi.fn() });

beforeEach(() => resetDeadlinesStoreForTest());
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("deadline Cron routing", () => {
  it("accepts only the exact six-hour expression", () => {
    expect(DEADLINE_SYNC_CRON).toBe("0 */6 * * *");
    expect(isDeadlineSyncCron("0 */6 * * *")).toBe(true);
    for (const cron of ["*/15 * * * *", "0 */6 * * * ", " 0 */6 * * *", "0 */6 * * 1", "0 */12 * * *", "0 */6 * *", "", undefined, null, 0]) {
      expect(isDeadlineSyncCron(cron)).toBe(false);
    }
  });

  it("ignores unsupported Cron expressions without touching D1 or the sync service", async () => {
    const sync = vi.fn();
    const db = createSqliteD1();
    const prepare = vi.spyOn(db, "prepare");
    for (const cron of ["*/15 * * * *", "0 0 * * *", "0 */6 * * 1", undefined]) {
      const io = quiet();
      await expect(runScheduledDeadlineSync(controller(cron), { DB: db }, { sync, ...io })).resolves.toEqual({ handled: false });
      expect(JSON.parse(io.log.mock.calls[0]![0])).toMatchObject({ event: "deadline_sync.cron_ignored" });
    }
    await expect(runScheduledDeadlineSync(null, { DB: db }, { sync, ...quiet() })).resolves.toEqual({ handled: false });
    expect(sync).not.toHaveBeenCalled();
    expect(prepare).not.toHaveBeenCalled();
  });
});

describe("scheduled deadline sync", () => {
  it("passes the Worker's own DB binding to the shared sync service", async () => {
    const db = createSqliteD1();
    const outcome: SyncOutcome = { ok: true, universities: 57, calls: 83, syncedAt: "2026-12-15T06:00:01.000Z" };
    const sync = vi.fn(async (_db: DeadlinesD1) => outcome);
    const result = await runScheduledDeadlineSync(controller(DEADLINE_SYNC_CRON), { DB: db, OTHER: "x" }, { sync, ...quiet() });
    expect(sync).toHaveBeenCalledTimes(1);
    expect(sync.mock.calls[0]![0]).toBe(db);
    expect(result).toEqual({ handled: true, outcome });
  });

  it("does not settle until the sync promise has finished", async () => {
    let finish!: (outcome: SyncOutcome) => void;
    const sync = vi.fn(() => new Promise<SyncOutcome>((resolve) => { finish = resolve; }));
    let settled = false;
    const run = runScheduledDeadlineSync(controller(DEADLINE_SYNC_CRON), { DB: createSqliteD1() }, { sync, ...quiet() })
      .then(() => { settled = true; });
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(sync).toHaveBeenCalledTimes(1);
    expect(settled).toBe(false);
    finish({ ok: true, universities: 20, calls: 20, syncedAt: "2026-12-15T06:00:01.000Z" });
    await run;
    expect(settled).toBe(true);
  });

  it("rejects when the D1 binding is missing or not a D1 database", async () => {
    const sync = vi.fn();
    for (const env of [undefined, {}, { DB: {} }, { DB: { prepare() {} } }, { db: createSqliteD1() }]) {
      const io = quiet();
      await expect(runScheduledDeadlineSync(controller(DEADLINE_SYNC_CRON), env, { sync, ...io }))
        .rejects.toMatchObject({ name: "ScheduledDeadlineSyncError", reason: "d1_binding_missing" });
      expect(JSON.parse(io.logError.mock.calls[0]![0])).toMatchObject({ event: "deadline_sync.failed", reason: "d1_binding_missing" });
    }
    expect(sync).not.toHaveBeenCalled();
  });

  it("runs the real parser, guards and D1 transaction, then logs a structured success", async () => {
    const db = createSqliteD1();
    const fetchImpl = fetchReturning(html);
    const io = quiet();
    const result = await runScheduledDeadlineSync(controller(DEADLINE_SYNC_CRON), { DB: db }, {
      sync: (d1) => syncDeadlinesFromSource(d1, { fetchImpl }),
      ...io,
    });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect((fetchImpl as unknown as ReturnType<typeof vi.fn>).mock.calls[0]![0]).toBe(DEADLINE_SOURCE_URL);
    expect(result.handled).toBe(true);
    if (!result.handled) throw new Error("unreachable");
    expect(result.outcome.universities).toBeGreaterThanOrEqual(20);
    expect(rows(db)).toBe(result.outcome.calls);
    expect(logs(db)).toEqual([{ status: "ok", universities_count: result.outcome.universities, calls_count: result.outcome.calls, error_message: null }]);
    const line = JSON.parse(io.log.mock.calls[0]![0]);
    expect(line).toMatchObject({
      event: "deadline_sync.ok",
      cron: DEADLINE_SYNC_CRON,
      scheduledTime: "2026-12-15T06:00:00.000Z",
      universities: result.outcome.universities,
      calls: result.outcome.calls,
    });
    expect(io.logError).not.toHaveBeenCalled();
  });

  it("uses the global fetch and the default sync service when none is injected", async () => {
    const db = createSqliteD1();
    const fetchImpl = fetchReturning(html);
    vi.stubGlobal("fetch", fetchImpl);
    const result = await runScheduledDeadlineSync(controller(DEADLINE_SYNC_CRON), { DB: db }, quiet());
    expect(result.handled).toBe(true);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(rows(db)).toBeGreaterThan(0);
  });

  it("rejects on a source failure, keeps the last good dataset and leaves the sync log entry", async () => {
    const db = createSqliteD1();
    await runScheduledDeadlineSync(controller(DEADLINE_SYNC_CRON), { DB: db }, {
      sync: (d1) => syncDeadlinesFromSource(d1, { fetchImpl: fetchReturning(html) }),
      ...quiet(),
    });
    const before = db.raw.prepare("SELECT * FROM university_deadlines ORDER BY id").all();

    const io = quiet();
    const failing = runScheduledDeadlineSync(controller(DEADLINE_SYNC_CRON), { DB: db }, {
      sync: (d1) => syncDeadlinesFromSource(d1, { fetchImpl: fetchReturning("Not Found", 404) }),
      ...io,
    });
    await expect(failing).rejects.toBeInstanceOf(ScheduledDeadlineSyncError);
    await expect(failing).rejects.toMatchObject({ reason: "fetch_failed" });
    expect(db.raw.prepare("SELECT * FROM university_deadlines ORDER BY id").all()).toEqual(before);
    expect(logs(db).map((l) => l.status)).toEqual(["ok", "error"]);
    expect(logs(db)[1]!.error_message).toContain("HTTP 404");
    const line = JSON.parse(io.logError.mock.calls[0]![0]);
    expect(line).toMatchObject({ event: "deadline_sync.failed", reason: "fetch_failed", cron: DEADLINE_SYNC_CRON });
    expect(io.log).not.toHaveBeenCalled();
  });

  it("rejects when the parse guard rejects a thin source", async () => {
    const db = createSqliteD1();
    await expect(runScheduledDeadlineSync(controller(DEADLINE_SYNC_CRON), { DB: db }, {
      sync: (d1) => syncDeadlinesFromSource(d1, { fetchImpl: fetchReturning("<html><body>maintenance</body></html>") }),
      ...quiet(),
    })).rejects.toMatchObject({ reason: "parse_guard_failed" });
    expect(rows(db)).toBe(0);
    expect(logs(db).map((l) => l.status)).toEqual(["error"]);
  });

  it("rejects a crash and records it in the sync log where D1 still accepts writes", async () => {
    const db = createSqliteD1();
    const fetchImpl = fetchReturning(html);
    await syncDeadlinesFromSource(db, { fetchImpl });
    const io = quiet();
    await expect(runScheduledDeadlineSync(controller(DEADLINE_SYNC_CRON), { DB: db }, {
      sync: async () => { throw new TypeError("synthetic crash"); },
      ...io,
    })).rejects.toMatchObject({ reason: "sync_crashed" });
    const last = logs(db).at(-1)!;
    expect(last.status).toBe("error");
    expect(last.error_message).toContain("TypeError: synthetic crash");
    expect(JSON.parse(io.logError.mock.calls[0]![0])).toMatchObject({ event: "deadline_sync.failed", reason: "sync_crashed" });
  });

  it("still rejects when the crash also prevents writing the sync log", async () => {
    const broken = {
      prepare: () => { throw new Error("D1 unavailable"); },
      batch: async () => { throw new Error("D1 unavailable"); },
    } as unknown as DeadlinesD1;
    await expect(runScheduledDeadlineSync(controller(DEADLINE_SYNC_CRON), { DB: broken }, quiet()))
      .rejects.toMatchObject({ reason: "sync_crashed" });
  });

  it("never writes environment values into its logs", async () => {
    const io = quiet();
    const env = { DB: createSqliteD1(), PORTAL_AUTH_SECRET: "do-not-log-this-value", ADMIN_TOKEN: "nor-this-one" };
    await expect(runScheduledDeadlineSync(controller(DEADLINE_SYNC_CRON), env, {
      sync: (d1) => syncDeadlinesFromSource(d1, { fetchImpl: fetchReturning("", 503) }),
      ...io,
    })).rejects.toBeInstanceOf(ScheduledDeadlineSyncError);
    const written = [...io.log.mock.calls, ...io.logError.mock.calls].map((c) => String(c[0])).join("\n");
    expect(written).not.toContain("do-not-log-this-value");
    expect(written).not.toContain("nor-this-one");
  });
});
