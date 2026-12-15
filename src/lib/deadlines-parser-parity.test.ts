import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { parseDeadlineSource } from "./deadlines-sync";
import { classifyDeadline, daysLeft, deadlineInstant } from "./deadlines";

/**
 * Parity for the CPU optimisation of the deadline sync (memoised Rome/Dhaka date conversion, early
 * exit once the offset loop converges, entity-decoding fast path). The expected parse was produced
 * by the code at 04247fe, before the change; the date helpers are compared with the original
 * algorithm, re-implemented here without any caching.
 */
const dir = path.join(process.cwd(), "src", "lib", "fixtures");
const FIXTURE = fs.readFileSync(path.join(dir, "shariar-uni-table.html"), "utf8");
const GOLDEN = JSON.parse(fs.readFileSync(path.join(dir, "shariar-uni-table.parsed.json"), "utf8")) as {
  parsed: ReturnType<typeof parseDeadlineSource>;
};
const NOW = new Date("2026-12-14T06:00:00Z");

/** The original deadlineInstant for date-only values: three passes, no memo, no early exit. */
function referenceInstant(value: string, edge: "open" | "close"): number {
  const nextDay = new Date(`${value}T00:00:00Z`).getTime() + (edge === "close" ? 86_400_000 : 0);
  let guess = nextDay;
  const formatter = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Rome", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" });
  for (let i = 0; i < 3; i++) {
    const p = formatter.formatToParts(new Date(guess));
    const n = (type: string) => Number(p.find((part) => part.type === type)?.value);
    guess += nextDay - Date.UTC(n("year"), n("month") - 1, n("day"), n("hour"), n("minute"), n("second"));
  }
  return guess - (edge === "close" ? 1 : 0);
}
function referenceDhakaDay(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date);
  const part = (type: string) => parts.find((p) => p.type === type)?.value || "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}
function referenceDaysLeft(close: string, now: Date): number {
  const instant = referenceInstant(close, "close");
  const result = Math.round((Date.parse(`${close}T00:00:00Z`) - Date.parse(`${referenceDhakaDay(now)}T00:00:00Z`)) / 86_400_000);
  return instant >= now.getTime() ? Math.max(0, result) : result;
}

describe("optimised deadline parse is identical to the previous parser", () => {
  it("produces exactly the same records, order, ids and fields for the source fixture", () => {
    const parsed = parseDeadlineSource(FIXTURE, NOW);
    expect(parsed.records).toHaveLength(84);
    expect(parsed.universityCount).toBe(57);
    expect(parsed).toEqual(GOLDEN.parsed);
  });

  it("gives the same result when parsed again (memoised helpers do not drift)", () => {
    expect(parseDeadlineSource(FIXTURE, NOW)).toEqual(parseDeadlineSource(FIXTURE, NOW));
  });

  it("still decodes entities and keeps rejection behaviour", () => {
    const row = (name: string, close: string) =>
      `<table class="uni-dir-table"><tr><td>1</td><td>${name}</td><td></td><td></td><td>30</td><td>IELTS</td><td>01-Dec-2026</td><td>${close}</td><td>1st Call</td><td></td></tr></table>`;
    expect(parseDeadlineSource(row("Ca&#8217; Foscari &amp; Co", "20-Jan-2027")).records[0]!.university_name).toBe("Ca' Foscari & Co");
    expect(() => parseDeadlineSource(row("University Example", "31-Feb-2027"))).toThrow(/Invalid source date/);
  });
});

describe("memoised date helpers equal the original algorithm", () => {
  it("deadlineInstant matches for every day of 2024–2028, both edges, including DST changes", () => {
    for (let t = Date.UTC(2024, 0, 1); t <= Date.UTC(2028, 11, 31); t += 86_400_000) {
      const day = new Date(t).toISOString().slice(0, 10);
      expect(deadlineInstant(day, "open"), day).toBe(referenceInstant(day, "open"));
      expect(deadlineInstant(day, "close"), day).toBe(referenceInstant(day, "close"));
      // Second call is served from the memo and must not change.
      expect(deadlineInstant(day, "close"), day).toBe(referenceInstant(day, "close"));
    }
  });

  it("rejects invalid values the same way, before and after caching", () => {
    for (const bad of ["2026-02-30", "2026-13-01", "20-Jan-2027", "", "2026-1-01"]) {
      expect(deadlineInstant(bad)).toBeNull();
      expect(deadlineInstant(bad)).toBeNull();
    }
    expect(deadlineInstant("2026-12-20T23:59:00Z")).toBe(Date.parse("2026-12-20T23:59:00Z"));
  });

  it("daysLeft and status agree with the original algorithm around DST and Dhaka midnight", () => {
    const nows = ["2026-03-29T00:30:00Z", "2026-10-25T00:30:00Z", "2026-12-14T17:59:59Z", "2026-12-14T18:00:00Z", "2026-12-14T22:59:59Z", "2027-03-28T01:30:00Z"];
    const closes = ["2026-03-28", "2026-03-29", "2026-10-25", "2026-12-14", "2026-12-15", "2026-12-29", "2027-01-20", "2027-03-28"];
    for (const n of nows) {
      const now = new Date(n);
      for (const close of closes) {
        expect(daysLeft(close, now), `${close} @ ${n}`).toBe(referenceDaysLeft(close, now));
      }
    }
    const golden = GOLDEN.parsed.records;
    for (const r of golden) expect(classifyDeadline({ open_date: r.open_date, close_date: r.close_date }, NOW) === "opening_soon" ? "upcoming" : classifyDeadline({ open_date: r.open_date, close_date: r.close_date }, NOW)).toBe(r.status);
  });
});
