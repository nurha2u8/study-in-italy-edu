/**
 * Shared, pure helpers for the discovery pages (/universities, /finder, /subjects, /map).
 * Everything here is derived from the bundled university records in src/data/universities.json;
 * nothing is invented, ranked or estimated.
 */
import { universities as allUniversities, type University } from "@/data/universities";
import { matchSubjectClusterId } from "@/data/subject-details";

export type CourseLevel = "bachelor" | "master" | "phd";

export const LEVELS: { id: CourseLevel; label: string; short: string }[] = [
  { id: "bachelor", label: "Bachelor's", short: "Bachelor" },
  { id: "master", label: "Master's", short: "Master" },
  { id: "phd", label: "PhD", short: "PhD" },
];

export function levelLabel(level: CourseLevel): string {
  return LEVELS.find((l) => l.id === level)?.label ?? level;
}

export function parseLevel(value: unknown): CourseLevel | "" {
  if (typeof value !== "string") return "";
  const v = value.toLowerCase();
  if (v.startsWith("bach")) return "bachelor";
  if (v.startsWith("mast")) return "master";
  if (v.startsWith("phd")) return "phd";
  return "";
}

/** Study areas, in display order. Ids match the cluster ids in src/data/subject-details.ts. */
export const SUBJECT_AREAS: { id: string; label: string }[] = [
  { id: "computer-science", label: "Computer science & software" },
  { id: "ai-robotics", label: "AI, robotics & automation" },
  { id: "data-science", label: "Data science & analytics" },
  { id: "cybersecurity", label: "Cybersecurity" },
  { id: "electrical-electronics", label: "Electrical, electronic & telecoms" },
  { id: "mechanical-aerospace", label: "Mechanical, automotive & aerospace" },
  { id: "civil-environmental", label: "Civil & environmental engineering" },
  { id: "architecture-design", label: "Architecture & design" },
  { id: "physics-math", label: "Physics & mathematics" },
  { id: "biomedical-biotech", label: "Biomedical & biotechnology" },
  { id: "medicine-pharmacy", label: "Medicine, pharmacy & health" },
  { id: "food-agriculture", label: "Food & agriculture" },
  { id: "economics-finance", label: "Economics & finance" },
  { id: "business-management", label: "Business & management" },
  { id: "international-relations", label: "International relations & policy" },
  { id: "general-studies", label: "Other fields" },
];

export function subjectAreaLabel(id: string): string {
  return SUBJECT_AREAS.find((a) => a.id === id)?.label ?? "";
}

export function isSubjectArea(id: unknown): id is string {
  return typeof id === "string" && SUBJECT_AREAS.some((a) => a.id === id);
}

export function subjectAreaOf(programme: string): string {
  return matchSubjectClusterId(programme);
}

/** Parts of Italy used for the regional quick filter. Every region in the data falls in exactly one. */
export const ITALY_PARTS: { id: "north" | "centre" | "south"; label: string; regions: string[] }[] = [
  {
    id: "north",
    label: "North",
    regions: [
      "Lombardy",
      "Piedmont",
      "Veneto",
      "Emilia-Romagna",
      "Liguria",
      "Friuli-Venezia Giulia",
      "Trentino-South Tyrol",
      "Trentino-Alto Adige",
      "Aosta Valley",
    ],
  },
  { id: "centre", label: "Centre", regions: ["Tuscany", "Lazio", "Marche", "Umbria"] },
  {
    id: "south",
    label: "South & islands",
    regions: ["Abruzzo", "Molise", "Campania", "Apulia", "Basilicata", "Calabria", "Sicily", "Sardinia"],
  },
];
export type ItalyPart = (typeof ITALY_PARTS)[number]["id"];

export function isItalyPart(value: unknown): value is ItalyPart {
  return value === "north" || value === "centre" || value === "south";
}

export function italyPartOf(region: string): ItalyPart | null {
  return ITALY_PARTS.find((p) => p.regions.includes(region))?.id ?? null;
}

/** Lower-case and strip accents so "Università" matches "universita". */
export function normaliseSearch(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}

function matchesQuery(haystack: string, query: string): boolean {
  const q = normaliseSearch(query);
  if (!q) return true;
  const h = normaliseSearch(haystack);
  if (h.includes(q)) return true;
  const terms = q.split(/\s+/).filter((t) => t.length > 1);
  return terms.length > 1 && terms.every((t) => h.includes(t));
}

/** Same rule as isVerified() in src/lib/match.functions.ts (kept here so client code avoids server imports). */
export function isProgrammeListVerified(u: Pick<University, "verified">): boolean {
  return !!u.verified && !/not (yet )?verified/i.test(u.verified);
}

/** Uses a university's coordinates only when both are real numbers inside Italy's bounding box. */
export function hasMapLocation(u: Pick<University, "lat" | "lng">): boolean {
  const { lat, lng } = u as { lat: unknown; lng: unknown };
  return (
    typeof lat === "number" &&
    typeof lng === "number" &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= 35 &&
    lat <= 47.5 &&
    lng >= 6 &&
    lng <= 19
  );
}

export interface CourseEntry {
  id: string;
  programme: string;
  level: CourseLevel;
  area: string;
  slug: string;
  university: string;
  city: string;
  region: string;
  listVerified: boolean;
  verifiedNote: string | null;
  officialUrl: string;
}

