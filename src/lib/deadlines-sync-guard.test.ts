import { describe, it, expect, beforeEach, vi } from "vitest";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import {
  DEADLINE_SOURCE_URL,
  MIN_UNIVERSITIES_FOR_SYNC,
  checkDatasetReduction,
  minimumRetained,
  syncDeadlinesFromSource,
} from "./deadlines-sync";
import {
  datasetCoverage,
  ensureDeadlinesSchema,
  readDeadlinesSnapshot,
  resetDeadlinesStoreForTest,
  type DeadlinesD1,
  type DeadlinesD1Statement,
} from "./deadlines-store";

/** In-memory SQLite behind the D1 interface; batch is one transaction, like D1. */
function createSqliteD1(): DeadlinesD1 & { raw: DatabaseSync; batchCalls: number } {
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
  const db = {
    raw,
    batchCalls: 0,
    prepare: (sql: string) => statement(sql),
    batch: async (statements: DeadlinesD1Statement[]) => {
      db.batchCalls += 1;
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
  return db;
}

const CALLS = ["1st Call", "2nd Call", "3rd Call", "4th Call"];
const pad = (n: number) => String(n).padStart(2, "0");

/**
 * A source table with `universities` universities and `rounds` rounds in total: every university
 * gets a 1st call, and the extra rounds go to the first universities as 2nd, 3rd, 4th calls.
 */
function sourceTable(universities: number, rounds: number, opts: { name?: (i: number) => string; deadline?: string } = {}): string {
  if (rounds < universities) throw new Error("each university needs at least one round");
  const name = opts.name ?? ((i: number) => `Test University ${pad(i)}`);
  const rows: string[] = [];
  let left = rounds - universities;
  for (let i = 0; i < universities; i++) {
    const calls = 1 + Math.min(left, CALLS.length - 1);
    left -= calls - 1;
    for (let c = 0; c < calls; c++) {
      rows.push(
        `<tr><td>${rows.length + 1}</td><td>${name(i)}</td><td><a href="https://example.edu/${i}">Open</a></td><td>&mdash;</td><td>30</td><td>IELTS B2</td><td>0${c + 1}-Dec-2026</td><td>${opts.deadline ?? "20-Jan-2027"}</td><td>${CALLS[c]}</td><td>Open</td></tr>`
      );
    }
  }
  if (left > 0) throw new Error("too many rounds for the available call labels");
  return `<table class="uni-dir-table"><tbody>${rows.join("")}</tbody></table>`;
}

const fetchWith = (body: string): typeof fetch =>
  (async () => new Response(body, { status: 200, headers: { "content-type": "text/html" } })) as unknown as typeof fetch;

const FIRST_SYNC = new Date("2026-12-01T06:00:00Z");
const LATER = new Date("2026-12-01T12:00:00Z");

function storedRows(db: ReturnType<typeof createSqliteD1>) {
  return db.raw.prepare("SELECT id, university_name, updated_at FROM university_deadlines ORDER BY id").all() as {
    id: string;
    university_name: string;
    updated_at: string;
  }[];
}

async function seed(universities: number, rounds: number) {
  const db = createSqliteD1();
  const outcome = await syncDeadlinesFromSource(db, { fetchImpl: fetchWith(sourceTable(universities, rounds)), now: FIRST_SYNC });
  expect(outcome).toMatchObject({ ok: true, universities, calls: rounds });
  return db;
}

describe("threshold arithmetic", () => {
  it("rounds the required minimum up, never down", () => {
    expect(minimumRetained(83)).toBe(75); // 74.7
    expect(minimumRetained(57)).toBe(52); // 51.3
    expect(minimumRetained(100)).toBe(90);
    expect(minimumRetained(10)).toBe(9);
    expect(minimumRetained(1)).toBe(1);
    expect(minimumRetained(0)).toBe(0);
  });

  it("applies both measures to the audit's example counts", () => {
    const previous = { rounds: 83, universities: 57 };
    expect(checkDatasetReduction(previous, { rounds: 83, universities: 57 }).ok).toBe(true);
    expect(checkDatasetReduction(previous, { rounds: 75, universities: 52 }).ok).toBe(true);
    expect(checkDatasetReduction(previous, { rounds: 74, universities: 52 }).ok).toBe(false);
    expect(checkDatasetReduction(previous, { rounds: 75, universities: 51 }).ok).toBe(false);
    expect(checkDatasetReduction(previous, { rounds: 30, universities: 20 }).ok).toBe(false);
  });

  it("puts no relative limit on an empty store", () => {
    expect(checkDatasetReduction({ rounds: 0, universities: 0 }, { rounds: 21, universities: 20 }).ok).toBe(true);
  });

  it("counts distinct rounds and case- and space-normalised universities", () => {
    expect(
      datasetCoverage([
        { id: "a", university_name: "University of Padua" },
        { id: "a", university_name: "University of Padua" },
        { id: "b", university_name: "university  of PADUA " },
        { id: "c", university_name: "University of Pisa" },
      ])
    ).toEqual({ rounds: 3, universities: 2 });
  });
});

describe("mass-deletion guard in the sync", () => {
  beforeEach(() => resetDeadlinesStoreForTest());

  it("1. lets a normal source update through", async () => {
    const db = await seed(57, 83);
    const changed = sourceTable(57, 83, { deadline: "27-Jan-2027" }); // every deadline moved: new ids, same size
    const outcome = await syncDeadlinesFromSource(db, { fetchImpl: fetchWith(changed), now: LATER });
    expect(outcome).toMatchObject({ ok: true, universities: 57, calls: 83 });
    expect(storedRows(db)).toHaveLength(83);
    expect(storedRows(db).every((r) => r.updated_at === LATER.toISOString())).toBe(true);
  });

  it("2. accepts exactly 90% of the previous rounds when university coverage also holds", async () => {
    const db = await seed(50, 100);
    const outcome = await syncDeadlinesFromSource(db, { fetchImpl: fetchWith(sourceTable(50, 90)), now: LATER });
    expect(outcome).toMatchObject({ ok: true, universities: 50, calls: 90 });
    expect(storedRows(db)).toHaveLength(90);
  });

  it("3. accepts exactly 90% of the previous universities when round coverage also holds", async () => {
    const db = await seed(50, 100);
    const outcome = await syncDeadlinesFromSource(db, { fetchImpl: fetchWith(sourceTable(45, 90)), now: LATER });
    expect(outcome).toMatchObject({ ok: true, universities: 45, calls: 90 });
    expect(storedRows(db)).toHaveLength(90);
  });

  it("4. rejects one round below the threshold", async () => {
    const db = await seed(50, 100);
    const outcome = await syncDeadlinesFromSource(db, { fetchImpl: fetchWith(sourceTable(50, 89)), now: LATER });
    expect(outcome).toMatchObject({ ok: false, reason: "reduction_guard_failed", universities: 50, calls: 89 });
    expect(storedRows(db)).toHaveLength(100);
  });

  it("5. rejects a large drop in rounds even when every university is still present", async () => {
    const db = await seed(57, 83);
    const outcome = await syncDeadlinesFromSource(db, { fetchImpl: fetchWith(sourceTable(57, 60)), now: LATER });
    expect(outcome).toMatchObject({ ok: false, reason: "reduction_guard_failed" });
    expect(storedRows(db)).toHaveLength(83);
  });

  it("6. rejects a large drop in universities even when the round count holds", async () => {
    const db = await seed(57, 83);
    const outcome = await syncDeadlinesFromSource(db, { fetchImpl: fetchWith(sourceTable(40, 83)), now: LATER });
    expect(outcome).toMatchObject({ ok: false, reason: "reduction_guard_failed" });
    expect(storedRows(db)).toHaveLength(83);
  });

  it("7–9. leaves stored rows and the last success untouched, and logs the failed attempt", async () => {
    const db = await seed(57, 83);
    const before = storedRows(db);
    const batchesBefore = db.batchCalls;

    const outcome = await syncDeadlinesFromSource(db, { fetchImpl: fetchWith(sourceTable(20, 30)), now: LATER });
    expect(outcome.ok).toBe(false);
    if (outcome.ok) return;
    expect(outcome.reason).toBe("reduction_guard_failed");
    expect(outcome.error).toContain("needs at least 75 rounds and 52 universities (90%)");
    expect(outcome.error).toContain("Kept last good dataset");

    // 7. every stored row is still there, unchanged (no replacement batch ran)
    expect(storedRows(db)).toEqual(before);
    expect(db.batchCalls).toBe(batchesBefore);

    // 8. the last successful sync is still the first one
    const snapshot = await readDeadlinesSnapshot(db);
    expect(snapshot.lastSuccess).toMatchObject({ synced_at: FIRST_SYNC.toISOString(), status: "ok", calls_count: 83, universities_count: 57 });

    // 9. the rejected attempt is logged as an error with the counts that were refused
    expect(snapshot.lastAttempt).toMatchObject({ synced_at: LATER.toISOString(), status: "error", calls_count: 30, universities_count: 20 });
    expect(snapshot.lastAttempt?.error_message).toContain("reviewed reconciliation");
  });

  it("10. a first sync into an empty database follows the existing absolute minimum only", async () => {
    const db = createSqliteD1();
    const small = await syncDeadlinesFromSource(db, { fetchImpl: fetchWith(sourceTable(MIN_UNIVERSITIES_FOR_SYNC, 21)), now: FIRST_SYNC });
    expect(small).toMatchObject({ ok: true, universities: MIN_UNIVERSITIES_FOR_SYNC, calls: 21 });

    resetDeadlinesStoreForTest();
    const empty = createSqliteD1();
    const tooSmall = await syncDeadlinesFromSource(empty, {
      fetchImpl: fetchWith(sourceTable(MIN_UNIVERSITIES_FOR_SYNC - 1, 30)),
      now: FIRST_SYNC,
    });
    expect(tooSmall).toMatchObject({ ok: false, reason: "parse_guard_failed" });
  });

  it("11. counts after deduplication and normalisation", async () => {
    const db = await seed(57, 83);
    // Every row twice, but 15 rounds missing: duplicates must not hide the drop.
    const reduced = sourceTable(57, 68);
    const doubled = reduced.replace("</tbody>", reduced.match(/<tbody>([\s\S]*)<\/tbody>/)![1] + "</tbody>");
    const outcome = await syncDeadlinesFromSource(db, { fetchImpl: fetchWith(doubled), now: LATER });
    expect(outcome).toMatchObject({ ok: false, reason: "reduction_guard_failed", calls: 68 });
    expect(storedRows(db)).toHaveLength(83);

    // The same dataset with names in another case is the same set of rounds and universities.
    const recased = sourceTable(57, 83, { name: (i) => `TEST UNIVERSITY ${pad(i)}` });
    const same = await syncDeadlinesFromSource(db, { fetchImpl: fetchWith(recased), now: LATER });
    expect(same).toMatchObject({ ok: true, calls: 83 });
    expect(storedRows(db)).toHaveLength(83);
  });

  it("12a. a parser failure, an empty response or an unreadable store never reach replacement", async () => {
    const db = await seed(57, 83);
    // The store cannot be read for the check: the sync must stop instead of skipping the guard.
    const failingRead: DeadlinesD1 = {
      prepare: (sql: string) => {
        const s = db.prepare(sql);
        if (/^SELECT id, university_name FROM university_deadlines/.test(sql)) {
          return { ...s, bind: () => ({ ...s, all: async () => { throw new Error("D1 read timeout"); } }) } as unknown as DeadlinesD1Statement;
        }
        return s;
      },
      batch: (statements) => db.batch(statements),
    };
    await ensureDeadlinesSchema(failingRead); // schema init is tracked per object; do it before counting
    const before = storedRows(db);
    const batchesBefore = db.batchCalls;

    const badDate = sourceTable(57, 83).replace("20-Jan-2027", "31-Feb-2027");
    expect(await syncDeadlinesFromSource(db, { fetchImpl: fetchWith(badDate), now: LATER })).toMatchObject({ ok: false, reason: "parse_guard_failed" });
    expect(await syncDeadlinesFromSource(db, { fetchImpl: fetchWith(""), now: LATER })).toMatchObject({ ok: false, reason: "parse_guard_failed" });

    const unreadable = await syncDeadlinesFromSource(failingRead, { fetchImpl: fetchWith(sourceTable(57, 83)), now: LATER });
    expect(unreadable).toMatchObject({ ok: false, reason: "storage_failed" });
    if (!unreadable.ok) expect(unreadable.error).toContain("could not read the stored dataset");

    expect(storedRows(db)).toEqual(before);
    expect(db.batchCalls).toBe(batchesBefore);
  });

  it("12b. an accepted sync still replaces in one transaction that rolls back on failure", async () => {
    const db = await seed(57, 83);
    const before = storedRows(db);
    let armed = false;
    const failingBatch: DeadlinesD1 = {
      prepare: (sql: string) => db.prepare(sql),
      batch: vi.fn(async (statements: DeadlinesD1Statement[]) => {
        if (!armed) return db.batch(statements);
        // Fail on the last statement (the success log) after the upserts and the delete ran.
        const broken = [...statements.slice(0, -1), { ...statements.at(-1)!, run: async () => { throw new Error("write failed"); } }];
        return db.batch(broken as DeadlinesD1Statement[]);
      }),
    };
    await ensureDeadlinesSchema(failingBatch);
    armed = true;
    const outcome = await syncDeadlinesFromSource(failingBatch, { fetchImpl: fetchWith(sourceTable(57, 80, { deadline: "27-Jan-2027" })), now: LATER });
    expect(outcome).toMatchObject({ ok: false, reason: "storage_failed" });
    expect(storedRows(db)).toEqual(before);
    expect(storedRows(db).every((r) => r.id.length > 0)).toBe(true);
    expect(before.every((r) => r.updated_at === FIRST_SYNC.toISOString())).toBe(true);
    // Rows belong to the importer's source, which is what the guard compared.
    expect((db.raw.prepare("SELECT COUNT(*) AS n FROM university_deadlines WHERE source_url = ?").get(DEADLINE_SOURCE_URL) as { n: number }).n).toBe(83);
  });
});
