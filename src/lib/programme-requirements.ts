import rows from "@/data/programme-requirements.json";

export type ProgrammeRequirement = {
  slug: string;
  level: "bachelor" | "master";
  programme: string;
  source_url: string;
  checked_on: string;
  gpa: string | null;
  ielts: string | null;
  ielts_nblt: string | null;
  other_english: string | null;
  tests: string | null;
  notes: string | null;
};

export const programmeRequirements = rows as ProgrammeRequirement[];
export function requirementsForProgrammes(slug: string, level: ProgrammeRequirement["level"]) {
  return programmeRequirements.filter((r) => r.slug === slug && r.level === level);
}

// Missing values remain unknown; university-wide figures must never fill these gaps.
export function publishedRequirement(value: string | null) {
  return value ?? "Not captured on this programme page — check the official requirements and linked tables.";
}