const LEVEL_KEYS: [CourseLevel, "bachelors" | "masters" | "phd"][] = [
  ["bachelor", "bachelors"],
  ["master", "masters"],
  ["phd", "phd"],
];

export function buildCourseCatalogue(list: University[] = allUniversities): CourseEntry[] {
  const out: CourseEntry[] = [];
  for (const u of list) {
    const verified = isProgrammeListVerified(u);
    for (const [level, key] of LEVEL_KEYS) {
      const seen = new Set<string>();
      for (const programme of u[key] ?? []) {
        if (!programme || seen.has(programme)) continue;
        seen.add(programme);
        out.push({
          id: `${u.slug}|${level}|${programme}`,
          programme,
          level,
          area: subjectAreaOf(programme),
          slug: u.slug,
          university: u.name,
          city: u.city,
          region: u.region,
          listVerified: verified,
          verifiedNote: u.verified ?? null,
          officialUrl: u.source_url || u.website,
        });
      }
    }
  }
  return out;
}

export interface CourseFilters {
  q?: string;
  level?: CourseLevel | "";
  area?: string;
  region?: string;
  city?: string;
  verifiedOnly?: boolean;
}

export function filterCourses(catalogue: CourseEntry[], f: CourseFilters): CourseEntry[] {
  return catalogue.filter((c) => {
    if (f.level && c.level !== f.level) return false;
    if (f.area && c.area !== f.area) return false;
    if (f.region && c.region !== f.region) return false;
    if (f.city && c.city !== f.city) return false;
    if (f.verifiedOnly && !c.listVerified) return false;
    if (f.q && !matchesQuery(`${c.programme} ${c.university} ${c.city} ${c.region}`, f.q)) return false;
    return true;
  });
}

/** Counts per value of one facet, computed with every other active filter applied. */
export function facetCounts<K extends keyof CourseFilters>(
  catalogue: CourseEntry[],
  filters: CourseFilters,
  facet: K,
  valueOf: (c: CourseEntry) => string,
): Map<string, number> {
  const rest = { ...filters, [facet]: facet === "verifiedOnly" ? false : "" } as CourseFilters;
  const counts = new Map<string, number>();
  for (const c of filterCourses(catalogue, rest)) {
    const v = valueOf(c);
    counts.set(v, (counts.get(v) ?? 0) + 1);
  }
  return counts;
}

export function countUniversities(entries: { slug: string }[]): number {
  return new Set(entries.map((e) => e.slug)).size;
}

/** Subject areas a university offers at least one listed programme in. */
export function universityAreas(u: University): Set<string> {
  const areas = new Set<string>();
  for (const [, key] of LEVEL_KEYS) for (const p of u[key] ?? []) areas.add(subjectAreaOf(p));
  return areas;
}

export interface UniversityFilters {
  q?: string;
  part?: ItalyPart | "";
  region?: string;
  city?: string;
  area?: string;
}

export function filterUniversities(list: University[], f: UniversityFilters): University[] {
  return list.filter((u) => {
    if (f.part && italyPartOf(u.region) !== f.part) return false;
    if (f.region && u.region !== f.region) return false;
    if (f.city && u.city !== f.city) return false;
    if (f.area && !universityAreas(u).has(f.area)) return false;
    if (f.q) {
      const text = [u.name, u.slug, u.city, u.region, ...(u.bachelors ?? []), ...(u.masters ?? []), ...(u.phd ?? [])].join(" ");
      if (!matchesQuery(text, f.q)) return false;
    }
    return true;
  });
}

export interface SubjectAreaSummary {
  id: string;
  label: string;
  /** Distinct programme titles across all levels. */
  titles: number;
  /** Programme listings (a title offered at two universities counts twice). */
  listings: number;
  universities: number;
  byLevel: Record<CourseLevel, number>;
}

export function summariseSubjectAreas(catalogue: CourseEntry[]): SubjectAreaSummary[] {
  return SUBJECT_AREAS.map(({ id, label }) => {
    const entries = catalogue.filter((c) => c.area === id);
    const byLevel: Record<CourseLevel, number> = { bachelor: 0, master: 0, phd: 0 };
    for (const e of entries) byLevel[e.level]++;
    return {
      id,
      label,
      titles: new Set(entries.map((e) => `${e.level}|${e.programme}`)).size,
      listings: entries.length,
      universities: countUniversities(entries),
      byLevel,
    };
  }).filter((a) => a.listings > 0);
}

/** Distinct programme titles (per level) with the universities that list them. */
export function groupProgrammeTitles(entries: CourseEntry[]): { programme: string; level: CourseLevel; slugs: string[] }[] {
  const map = new Map<string, { programme: string; level: CourseLevel; slugs: string[] }>();
  for (const e of entries) {
    const key = `${e.level}|${e.programme}`;
    const row = map.get(key) ?? { programme: e.programme, level: e.level, slugs: [] };
    if (!row.slugs.includes(e.slug)) row.slugs.push(e.slug);
    map.set(key, row);
  }
  return [...map.values()].sort((a, b) => a.programme.localeCompare(b.programme) || a.level.localeCompare(b.level));
}

/** Drops empty values so search params stay short and shareable. */
export function compactSearch<T extends Record<string, unknown>>(obj: T): Partial<T> {
  const out: Partial<T> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v === "" || v === undefined || v === null || v === false) continue;
    (out as Record<string, unknown>)[k] = v;
  }
  return out;
}
