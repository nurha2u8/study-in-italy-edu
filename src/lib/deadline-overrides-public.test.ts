import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import bundledCalls from "@/data/calls.json";
import { universities } from "@/data/universities";
import type { CallRow } from "./deadlines";
import { parseDeadlineSource } from "./deadlines-sync";
import { ensureDeadlinesSchema, replaceDeadlines, resetDeadlinesStoreForTest, type DeadlinesD1, type DeadlinesD1Statement } from "./deadlines-store";
import { applyDeadlineOverrides, overrideToCallRow, type PublicDeadlineOverride } from "./deadline-overrides-public";
import { bundledFallbackProvenance, resolveDeadlineProvenance } from "./deadline-provenance";

const getLiveCallData = vi.fn();
const getRuntimeDb = vi.fn();
vi.mock("./aws-sync", () => ({ getLiveCallData: (...a: unknown[]) => getLiveCallData(...a) }));
vi.mock("./d1-runtime", () => ({ getRuntimeDb: () => getRuntimeDb(), setRuntimeDb: () => {} }));

const bundled = bundledCalls as CallRow[];

function override(partial: Partial<PublicDeadlineOverride> & Pick<PublicDeadlineOverride, "id" | "university_slug" | "call_name">): PublicDeadlineOverride {
  return { level: "All", open_date: "", close_date: "", fee: "", portal_url: "", status: "Open", hidden: 0, ...partial };
}

const source: CallRow[] = [
  { id: "padova__1st-call__a", university_slug: "padova", university_name: "University of Padua", call_name: "1st Call", level: "All", open_date: "2026-12-01", close_date: "2027-01-10", fee: "€30", portal_url: "https://apply.unipd.it/", notes: null },
  { id: "padova__2nd-call__b", university_slug: "padova", university_name: "University of Padua", call_name: "2nd Call", level: "All", open_date: "2027-02-01", close_date: "2027-03-10", fee: "€30", portal_url: "https://apply.unipd.it/", notes: null },
  { id: "pisa__1st-call__c", university_slug: "pisa", university_name: "University of Pisa", call_name: "1st Call", level: "All", open_date: "2026-11-01", close_date: "2027-01-20", fee: "Free", portal_url: "https://apply.unipi.it/", notes: null },
];

describe("override mapping", () => {
  it("keeps admin-only fields out of the public row", () => {
    const row = overrideToCallRow({ ...override({ id: "ov-1", university_slug: "padova", call_name: "1st Call", close_date: "2027-01-31" }), notes: "internal: staff note", updated_at: 1765000000000 } as PublicDeadlineOverride);
    expect(row).not.toHaveProperty("updated_at");
    expect(row.notes).toBeNull();
    expect(JSON.stringify(row)).not.toContain("staff note");
    expect(row).toMatchObject({ university_name: "University of Padua", close_date: "2027-01-31", source_url: null, hidden: false });
  });

  it("maps the admin's Closed status and the hidden flag", () => {
    expect(overrideToCallRow(override({ id: "x", university_slug: "pisa", call_name: "1st Call", status: "Closed" })).status).toBe("closed");
    expect(overrideToCallRow(override({ id: "x", university_slug: "pisa", call_name: "1st Call", status: "Open" })).status).toBeNull();
    expect(overrideToCallRow(override({ id: "x", university_slug: "pisa", call_name: "1st Call", hidden: 1 })).hidden).toBe(true);
  });
});

