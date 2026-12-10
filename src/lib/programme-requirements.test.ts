import { describe, expect, it } from "vitest";
import { publishedRequirement, requirementsForProgrammes } from "./programme-requirements";

describe("source-backed programme requirements", () => {
  it("keeps unpublished band minima unknown rather than inferring them from IELTS overall", () => {
    const reach = requirementsForProgrammes("pavia", "master").find((r) => r.source_url.includes("174-reach"));
    expect(reach?.ielts).toContain("5.5");
    expect(reach?.ielts_nblt).toBeNull();
    expect(publishedRequirement(reach?.ielts_nblt ?? null)).toContain("Not captured");
  });
  it("keeps degree levels and universities separate", () => {
    const bachelors = requirementsForProgrammes("macerata", "bachelor");
    expect(bachelors).toHaveLength(1);
    expect(bachelors[0]?.programme).toBe("International, European and Comparative Legal Studies");
    expect(requirementsForProgrammes("unknown", "master")).toEqual([]);
  });
  it("preserves country-specific GPA scope", () => {
    const reach = requirementsForProgrammes("pavia", "master").find((r) => r.source_url.includes("174-reach"));
    expect(reach?.gpa).toContain("India");
    expect(reach?.gpa).toContain("Pakistan");
    expect(reach?.gpa).toContain("2,65 out of 4");
  });
});