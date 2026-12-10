import { describe, expect, it } from "vitest";
import { classifyDeadline } from "@/lib/deadlines";
import {
  getNormalizedFallbackScholarships,
  normalizeScholarshipRow,
  type ScholarshipRow,
} from "@/lib/scholarships";

describe("scholarships data model and provenance", () => {
  it("loads all 21 regional DSU agencies across 18 regions and 47 universities", () => {
    const rows = getNormalizedFallbackScholarships();
    expect(rows).toHaveLength(21);

    const regions = new Set(rows.map((r) => r.region));
    expect(regions.size).toBe(18);

    const unis = new Set(rows.flatMap((r) => r.university_slugs));
    expect(unis.size).toBe(47);
  });

  it("never treats unverified legacy 2027 dates as confirmed active call deadlines", () => {
    const rows = getNormalizedFallbackScholarships();
    for (const row of rows) {
      expect(row.verification_status).toBe("unverified");
      expect(row.academic_year).toBeNull();
      expect(row.application_start).toBeNull();
      expect(row.application_end).toBeNull();
      expect(row.source_kind).toBe("fallback");
      expect(
        classifyDeadline({
          open_date: row.application_start ?? null,
          close_date: row.application_end ?? null,
        })
      ).toBe("tba");
    }
  });

  it("promotes call dates only when verification_status is officially_verified with an academic_year", () => {
    const verified: ScholarshipRow = {
      id: "schol-test",
      agency: "Test DSU",
      region: "Test Region",
      university_slugs: ["sapienza"],
      portal_url: "https://example.it",
      open_date: "2026-07-01",
      close_date: "2026-09-01",
      notes: null,
      academic_year: "2026/27",
      verification_status: "officially_verified",
    };

    const normalized = normalizeScholarshipRow(verified, "supabase");
    expect(normalized.source_kind).toBe("supabase");
    expect(normalized.application_start).toBe("2026-07-01");
    expect(normalized.application_end).toBe("2026-09-01");
    expect(normalized.scholarship_type).toBe("Regional DSU");
    expect(normalized.agency_name).toBe("Test DSU");
  });

  it("keeps application dates null if officially_verified lacks an academic_year", () => {
    const missingYear: ScholarshipRow = {
      id: "schol-test-2",
      agency: "Test DSU 2",
      region: "Test Region",
      university_slugs: [],
      portal_url: "https://example.it",
      open_date: "2026-07-01",
      close_date: "2026-09-01",
      notes: null,
      academic_year: null,
      verification_status: "officially_verified",
    };

    const normalized = normalizeScholarshipRow(missingYear, "supabase");
    expect(normalized.application_start).toBeNull();
    expect(normalized.application_end).toBeNull();
  });
});
