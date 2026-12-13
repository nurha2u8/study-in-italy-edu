import { describe, expect, it } from "vitest";
import { universities } from "@/data/universities";
import { isVerified } from "@/lib/match.functions";
import { getSubjectIntelligence } from "@/data/subject-details";
import {
  buildCourseCatalogue,
  countUniversities,
  facetCounts,
  filterCourses,
  filterUniversities,
  groupProgrammeTitles,
  hasMapLocation,
  isProgrammeListVerified,
  italyPartOf,
  normaliseSearch,
  subjectAreaOf,
  summariseSubjectAreas,
  universityAreas,
} from "@/lib/discovery";

const catalogue = buildCourseCatalogue();

describe("course catalogue", () => {
  it("has one entry per university, level and listed programme, with no duplicates", () => {
    const expected = universities.reduce(
      (n, u) => n + new Set(u.bachelors).size + new Set(u.masters).size + new Set(u.phd ?? []).size,
      0,
    );
    expect(catalogue.length).toBe(expected);
    expect(new Set(catalogue.map((c) => c.id)).size).toBe(catalogue.length);
  });

  it("uses the same verification rule as the server matcher", () => {
    for (const u of universities) expect(isProgrammeListVerified(u)).toBe(isVerified(u));
  });

  it("points every course at the university's own official page", () => {
    for (const c of catalogue) {
      const u = universities.find((x) => x.slug === c.slug)!;
      expect(c.officialUrl).toBe(u.source_url || u.website);
    }
  });

  it("combines filters and counts facets against the other active filters", () => {
    const masters = filterCourses(catalogue, { level: "master" });
    expect(masters.every((c) => c.level === "master")).toBe(true);
    const combined = filterCourses(catalogue, { level: "master", q: "computer", region: "Lombardy" });
    expect(combined.length).toBeGreaterThan(0);
    expect(combined.every((c) => c.level === "master" && c.region === "Lombardy" && /computer/i.test(c.programme + c.university))).toBe(true);
    const byLevel = facetCounts(catalogue, { level: "master", region: "Lombardy" }, "level", (c) => c.level);
    expect(byLevel.get("master")).toBe(filterCourses(catalogue, { level: "master", region: "Lombardy" }).length);
    expect(byLevel.get("bachelor")).toBe(filterCourses(catalogue, { level: "bachelor", region: "Lombardy" }).length);
  });

  it("returns nothing for a query that matches no course", () => {
    expect(filterCourses(catalogue, { q: "zzqx-no-such-course" })).toEqual([]);
  });

  it("ignores accents and case in search", () => {
    expect(normaliseSearch("Università di Padova")).toBe("universita di padova");
  });
});

describe("subject areas", () => {
  it("does not read 'sustainability' as artificial intelligence", () => {
    expect(subjectAreaOf("Environmental Sustainability and Education")).not.toBe("ai-robotics");
    expect(subjectAreaOf("Artificial Intelligence")).toBe("ai-robotics");
    expect(subjectAreaOf("AI and Robotics")).toBe("ai-robotics");
    expect(subjectAreaOf("Bioinformatics for Computational Genomics")).toBe("biomedical-biotech");
    expect(subjectAreaOf("Computer Engineering")).toBe("computer-science");
    expect(getSubjectIntelligence("Management for Sustainable Firms", "Master").clusterId).toBe("business-management");
  });

  it("summarises only real listings: every course is counted in exactly one area", () => {
    const areas = summariseSubjectAreas(catalogue);
    expect(areas.reduce((n, a) => n + a.listings, 0)).toBe(catalogue.length);
    for (const a of areas) {
      expect(a.byLevel.bachelor + a.byLevel.master + a.byLevel.phd).toBe(a.listings);
      expect(a.universities).toBe(countUniversities(catalogue.filter((c) => c.area === a.id)));
    }
  });

  it("groups programme titles with the universities that list them", () => {
    const rows = groupProgrammeTitles(catalogue.filter((c) => c.area === "computer-science"));
    for (const r of rows) {
      for (const slug of r.slugs) {
        expect(catalogue.some((c) => c.slug === slug && c.programme === r.programme && c.level === r.level)).toBe(true);
      }
    }
  });
});

describe("universities and the map", () => {
  it("places every region in the data in one part of Italy", () => {
    for (const u of universities) expect(italyPartOf(u.region)).not.toBeNull();
  });

  it("filters universities by part, area and search", () => {
    const north = filterUniversities(universities, { part: "north" });
    expect(north.length).toBeGreaterThan(0);
    expect(north.every((u) => italyPartOf(u.region) === "north")).toBe(true);
    const cs = filterUniversities(universities, { area: "computer-science" });
    expect(cs.every((u) => universityAreas(u).has("computer-science"))).toBe(true);
    expect(filterUniversities(universities, { q: "padua" }).map((u) => u.slug)).toContain("padova");
  });

  it("only treats real coordinates inside Italy as a map location", () => {
    expect(hasMapLocation({ lat: 45.4, lng: 11.9 })).toBe(true);
    expect(hasMapLocation({ lat: Number.NaN, lng: 11.9 })).toBe(false);
    expect(hasMapLocation({ lat: 0, lng: 0 })).toBe(false);
    expect(hasMapLocation({ lat: undefined, lng: undefined } as unknown as { lat: number; lng: number })).toBe(false);
  });

  it("currently has a verified location for every bundled university", () => {
    expect(universities.filter((u) => !hasMapLocation(u)).map((u) => u.slug)).toEqual([]);
  });
});
