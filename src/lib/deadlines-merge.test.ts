import { describe, expect, it } from "vitest";
import type { CallRow } from "./deadlines";
import { mergeDeadlineOverrides } from "./deadlines-merge";

const row = (changes: Partial<CallRow> = {}): CallRow => ({
  id: "source-1", university_slug: "bologna", university_name: "University of Bologna",
  call_name: "Computer Science", level: "Master", open_date: "2026-01-01", close_date: "2026-03-01",
  fee: "€30", portal_url: "https://example.test/apply", notes: null, ...changes,
});

describe("manual deadline precedence", () => {
  it("applies an admin correction despite a different generated ID and corrected date", () => {
    const result = mergeDeadlineOverrides([row()], [row({ id: "cms-manual", call_name: "computer science", close_date: "2026-03-12", fee: "€40", notes: "Admin override", open_date: null, portal_url: null })]);
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ id: "cms-manual", close_date: "2026-03-12", fee: "€40", notes: "Admin override", open_date: "2026-01-01", portal_url: "https://example.test/apply" });
  });

  it("selects only the matching deadline when the same programme has separate rounds", () => {
    const result = mergeDeadlineOverrides([row(), row({ id: "source-2", close_date: "2026-05-01" })], [row({ id: "cms-manual", close_date: "2026-05-01", notes: "Admin override" })]);
    expect(result).toHaveLength(2);
    expect(result.map((call) => call.id)).toEqual(["source-1", "cms-manual"]);
    expect(result[0]?.notes).toBeNull();
  });

  it("preserves named rounds and does not guess between ambiguous same-name rounds", () => {
    const named = mergeDeadlineOverrides([row({ call_name: "Computer Science Round 1" }), row({ id: "source-2", call_name: "Computer Science Round 2" })], [row({ id: "cms-manual", call_name: "Computer Science Round 2", close_date: "2026-05-01" })]);
    expect(named.map((call) => call.id)).toEqual(["source-1", "cms-manual"]);
    const ambiguous = mergeDeadlineOverrides([row(), row({ id: "source-2", close_date: "2026-05-01" })], [row({ id: "cms-manual", close_date: "2026-04-01" })]);
    expect(ambiguous).toHaveLength(3);
  });

  it("honors exact record identity while keeping different degree levels separate", () => {
    expect(mergeDeadlineOverrides([row()], [row({ call_name: "Corrected title" })])[0]?.call_name).toBe("Corrected title");
    expect(mergeDeadlineOverrides([row()], [row({ id: "cms-manual", level: "Bachelor" })])).toHaveLength(2);
  });
});
