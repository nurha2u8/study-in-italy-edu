import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import fallbackCalls from "@/data/calls.json";
import { parseFee, type CallRow } from "./deadlines";
import { normalizeFee, parseDeadlineSource } from "./deadlines-sync";

/**
 * The bundled snapshot is what /, /deadlines and the blog show when D1 is empty and the live
 * source cannot be read. It must stay reconciled with the source, never reintroduce a round the
 * source dropped, and store fees the same way the sync does.
 *
 * Removed on purpose: `call-aws-6`, Marche Polytechnic University 4th Call (1–31 Jul 2026).
 * The live source (abroadwithshariar.com/italian-university-list/, checked 14 Dec 2026) lists
 * only Marche's 1st, 2nd and 3rd calls and 83 rounds in total; the older table fixture below
 * still contains it. Do not restore it just to make counts match.
 */
const REMOVED_ROUNDS = [{ id: "call-aws-6", university_name: "Marche Polytechnic University", call: "4th call" }] as const;
const RECONCILED_ROUND_COUNT = 83;

const calls = fallbackCalls as CallRow[];
const key = (name: string | null | undefined, call: string | null | undefined, open: string | null, close: string | null) =>
  [String(name ?? "").toLowerCase(), String(call ?? "").toLowerCase(), open ?? "", close ?? ""].join("|");

describe("bundled deadline fallback (src/data/calls.json)", () => {
  it("holds the reconciled 83 rounds with unique ids", () => {
    expect(calls).toHaveLength(RECONCILED_ROUND_COUNT);
    expect(new Set(calls.map((c) => c.id)).size).toBe(calls.length);
  });

  it("does not reintroduce a round the source removed", () => {
    for (const removed of REMOVED_ROUNDS) {
      expect(calls.some((c) => c.id === removed.id)).toBe(false);
      expect(
        calls.some((c) => c.university_name === removed.university_name && String(c.call_name).toLowerCase() === removed.call)
      ).toBe(false);
    }
  });

  it("matches the source table round for round, except the documented removal", () => {
    const html = fs.readFileSync(path.join(process.cwd(), "src", "lib", "fixtures", "shariar-uni-table.html"), "utf8");
    const source = parseDeadlineSource(html).records;
    const sourceKeys = new Map(source.map((r) => [key(r.university_name, r.call_label, r.open_date, r.close_date), r]));
    for (const c of calls) {
      const match = sourceKeys.get(key(c.university_name, c.call_name, c.open_date, c.close_date));
      expect(match, `${c.id} ${c.university_name} ${c.call_name}`).toBeDefined();
      // Fees are stored exactly as the sync stores them.
      expect(c.fee, c.id).toBe(match!.application_fee);
    }
    const fallbackKeys = new Set(calls.map((c) => key(c.university_name, c.call_name, c.open_date, c.close_date)));
    const onlyInSource = source.filter((r) => !fallbackKeys.has(key(r.university_name, r.call_label, r.open_date, r.close_date)));
    expect(onlyInSource.map((r) => `${r.university_name}|${r.call_label}`)).toEqual(
      REMOVED_ROUNDS.map((r) => `${r.university_name}|${r.call}`)
    );
  });

  it("stores normalised fees, so a no-fee round never shows as €0", () => {
    for (const c of calls) {
      expect(c.fee === null || c.fee === "Free" || /^€\d+$/.test(String(c.fee)), `${c.id}: ${String(c.fee)}`).toBe(true);
      expect(c.fee).toBe(c.fee === null ? null : normalizeFee(String(c.fee).replace(/^€/, "")));
      expect(parseFee(c.fee).label).not.toBe("€0");
      expect(c.notes ?? "").not.toMatch(/Fee: €0+\b/);
    }
    expect(calls.filter((c) => c.fee === "Free").length).toBeGreaterThan(0);
  });
});
