import rawCityLife from "@/data/city-life.json";
import rawScholarships from "@/data/scholarships.json";
import { byCity, byRegion, bySlug, type University } from "@/data/universities";
import { resolveCanonicalUniversitySlug } from "@/lib/deadlines";

export interface CityLifeProfile {
  city: string;
  transit?: {
    operator?: string;
    operator_url?: string;
    student_pass?: string;
    how_to_get?: string;
  };
  agenzia_entrate?: {
    office?: string;
    url?: string;
  };
  questura?: {
    address?: string;
    url?: string;
  };
  part_time_jobs?: {
    legal_hours?: string;
    work_permit_info?: string;
  };
  trc_permesso?: {
    legal_deadline?: string;
    kit_location?: string;
  };
  sources?: string[];
}

export interface CityDirectoryEntry {
  city: string;
  region: string;
  universities: University[];
  universityCount: number;
  profile: CityLifeProfile | null;
  hasProfile: boolean;
}

export interface RegionAgencySummary {
  agency: string;
  officialUrl: string | null;
  verificationStatus: string;
  academicYear: string | null;
}

export interface RegionDirectoryEntry {
  region: string;
  universities: University[];
  universityCount: number;
  cities: string[];
  cityCount: number;
  agencies: RegionAgencySummary[];
}

const cityLifeList = rawCityLife as CityLifeProfile[];
const scholarshipList = rawScholarships as Array<{
  region?: string;
  agency?: string;
  official_url?: string;
  verification_status?: string;
  academic_year?: string | null;
}>;

/**
 * Resolve a university slug to its canonical universities.json slug when available.
 */
export function resolveUniversityRouteSlug(slug: string): string {
  const resolved = resolveCanonicalUniversitySlug(slug);
  return bySlug(resolved) ? resolved : slug;
}

/**
 * Build the complete city directory derived from universities.json and city-life.json.
 * Missing city profiles remain null (never fabricated).
 */
export function buildCityDirectory(): CityDirectoryEntry[] {
  const profileByCity = new Map<string, CityLifeProfile>();
  for (const entry of cityLifeList) {
    if (entry.city) {
      profileByCity.set(entry.city.trim().toLowerCase(), entry);
    }
  }

  return byCity().map(([city, list]) => {
    const profile = profileByCity.get(city.trim().toLowerCase()) ?? null;
    const sortedUnis = [...list].sort((a, b) => a.name.localeCompare(b.name));
    return {
      city,
      region: sortedUnis[0]?.region ?? "",
      universities: sortedUnis,
      universityCount: sortedUnis.length,
      profile,
      hasProfile: profile !== null,
    };
  });
}

/**
 * Filter city entries by text query, region, and optional profile-availability flag.
 */
export function filterCityDirectory(
  entries: CityDirectoryEntry[],
  options: { query?: string; region?: string; profileOnly?: boolean },
): CityDirectoryEntry[] {
  const q = (options.query ?? "").trim().toLowerCase();
  const region = options.region ?? "all";
  const profileOnly = Boolean(options.profileOnly);

  return entries.filter((entry) => {
    if (region !== "all" && entry.region !== region) {
      return false;
    }
    if (profileOnly && !entry.hasProfile) {
      return false;
    }
    if (!q) {
      return true;
    }
    if (entry.city.toLowerCase().includes(q) || entry.region.toLowerCase().includes(q)) {
      return true;
    }
    return entry.universities.some(
      (u) => u.name.toLowerCase().includes(q) || u.slug.toLowerCase().includes(q),
    );
  });
}

/**
 * Build the complete region directory derived from universities.json and scholarships.json.
 * Preserves all regional DSU agencies (including multi-agency regions like Lombardy and Sicily).
 */
export function buildRegionDirectory(): RegionDirectoryEntry[] {
  return byRegion().map(([region, list]) => {
    const sortedUnis = [...list].sort((a, b) => a.name.localeCompare(b.name));
    const cities = [...new Set(sortedUnis.map((u) => u.city))].sort((a, b) => a.localeCompare(b));
    const agencies: RegionAgencySummary[] = scholarshipList
      .filter((s) => s.region?.trim().toLowerCase() === region.trim().toLowerCase() && s.agency)
      .map((s) => ({
        agency: s.agency!,
        officialUrl: s.official_url ?? null,
        verificationStatus: s.verification_status ?? "unverified",
        academicYear: s.academic_year ?? null,
      }));

    return {
      region,
      universities: sortedUnis,
      universityCount: sortedUnis.length,
      cities,
      cityCount: cities.length,
      agencies,
    };
  });
}