describe("applying overrides", () => {
  it("an override replaces the round it matches, once, and the change shows", () => {
    const out = applyDeadlineOverrides(source, [override({ id: "ov-1", university_slug: "padova", call_name: "1st Call", close_date: "2027-01-31", fee: "€40" })]);
    expect(out).toHaveLength(3);
    const padova = out.filter((c) => c.university_slug === "padova" && c.call_name === "1st Call");
    expect(padova).toHaveLength(1);
    expect(padova[0]).toMatchObject({ close_date: "2027-01-31", fee: "€40", open_date: "2026-12-01", portal_url: "https://apply.unipd.it/" });
  });

  it("an override with a source id replaces exactly that round", () => {
    const out = applyDeadlineOverrides(source, [override({ id: "pisa__1st-call__c", university_slug: "pisa", call_name: "1st Call", status: "Closed" })]);
    expect(out).toHaveLength(3);
    expect(out.find((c) => c.id === "pisa__1st-call__c")?.status).toBe("closed");
  });

  it("a new round appears once", () => {
    const extra = override({ id: "ov-2", university_slug: "pisa", call_name: "Extraordinary Call", open_date: "2027-04-01", close_date: "2027-04-30" });
    const out = applyDeadlineOverrides(source, [extra, extra]);
    expect(out.filter((c) => c.id === "ov-2")).toHaveLength(1);
    expect(out).toHaveLength(4);
  });

  it("hidden overrides remove the matched round; a hidden override that matches nothing has no effect", () => {
    const out = applyDeadlineOverrides(source, [
      override({ id: "ov-3", university_slug: "padova", call_name: "2nd Call", hidden: 1 }),
      override({ id: "ov-4", university_slug: "pisa", call_name: "No Such Call", hidden: 1 }),
    ]);
    expect(out.map((c) => c.id)).toEqual(["padova__1st-call__a", "pisa__1st-call__c"]);
    expect(out.some((c) => c.hidden)).toBe(false);
  });

  it("removing every override restores the original rows exactly", () => {
    expect(applyDeadlineOverrides(source, [])).toBe(source);
    expect(source[0]).toMatchObject({ close_date: "2027-01-10", fee: "€30" });
  });

  it("existing rule: a different level does not match, so the override is added rather than replacing", () => {
    // The admin form saves level "Bachelor & Master"; synced rows say "All". Documented, not changed.
    const out = applyDeadlineOverrides(source, [override({ id: "ov-5", university_slug: "padova", call_name: "1st Call", level: "Bachelor & Master", close_date: "2027-01-31" })]);
    expect(out).toHaveLength(4);
    expect(out.find((c) => c.id === "padova__1st-call__a")?.close_date).toBe("2027-01-10");
  });

  it("bundled rows with overrides applied are still reported as the fallback copy", () => {
    const withOverride = applyDeadlineOverrides(bundled, [override({ id: "ov-6", university_slug: "pisa", call_name: "Extraordinary Call", close_date: "2027-04-30" })]);
    expect(resolveDeadlineProvenance(bundledFallbackProvenance(), withOverride)?.mode).toBe("bundled_fallback");
    expect(resolveDeadlineProvenance(bundledFallbackProvenance(), source)).toBeNull();
  });
});

/** In-memory SQLite behind the D1 interface. */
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

/** The admin system's table, exactly as admin-cms.ts creates it. */
const ADMIN_OVERRIDES_TABLE = `CREATE TABLE IF NOT EXISTS deadline_overrides (
      id TEXT PRIMARY KEY,
      university_slug TEXT NOT NULL,
      call_name TEXT NOT NULL,
      level TEXT NOT NULL DEFAULT '',
      open_date TEXT NOT NULL DEFAULT '',
      close_date TEXT NOT NULL DEFAULT '',
      fee TEXT NOT NULL DEFAULT '',
      portal_url TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'Open',
      notes TEXT NOT NULL DEFAULT '',
      hidden INTEGER NOT NULL DEFAULT 0,
      updated_at INTEGER NOT NULL
    )`;

const SECRET_NOTE = "internal-staff-note-do-not-publish";

function insertOverride(db: ReturnType<typeof createSqliteD1>, o: Partial<PublicDeadlineOverride> & { id: string; university_slug: string; call_name: string }, updatedAt: number) {
  db.raw
    .prepare("INSERT INTO deadline_overrides (id, university_slug, call_name, level, open_date, close_date, fee, portal_url, status, notes, hidden, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)")
    .run(o.id, o.university_slug, o.call_name, o.level ?? "All", o.open_date ?? "", o.close_date ?? "", o.fee ?? "", o.portal_url ?? "", o.status ?? "Open", SECRET_NOTE, o.hidden ? 1 : 0, updatedAt);
}

