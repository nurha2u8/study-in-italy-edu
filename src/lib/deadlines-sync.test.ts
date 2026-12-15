import { describe, it, expect, beforeEach } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import {
  checkedOnFromFetch,
  degreeLevelFor,
  normalizeCallLabel,
  normalizeFee,
  parseDeadlineSource,
  parseSourceDate,
  syncDeadlinesFromSource,
  MIN_UNIVERSITIES_FOR_SYNC,
} from "./deadlines-sync";
import {
  readDeadlinesSnapshot,
  resetDeadlinesStoreForTest,
  rowToCallRow,
  type DeadlinesD1,
  type DeadlinesD1Statement,
} from "./deadlines-store";

const FIXTURE = fs.readFileSync(path.join(process.cwd(), "src", "lib", "fixtures", "shariar-uni-table.html"), "utf8");
const NOW = new Date("2026-12-01T06:00:00Z"); // 12:00 in Dhaka on 1 Dec 2026

function tableOf(rows: string): string {
  return `<table class="display nowrap uni-dir-table"><tbody>${rows}</tbody></table>`;
}

function row(cells: {
  uni: string;
  apply?: string;
  fee?: string;
  cert?: string;
  open?: string;
  deadline?: string;
  call?: string;
}): string {
  const link = cells.apply ? `<a href="${cells.apply}" target="_blank">Open</a>` : "&mdash;";
  return `<tr><td>1</td><td>${cells.uni}</td><td>${link}</td><td>&mdash;</td><td>${cells.fee ?? "30"}</td><td>${cells.cert ?? "IELTS B2"}</td><td>${cells.open ?? "&mdash;"}</td><td>${cells.deadline ?? "&mdash;"}</td><td>${cells.call ?? "1st Call"}</td><td>Open</td></tr>`;
}

describe("parsing the live source table", () => {
  const parsed = parseDeadlineSource(FIXTURE, NOW);

  it("keeps every call row, with 57 distinct universities including sub-faculties", () => {
    expect(parsed.records).toHaveLength(84);
    expect(parsed.universityCount).toBe(57);
  });

  it("gives every call a unique deterministic id", () => {
    const ids = parsed.records.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.every((id) => /^[a-z0-9-]+__[a-z0-9-]+__.+$/.test(id))).toBe(true);
  });

  it("keeps all calls of a university instead of overwriting them", () => {
    const macerata = parsed.records.filter((r) => r.university_name === "University of Macerata");
    expect(macerata).toHaveLength(6);
    expect(macerata.map((r) => r.call_label).sort()).toEqual([
      "1st call", "2nd call", "3rd call", "4th call", "5th call", "6th call",
    ]);
    expect(new Set(macerata.map((r) => r.id)).size).toBe(6);
  });

  it("preserves sub-faculty names with decoded entities", () => {
    const names = parsed.records.map((r) => r.university_name);
    expect(names).toContain("Politecnico di Milano (Architecture & Design)");
    expect(names).toContain("Ca' Foscari University of Venice");
  });

  it("maps the Venice call onto the site's existing slug", () => {
    const venice = parsed.records.find((r) => r.university_name === "Ca' Foscari University of Venice")!;
    expect(venice.university_slug).toBe("venice-ca-foscari");
    expect(venice.open_date).toBe("2025-12-17");
    expect(venice.close_date).toBe("2026-01-14");
    expect(venice.raw_date_text).toBe("17-Dec-2025 → 14-Jan-2026");
    expect(venice.source_url).toBe("https://abroadwithshariar.com/italian-university-list/");
    expect(venice.portal_url).toBe("https://apply.unive.it/");
  });

  it("stores TBA deadlines as null with an honest raw text", () => {
    const tba = parsed.records.find((r) => r.close_date === null && r.open_date !== null && r.open_date < "2026-12-01")!;
    expect(tba.raw_date_text).toMatch(/ → TBA$/);
    expect(tba.status).toBe("tba");
  });

  it("derives the moi flag and the english requirement from the certificate column", () => {
    const moi = parsed.records.find((r) => r.english_requirement === "MOI / IELTS B2")!;
    expect(moi.moi_accepted).toBe(true);
    const ielts = parsed.records.find((r) => r.english_requirement === "IELTS B2")!;
    expect(ielts.moi_accepted).toBe(false);
  });

  it("returns nothing when the table is absent", () => {
    expect(parseDeadlineSource("<html><body>no table</body></html>", NOW)).toEqual({ records: [], universityCount: 0 });
  });
});

