import raw from "./universities.json";

export interface University {
  slug: string;
  name: string;
  city: string;
  region: string;
  lat: number;
  lng: number;
  website: string;
  fee: string;
  english: string;
  cgpa: string;
  bachelors: string[];
  masters: string[];
  phd?: string[];
  source_url?: string;
  verified?: string;
  /** Normalized structured fields for programmatic use */
  normalized?: {
    minCgpa?: number;
    englishRequirementType: "IELTS" | "MOI" | "Proficiency" | "Mixed";
    normalizedFeeEur: number | null; // 0 = free, null = check portal
    phdProgrammes: string[];
  };
}

export const universities = raw as University[];
export const bySlug = (s: string) => universities.find((u) => u.slug === s);

const group = (key: (u: University) => string) => {
  const m = new Map<string, University[]>();
  for (const u of universities) m.set(key(u), [...(m.get(key(u)) ?? []), u]);
  return [...m.entries()].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));
};
export const byCity = () => group((u) => u.city);
export const byRegion = () => group((u) => u.region);

/**
 * Deduplicate programme arrays while preserving order
 */
function dedupe<T>(arr: T[]): T[] {
  const seen = new Set<T>();
  return arr.filter((x) => (seen.has(x) ? false : seen.add(x), true));
}

/**
 * Parse and normalize CGPA requirement to a numeric minimum
 */
function parseMinCgpa(cgpaStr: string): number | undefined {
  if (!cgpaStr) return undefined;
  const s = cgpaStr.toLowerCase().trim();
  if (s.includes("no cgpa") || s.includes("no requirement")) return undefined;
  const match = s.match(/(\d+\.?\d*)/);
  if (match?.[1]) return parseFloat(match[1]);
  return undefined;
}

/**
 * Normalize English requirement type
 */
function parseEnglishType(englishStr: string): "IELTS" | "MOI" | "Proficiency" | "Mixed" {
  if (!englishStr) return "Mixed";
  const s = englishStr.toLowerCase().trim();
  if (s.includes("ielts required") && !s.includes("moi") && !s.includes("proficiency")) return "IELTS";
  if (s.includes("moi") || s.includes("medium of instruction")) return "MOI";
  if (s.includes("proficiency") && !s.includes("ielts")) return "Proficiency";
  return "Mixed";
}

/**
 * Normalize fee to EUR amount (0 = free, null = check portal)
 */
function parseFeeEur(feeStr: string): number | null {
  if (!feeStr) return null;
  const s = feeStr.toLowerCase().trim();
  if (s.includes("no fee") || s === "0" || s === "free") return 0;
  if (s.includes("check portal") || s.includes("check")) return null;
  const match = s.match(/(\d+)/);
  if (match?.[1]) return parseInt(match[1], 10);
  return null;
}

/**
 * Add normalized structured fields to each university
 */
export const universitiesNormalized = universities.map((u) => ({
  ...u,
  bachelors: dedupe(u.bachelors),
  masters: dedupe(u.masters),
  phd: dedupe(u.phd ?? []),
  normalized: {
    minCgpa: parseMinCgpa(u.cgpa),
    englishRequirementType: parseEnglishType(u.english),
    normalizedFeeEur: parseFeeEur(u.fee),
    phdProgrammes: dedupe(u.phd ?? []),
  },
}));

export function allSubjects() {
  const m = new Map<string, { level: "Bachelor" | "Master" | "PhD"; unis: Set<string> }>();
  for (const u of universitiesNormalized) {
    for (const [list, level] of [[u.bachelors, "Bachelor"], [u.masters, "Master"], [u.phd ?? [], "PhD"]] as const)
      for (const s of list) {
        const k = level + "|" + s;
        if (!m.has(k)) m.set(k, { level, unis: new Set() });
        m.get(k)!.unis.add(u.slug);
      }
  }
  return [...m.entries()].map(([k, v]) => ({ name: k.split("|")[1] ?? k, level: v.level, unis: [...v.unis] }));
}

/**
 * Format raw CGPA strings from scraped records into concise, clear student guidance
 */
export function formatCgpaDisplay(cgpa?: string): string {
  if (!cgpa) return "No Minimum Cutoff";
  const s = cgpa.trim();
  const lower = s.toLowerCase();
  if (lower.includes("no cgpa")) return "No Minimum Cutoff";
  if (s.includes("3.3")) return "Min. 3.30 (Eng) / 3.10";
  if (s.includes("3.1")) return "Min. 3.10 / 4.0";
  if (s.includes("3.0")) return "Min. 3.00 / 4.0";
  if (s.includes("2.8")) return "Min. 2.80 / 4.0";
  if (s.includes("2.65")) return "Min. 2.65 / 4.0";
  if (lower.includes("programme-specific") || lower.includes("different")) return "Programme Specific";
  return s;
}

/**
 * Format raw English language certificate requirements into readable badges
 */
export function formatEnglishDisplay(english?: string): string {
  if (!english) return "MOI (Uni) / IELTS 6.0 (Visa)";
  const lower = english.trim().toLowerCase();
  if (lower.includes("ielts required")) return "IELTS Required (Min. B2)";
  if (lower.includes("proficiency") && lower.includes("ielts")) return "MOI for Uni / IELTS for Visa";
  if (lower.includes("proficiency") || lower.includes("moi")) return "MOI for Uni / IELTS 6.0 for Visa";
  if (lower.includes("different")) return "MOI (Uni) / IELTS 6.0 (Visa)";
  return english;
}