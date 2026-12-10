import fs from "node:fs";
import path from "node:path";
import rawCityLife from "@/data/city-life.json";
import rawScholarships from "@/data/scholarships.json";
import { bySlug, universities } from "@/data/universities";
import {
  buildCityDirectory,
  buildRegionDirectory,
  filterCityDirectory,
  resolveUniversityRouteSlug,
} from "@/lib/cities-regions";
import { buildCanonicalUrl, PRODUCTION_ORIGIN } from "@/lib/seo";

describe("Task 11B.2B Cities & Regions Data Architecture & Regressions", () => {
  it("derives unique cities and real university counts directly from universities.json", () => {
    const cityEntries = buildCityDirectory();
    const expectedUniqueCities = new Set(universities.map((u) => u.city));

    expect(cityEntries.length).toBe(expectedUniqueCities.size);
    const totalMappedUniversities = cityEntries.reduce((sum, entry) => sum + entry.universityCount, 0);
    expect(totalMappedUniversities).toBe(universities.length);

    for (const entry of cityEntries) {
      expect(entry.universityCount).toBe(entry.universities.length);
      for (const uni of entry.universities) {
        expect(uni.city).toBe(entry.city);
        const resolved = resolveUniversityRouteSlug(uni.slug);
        expect(bySlug(resolved)).toBeDefined();
      }
    }
  });

  it("attaches city-life profiles only where city-life.json exists and leaves uncovered cities null", () => {
    const cityEntries = buildCityDirectory();
    const coveredSet = new Set(
      (rawCityLife as Array<{ city: string }>).map((c) => c.city.trim().toLowerCase()),
    );

    const coveredEntries = cityEntries.filter((c) => c.hasProfile);
    const uncoveredEntries = cityEntries.filter((c) => !c.hasProfile);

    expect(coveredEntries.length).toBe(coveredSet.size);
    expect(uncoveredEntries.length).toBe(cityEntries.length - coveredSet.size);

    for (const entry of coveredEntries) {
      expect(coveredSet.has(entry.city.trim().toLowerCase())).toBe(true);
      expect(entry.profile).not.toBeNull();
    }
    for (const entry of uncoveredEntries) {
      expect(entry.profile).toBeNull();
    }
  });

  it("filters cities by search query, region, and profile availability", () => {
    const all = buildCityDirectory();
    const milan = filterCityDirectory(all, { query: "Milan" });
    expect(milan.some((c) => c.city === "Milan")).toBe(true);

    const profileOnly = filterCityDirectory(all, { profileOnly: true });
    expect(profileOnly).toHaveLength((rawCityLife as unknown[]).length);

    const empty = filterCityDirectory(all, { query: "zzznonexistentcity999" });
    expect(empty).toHaveLength(0);
  });

  it("derives regions and preserves all regional DSU agencies without dropping multi-agency regions", () => {
    const regionEntries = buildRegionDirectory();
    const expectedRegions = new Set(universities.map((u) => u.region));
    expect(regionEntries.length).toBe(expectedRegions.size);

    const totalUnis = regionEntries.reduce((sum, r) => sum + r.universityCount, 0);
    expect(totalUnis).toBe(universities.length);

    for (const entry of regionEntries) {
      const expectedAgencies = (rawScholarships as Array<{ region?: string; agency?: string }>).filter(
        (s) => s.region?.trim().toLowerCase() === entry.region.trim().toLowerCase() && s.agency,
      );
      expect(entry.agencies).toHaveLength(expectedAgencies.length);
    }
  });

  it("uses canonical /universities/$slug links, production origin it.alii.uk, and no unsupported financial claims", () => {
    const routesDir = path.resolve(import.meta.dirname, "..", "routes");
    const citiesSrc = fs.readFileSync(path.join(routesDir, "cities.tsx"), "utf8");
    const regionsSrc = fs.readFileSync(path.join(routesDir, "regions.tsx"), "utf8");

    expect(PRODUCTION_ORIGIN).toBe("https://it.alii.uk");
    expect(buildCanonicalUrl("/cities")).toBe("https://it.alii.uk/cities");
    expect(buildCanonicalUrl("/regions")).toBe("https://it.alii.uk/regions");

    for (const src of [citiesSrc, regionsSrc]) {
      expect(src).toContain("/universities/$slug");
      expect(src).not.toMatch(/to=["']\/blog\/\$slug["']/);
      expect(src).not.toContain("https://alii.uk");
      expect(src).not.toContain('rel: "canonical"');
      expect(src).not.toContain("€8,500");
      expect(src).not.toContain("€7,400");
      expect(src).not.toContain("€7,800");
    }
    expect(citiesSrc).not.toContain("€650–950");
    expect(citiesSrc).not.toContain("rent_range");
    expect(regionsSrc).toContain("Agency listed · Official details not yet verified");
    expect(regionsSrc).not.toContain("Official source linked");
  });

  it("validates every scholarships.json agency maps cleanly to a university region without duplicates", () => {
    const regionEntries = buildRegionDirectory();
    const regionMap = new Map(regionEntries.map((r) => [r.region.toLowerCase(), r]));
    const seenAgencies = new Set<string>();

    for (const row of rawScholarships as Array<{
      region?: string;
      agency?: string;
      verification_status?: string;
      official_url?: string | null;
    }>) {
      expect(row.region).toBeTruthy();
      expect(row.agency).toBeTruthy();
      expect(regionMap.has(row.region!.trim().toLowerCase())).toBe(true);
      expect(seenAgencies.has(row.agency!)).toBe(false);
      seenAgencies.add(row.agency!);
      expect(row.verification_status).toBe("unverified");
    }

    const lombardy = regionMap.get("lombardy");
    const sicily = regionMap.get("sicily");
    expect(lombardy?.agencies.map((a) => a.agency)).toEqual(["EDiSU Pavia", "DSU PoliMi"]);
    expect(sicily?.agencies.map((a) => a.agency)).toEqual([
      "ERSU Catania",
      "ERSU Palermo",
      "ERSU Messina",
    ]);
  });

  it("verifies city-life.json profiles map to real cities and include official Italian public/transit sources", () => {
    const citySet = new Set(universities.map((u) => u.city.toLowerCase()));
    for (const entry of rawCityLife as Array<{
      city: string;
      sources?: string[];
      transit?: { operator_url?: string };
      agenzia_entrate?: { url?: string };
      questura?: { url?: string };
    }>) {
      expect(citySet.has(entry.city.toLowerCase())).toBe(true);
      expect(entry.sources?.length).toBeGreaterThanOrEqual(3);
      expect(entry.transit?.operator_url).toMatch(/^https:\/\//);
      expect(entry.agenzia_entrate?.url).toContain("agenziaentrate.gov.it");
      expect(entry.questura?.url).toContain("questure.poliziadistato.it");
    }
  });
});