describe("date parsing", () => {
  it("normalises source dates to ISO", () => {
    expect(parseSourceDate("17-Dec-2025")).toBe("2025-12-17");
    expect(parseSourceDate("3 Apr 2026")).toBe("2026-04-03");
    expect(parseSourceDate("2027-01-09")).toBe("2027-01-09");
  });

  it("returns null for TBA and unrecognised input rather than guessing", () => {
    expect(parseSourceDate("—")).toBeNull();
    expect(parseSourceDate("")).toBeNull();
    expect(parseSourceDate("sometime in spring")).toBeNull();
    expect(parseSourceDate("31-Foo-2026")).toBeNull();
  });
});

describe("fee and call-label normalisation", () => {
  it("treats zero fees as Free and keeps other amounts in euros", () => {
    expect(normalizeFee("00")).toBe("Free");
    expect(normalizeFee("0")).toBe("Free");
    expect(normalizeFee("30")).toBe("€30");
    expect(normalizeFee("—")).toBeNull();
    expect(normalizeFee("")).toBeNull();
  });

  it("lowercases call labels so ids stay stable", () => {
    expect(normalizeCallLabel("2nd Call")).toBe("2nd call");
    expect(normalizeCallLabel("")).toBe("1st call");
  });

  it("infers degree level from the programme wording, else All", () => {
    expect(degreeLevelFor("University of Turin (Bachelor)")).toBe("Bachelor's");
    expect(degreeLevelFor("University of Turin (Masters)")).toBe("Master's");
    expect(degreeLevelFor("University of Tor Vergata (MSc Biotechnology)")).toBe("Master's");
    expect(degreeLevelFor("University of Padua")).toBe("All");
  });
});

describe("status from dates, evaluated at parse time", () => {
  function statusOf(open: string, deadline: string): string {
    const html = tableOf(row({ uni: "Test Uni", open, deadline }));
    return parseDeadlineSource(html, NOW).records[0]!.status;
  }

  it("classifies open, closing soon, upcoming, closed and unknown deadlines", () => {
    expect(statusOf("01-Nov-2026", "31-Dec-2026")).toBe("open");
    expect(statusOf("01-Nov-2026", "10-Dec-2026")).toBe("closing_soon");
    expect(statusOf("01-Feb-2027", "01-Mar-2027")).toBe("upcoming");
    expect(statusOf("01-Oct-2026", "20-Nov-2026")).toBe("closed");
    expect(statusOf("01-Oct-2026", "—")).toBe("tba");
  });

  it("ignores the source's stale Status column entirely", () => {
    const html = tableOf(row({ uni: "Test Uni", open: "01-Oct-2026", deadline: "20-Nov-2026" })).replace(
      "<td>Open</td></tr>",
      "<td>Upcoming</td></tr>",
    );
    expect(parseDeadlineSource(html, NOW).records[0]!.status).toBe("closed");
  });
});

