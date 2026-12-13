import { describe, expect, it } from "vitest";
import { classifyDeadline } from "@/lib/deadlines";
import fallbackScholarships from "@/data/scholarships.json";
import {
  getNormalizedFallbackScholarships,
  mergeScholarshipSources,
  normalizeScholarshipRow,
  portalKey,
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

/** Shape of the 24 rows in the live regional_scholarships table (UUID ids, not schol-N). */
const db = (id: string, region: string, agency: string, slugs: string[], portal: string | null): ScholarshipRow => ({
  id,
  agency,
  region,
  university_slugs: slugs,
  portal_url: portal,
  open_date: "2027-06-15",
  close_date: "2027-08-31",
  notes: null,
});

const DB_ROWS: ScholarshipRow[] = [
  db("u1", "Abruzzo", "ADSU L'Aquila / Teramo", ["laquila", "teramo"], "https://www.adsuaq.it/"),
  db("u2", "Apulia", "ADISU Puglia", ["bari", "poliba", "foggia"], "https://www.adisupuglia.it/"),
  db("u3", "Basilicata", "ARDSU Basilicata", ["basilicata"], "https://portale.unibas.it/"),
  db("u4", "Calabria", "UniCal Right to Study Centre", ["calabria"], "https://www.unical.it/"),
  db("u5", "Campania", "ADISURC", ["federico-ii", "parthenope", "campania"], "https://www.adisurc.it/"),
  db("u6", "Emilia-Romagna", "ER.GO", ["bologna", "modena", "parma", "ferrara"], "https://www.er-go.it/"),
  db("u7", "Friuli-Venezia Giulia", "ARDIS FVG", ["trieste"], "https://www.ardis.fvg.it/"),
  db("u8", "Lazio", "DiSCo Lazio", ["sapienza", "tor-vergata", "roma-tre", "cassino", "tuscia"], "https://www.laziodisco.it/"),
  db("u9", "Liguria", "ALiSEO", ["genoa"], "https://www.aliseo.liguria.it/"),
  db("u10", "Lombardy", "EDiSU Pavia", ["pavia"], "https://www.edisu.pv.it/"),
  db("u11", "Lombardy", "University DSU offices", ["milan", "milano-bicocca", "polimi", "bergamo", "brescia", "insubria"], null),
  db("u12", "Marche", "ERDIS Marche", ["marche", "macerata", "camerino"], "https://www.erdis.it/"),
  db("u13", "Piedmont", "EDISU Piemonte", ["turin", "polito", "upo"], "https://www.edisu.piemonte.it/"),
  db("u14", "Sardinia", "ERSU Sassari", ["sassari"], "https://www.ersusassari.it/"),
  db("u15", "Sicily", "ERSU Catania", ["catania"], "https://www.ersucatania.it/"),
  db("u16", "Sicily", "ERSU Messina", ["messina"], "https://www.ersumessina.it/"),
  db("u17", "Sicily", "ERSU Palermo", ["palermo"], "https://www.ersupalermo.it/"),
  db("u18", "Trentino-Alto Adige", "Opera Universitaria Trento", ["trento"], "https://www.operauni.tn.it/"),
  db("u19", "Trentino-Alto Adige", "Province of Bolzano – Study grants", ["bolzano"], "https://www.provincia.bz.it/"),
  db("u20", "Tuscany", "DSU Toscana", ["pisa", "siena", "florence"], "https://www.dsu.toscana.it/"),
  db("u21", "Umbria", "ADiSU Umbria", ["perugia"], "https://www.adisu.umbria.it/"),
  db("u22", "Veneto", "ESU Padova", ["padova"], "https://www.esu.pd.it/"),
  db("u23", "Veneto", "ESU Venezia", ["ca-foscari"], "https://www.esuvenezia.it/"),
  db("u24", "Veneto", "ESU Verona", ["verona"], "https://www.dsu.univr.it/"),
];

describe("merging database rows with the bundled directory", () => {
  it("lists each agency once: renamed or split agencies are not added back from the bundle", () => {
    const merged = mergeScholarshipSources(DB_ROWS);
    expect(merged).toHaveLength(24);
    const names = merged.map((r) => r.agency);
    for (const dup of ["ESU", "ADSU", "ARDIS", "ADISU RC", "ERSU Cagliari", "DSU PoliMi", "Opera Universitaria", "DSU Calabria", "DSU Basilicata"]) {
      expect(names).not.toContain(dup);
    }
    expect(merged.every((r) => r.source_kind === "supabase")).toBe(true);
  });

  it("loses no university the bundle covered", () => {
    const merged = mergeScholarshipSources(DB_ROWS);
    const covered = new Set(merged.flatMap((r) => r.university_slugs));
    const bundled = new Set((fallbackScholarships as ScholarshipRow[]).flatMap((r) => r.university_slugs));
    for (const slug of bundled) expect(covered.has(slug)).toBe(true);
  });

  it("still adds a bundled agency whose universities the database does not cover", () => {
    const withoutCalabria = DB_ROWS.filter((r) => r.region !== "Calabria");
    const merged = mergeScholarshipSources(withoutCalabria);
    const calabria = merged.find((r) => r.region === "Calabria");
    expect(calabria?.agency).toBe("DSU Calabria");
    expect(calabria?.source_kind).toBe("fallback");
  });

  it("carries a portal check date only when the database links the very page that was checked", () => {
    const merged = mergeScholarshipSources(DB_ROWS);
    const by = (agency: string) => merged.find((r) => r.agency === agency)!;
    expect(by("ER.GO").verified_at).toBe("2026-12-10");
    expect(by("ERDIS Marche").verified_at).toBe("2026-12-10"); // erdis.it vs www.erdis.it
    expect(by("ESU Padova").verified_at).toBeNull(); // bundle checked a different ESU page
    expect(by("ERSU Sassari").verified_at).toBeNull(); // bundle checked /it/
    expect(by("DiSCo Lazio").verified_at).toBeNull(); // the bundle's own check failed
    expect(by("ER.GO").portal_url).toBe("https://www.er-go.it/");
    expect(merged.filter((r) => r.verified_at)).toHaveLength(11);
    // Display names come from the database, not from the matched bundled row.
    expect(by("ADISU Puglia").agency_name).toBe("ADISU Puglia");
    expect(by("UniCal Right to Study Centre").agency_name).toBe("UniCal Right to Study Centre");
    expect(merged.map((r) => r.agency_name)).toEqual(merged.map((r) => r.agency));
    for (const row of merged) {
      expect(row.application_start).toBeNull();
      expect(row.application_end).toBeNull();
    }
  });

  it("compares portal links by host and path", () => {
    expect(portalKey("https://www.erdis.it/")).toBe(portalKey("https://erdis.it"));
    expect(portalKey("https://ersusassari.it/it/")).not.toBe(portalKey("https://www.ersusassari.it/"));
    expect(portalKey(null)).toBeNull();
    expect(portalKey("not a url")).toBeNull();
  });
});