describe("loadDeadlineFeed: one effective dataset for every public page", () => {
  const twenty = universities.slice(0, 22);
  const table = `<table class="uni-dir-table"><tbody>${twenty
    .map((u, i) => `<tr><td>${i + 1}</td><td>${u.name}</td><td><a href="https://example.edu/${u.slug}">Open</a></td><td>&mdash;</td><td>30</td><td>IELTS B2</td><td>01-Dec-2026</td><td>20-Jan-2027</td><td>1st Call</td><td>Open</td></tr>`)
    .join("")}</tbody></table>`;

  async function seededDb() {
    const db = createSqliteD1();
    await ensureDeadlinesSchema(db);
    await replaceDeadlines(db, parseDeadlineSource(table, new Date("2026-12-01T06:00:00Z")).records, "2026-12-01T06:00:00.000Z", { universities: 22, calls: 22 });
    return db;
  }

  beforeEach(() => {
    resetDeadlinesStoreForTest();
    getLiveCallData.mockReset();
    getRuntimeDb.mockReset();
  });
  afterEach(() => vi.restoreAllMocks());

  it("applies stored overrides to synced rows, without exposing admin fields", async () => {
    const db = await seededDb();
    db.raw.exec(ADMIN_OVERRIDES_TABLE);
    const [first, second] = twenty;
    insertOverride(db, { id: "ov-close", university_slug: first!.slug, call_name: "1st Call", close_date: "2027-02-15", fee: "€45" }, 1);
    insertOverride(db, { id: "ov-hide", university_slug: second!.slug, call_name: "1st Call", hidden: 1 }, 2);
    insertOverride(db, { id: "ov-new", university_slug: first!.slug, call_name: "Extraordinary Call", open_date: "2027-03-01", close_date: "2027-03-31" }, 3);
    getRuntimeDb.mockReturnValue(db);

    const { loadDeadlineFeed } = await import("./calls");
    const feed = await loadDeadlineFeed();
    expect(feed.provenance.mode).toBe("database");
    expect(feed.calls).toHaveLength(22); // 22 - 1 hidden + 1 new
    const firstCalls = feed.calls.filter((c) => c.university_name === first!.name);
    expect(firstCalls.map((c) => c.call_name).sort()).toEqual(["1st Call", "Extraordinary Call"]);
    expect(firstCalls.find((c) => c.call_name === "1st Call")).toMatchObject({ close_date: "2027-02-15", fee: "€45", open_date: "2026-12-01" });
    expect(feed.calls.some((c) => c.university_name === second!.name)).toBe(false);
    const json = JSON.stringify(feed);
    expect(json).not.toContain(SECRET_NOTE);
    expect(json).not.toContain("updated_at");

    // Deleting the overrides restores the source rows.
    db.raw.exec("DELETE FROM deadline_overrides");
    const restored = await loadDeadlineFeed();
    expect(restored.calls).toHaveLength(22);
    expect(restored.calls.find((c) => c.university_name === first!.name)).toMatchObject({ close_date: "2027-01-20", fee: "€30" });
    expect(restored.calls.some((c) => c.university_name === second!.name)).toBe(true);
  });

  it("serves the source rows unchanged when the overrides table does not exist", async () => {
    const db = await seededDb();
    getRuntimeDb.mockReturnValue(db);
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const { loadDeadlineFeed } = await import("./calls");
    const feed = await loadDeadlineFeed();
    expect(feed.calls).toHaveLength(22);
    expect(feed.provenance.mode).toBe("database");
  });

  it("without D1 keeps the existing fallback: bundled rows, no overrides, fallback provenance", async () => {
    getRuntimeDb.mockReturnValue(null);
    getLiveCallData.mockResolvedValue({ calls: bundled, fetchedAt: null, source: "snapshot", count: bundled.length });
    const { loadDeadlineFeed } = await import("./calls");
    const feed = await loadDeadlineFeed();
    expect(feed.calls).toBe(bundled);
    expect(feed.provenance.mode).toBe("bundled_fallback");
  });

  it("the homepage and /deadlines read the same feed", () => {
    const read = (f: string) => fs.readFileSync(path.join(process.cwd(), "src", f), "utf8");
    const calls = read("lib/calls.ts");
    // listCalls (behind callsQuery) and the provenance both come from loadDeadlineFeed.
    expect(calls).toMatch(/listCalls = createServerFn[\s\S]*?\(await loadDeadlineFeed\(\)\)\.calls/);
    expect(calls).toMatch(/queryKey: \["calls"\][\s\S]*?await listCalls\(\)/);
    for (const route of ["routes/index.tsx", "routes/deadlines.tsx"]) {
      expect(read(route)).toMatch(/import \{ callsQuery, deadlineProvenanceQuery \} from "@\/lib\/calls"/);
    }
  });
});