describe("safe sync engine", () => {
  beforeEach(() => resetDeadlinesStoreForTest());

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

  const fetchWith = (body: string, status = 200): typeof fetch =>
    (async () => new Response(body, { status, headers: { "content-type": "text/html" } })) as unknown as typeof fetch;
  const fetchFailing: typeof fetch = (async () => {
    throw new TypeError("network down");
  }) as unknown as typeof fetch;

  function storedCount(db: ReturnType<typeof createSqliteD1>): number {
    return Number((db.raw.prepare("SELECT COUNT(*) AS n FROM university_deadlines").get() as { n: number }).n);
  }

  it("stores every parsed call and logs a successful sync", async () => {
    const db = createSqliteD1();
    const outcome = await syncDeadlinesFromSource(db, { fetchImpl: fetchWith(FIXTURE), now: NOW });
    expect(outcome).toMatchObject({ ok: true, universities: 57, calls: 84 });
    expect(storedCount(db)).toBe(84);
    const snapshot = await readDeadlinesSnapshot(db);
    expect(snapshot.lastSuccess).toMatchObject({ status: "ok", universities_count: 57, calls_count: 84 });
  });

  it("keeps the last good dataset when the upstream request fails", async () => {
    const db = createSqliteD1();
    await syncDeadlinesFromSource(db, { fetchImpl: fetchWith(FIXTURE), now: NOW });

    const outcome = await syncDeadlinesFromSource(db, { fetchImpl: fetchFailing, now: new Date("2026-12-02T06:00:00Z") });
    expect(outcome).toMatchObject({ ok: false, reason: "fetch_failed" });
    expect(storedCount(db)).toBe(84);

    const snapshot = await readDeadlinesSnapshot(db);
    expect(snapshot.lastAttempt).toMatchObject({ status: "error" });
    expect(snapshot.lastSuccess?.calls_count).toBe(84);
  });

  it("treats an HTTP error from the source as a failed fetch", async () => {
    const db = createSqliteD1();
    await syncDeadlinesFromSource(db, { fetchImpl: fetchWith(FIXTURE), now: NOW });
    const outcome = await syncDeadlinesFromSource(db, { fetchImpl: fetchWith("down", 503), now: NOW });
    expect(outcome).toMatchObject({ ok: false, reason: "fetch_failed" });
    expect(storedCount(db)).toBe(84);
  });

  it("refuses a parse that finds fewer than the minimum universities", async () => {
    const db = createSqliteD1();
    await syncDeadlinesFromSource(db, { fetchImpl: fetchWith(FIXTURE), now: NOW });

    const sparse = tableOf(
      Array.from({ length: MIN_UNIVERSITIES_FOR_SYNC - 1 }, (_, i) => row({ uni: `Uni ${i}`, open: "01-Oct-2026" })).join(""),
    );
    const outcome = await syncDeadlinesFromSource(db, { fetchImpl: fetchWith(sparse), now: NOW });
    expect(outcome).toMatchObject({ ok: false, reason: "parse_guard_failed", universities: MIN_UNIVERSITIES_FOR_SYNC - 1 });
    expect(storedCount(db)).toBe(84);
    expect((await readDeadlinesSnapshot(db)).lastAttempt?.status).toBe("error");
  });

  it("removes a call that disappeared from the source, but only after a good parse", async () => {
    const db = createSqliteD1();
    await syncDeadlinesFromSource(db, { fetchImpl: fetchWith(FIXTURE), now: NOW });

    const withoutUdine = FIXTURE.replace(/<tr>(?:(?!<\/tr>)[\s\S])*?University of Udine(?:(?!<\/tr>)[\s\S])*?<\/tr>/, "");
    const outcome = await syncDeadlinesFromSource(db, {
      fetchImpl: fetchWith(withoutUdine),
      now: new Date("2026-12-02T06:00:00Z"),
    });
    expect(outcome).toMatchObject({ ok: true, calls: 83 });
    expect(storedCount(db)).toBe(83);
    const udine = db.raw.prepare("SELECT COUNT(*) AS n FROM university_deadlines WHERE university_name = 'University of Udine'").get() as { n: number };
    expect(Number(udine.n)).toBe(0);
  });

  it("re-running the same good sync is idempotent", async () => {
    const db = createSqliteD1();
    await syncDeadlinesFromSource(db, { fetchImpl: fetchWith(FIXTURE), now: NOW });
    await syncDeadlinesFromSource(db, { fetchImpl: fetchWith(FIXTURE), now: NOW });
    expect(storedCount(db)).toBe(84);
  });
});

describe("live status at read time", () => {
  it("recomputes status and countdown for the same stored row on a later day", () => {
    const stored = {
      id: "x__1st-call",
      university_slug: "x",
      university_name: "X University",
      call_label: "1st call",
      degree_level: "Master's",
      open_date: "2026-11-01",
      close_date: "2026-12-10",
      raw_date_text: "01-Nov-2026 → 10-Dec-2026",
      application_fee: "€30",
      english_requirement: "IELTS B2",
      moi_accepted: 0,
      status: "open",
      source_url: "https://abroadwithshariar.com/italian-university-list/",
      portal_url: null,
      updated_at: "2026-12-01T00:00:00.000Z",
    };
    expect(rowToCallRow(stored, NOW)).toMatchObject({ status: "closing_soon", days_left: 9, call_name: "1st Call" });
    expect(rowToCallRow(stored, new Date("2026-12-20T06:00:00Z"))).toMatchObject({ status: "closed", days_left: -10 });
  });
});

describe("checkedOnFromFetch", () => {
  it("keeps the UTC calendar date of the real fetch time", () => {
    expect(checkedOnFromFetch("2026-12-14T19:36:00.000Z")).toBe("2026-12-14");
    expect(checkedOnFromFetch("2026-12-15T00:00:01.000Z")).toBe("2026-12-15");
  });

  it("returns null instead of a made-up date when the fetch time is missing or invalid", () => {
    expect(checkedOnFromFetch(null)).toBeNull();
    expect(checkedOnFromFetch(undefined)).toBeNull();
    expect(checkedOnFromFetch("")).toBeNull();
    expect(checkedOnFromFetch("yesterday")).toBeNull();
  });
});
