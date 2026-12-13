import { createServerFn } from "@tanstack/react-start";
import { queryOptions } from "@tanstack/react-query";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import fallbackScholarships from "@/data/scholarships.json";

function publicClient() {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"] || "";
  const url = process.env["SUPABASE_URL"] || "";
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, storage: undefined },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key && key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
        if (key) h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}

export type VerificationStatus = "officially_verified" | "historical" | "unverified";
export type ScholarshipSourceKind = "supabase" | "fallback";

export interface ScholarshipRow {
  id: string;
  agency: string;
  agency_name?: string;
  region: string;
  university_slugs: string[];
  portal_url: string | null;
  open_date: string | null;
  close_date: string | null;
  notes: string | null;
  scholarship_type?: string | null;
  academic_year?: string | null;
  source_url?: string | null;
  verified_at?: string | null;
  verification_status?: VerificationStatus;
  application_start?: string | null;
  application_end?: string | null;
  source_kind?: ScholarshipSourceKind;
}

export interface ScholarshipFeedResult {
  rows: ScholarshipRow[];
  sourceKind: ScholarshipSourceKind;
  supabaseConfigured: boolean;
}

const fallbackById = new Map(
  (fallbackScholarships as ScholarshipRow[]).map((row) => [row.id, row])
);

/** Host (without www) + path (without trailing slash), so equivalent portal links compare equal. */
export function portalKey(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    return `${u.host.replace(/^www\./, "").toLowerCase()}${u.pathname.replace(/\/+$/, "")}`;
  } catch {
    return null;
  }
}

/**
 * The bundled row describing the same agency page as a database row: same region and the
 * same portal URL. Only then does the bundled portal check apply to the database row.
 */
export function findFallbackForDbRow(
  raw: ScholarshipRow,
  fallbackRows: readonly ScholarshipRow[] = fallbackScholarships as ScholarshipRow[]
): ScholarshipRow | undefined {
  const key = portalKey(raw.portal_url);
  if (!key) return undefined;
  return fallbackRows.find((fb) => fb.region === raw.region && portalKey(fb.portal_url) === key);
}

/**
 * Database rows are authoritative. A bundled row is added only when it names an agency the
 * database does not have AND covers at least one university that no database row in the
 * same region covers, so a renamed or split agency (e.g. "ESU" vs "ESU Padova") is not listed twice.
 */
export function mergeScholarshipSources(
  dbRows: readonly ScholarshipRow[],
  fallbackRows: readonly ScholarshipRow[] = fallbackScholarships as ScholarshipRow[]
): ScholarshipRow[] {
  // The database row keeps its own name; a URL-matched bundled row only lends its portal check.
  const merged = dbRows.map((row) =>
    normalizeScholarshipRow(
      { ...row, agency_name: row.agency_name ?? row.agency },
      "supabase",
      fallbackById.get(row.id) ?? findFallbackForDbRow(row, fallbackRows)
    )
  );
  const dbAgencies = new Set(dbRows.map((d) => d.agency.toLowerCase()));
  const coveredByRegion = new Map<string, Set<string>>();
  for (const row of dbRows) {
    const set = coveredByRegion.get(row.region) ?? new Set<string>();
    for (const slug of row.university_slugs ?? []) set.add(slug);
    coveredByRegion.set(row.region, set);
  }
  for (const fb of fallbackRows) {
    if (dbAgencies.has(fb.agency.toLowerCase())) continue;
    const covered = coveredByRegion.get(fb.region);
    const addsCoverage = fb.university_slugs.some((slug) => !covered?.has(slug));
    if (addsCoverage) merged.push(normalizeScholarshipRow(fb, "fallback"));
  }
  return merged;
}

export function normalizeScholarshipRow(
  raw: ScholarshipRow,
  sourceKind: ScholarshipSourceKind = "fallback",
  fb: ScholarshipRow | undefined = fallbackById.get(raw.id)
): ScholarshipRow {
  const verificationStatus: VerificationStatus =
    raw.verification_status === "officially_verified" || raw.verification_status === "historical"
      ? raw.verification_status
      : fb?.verification_status === "officially_verified" || fb?.verification_status === "historical"
        ? fb.verification_status
        : "unverified";
  const academicYear = raw.academic_year ?? fb?.academic_year ?? null;
  const isVerifiedCall = verificationStatus === "officially_verified" && Boolean(academicYear);

  return {
    ...raw,
    agency_name: raw.agency_name ?? fb?.agency_name ?? raw.agency,
    scholarship_type: raw.scholarship_type ?? fb?.scholarship_type ?? "Regional DSU",
    academic_year: academicYear,
    source_url: raw.source_url ?? fb?.source_url ?? raw.portal_url ?? null,
    verified_at: raw.verified_at ?? fb?.verified_at ?? null,
    verification_status: verificationStatus,
    // Never surface unverified template dates as confirmed active call deadlines.
    application_start: isVerifiedCall ? (raw.application_start ?? raw.open_date ?? null) : null,
    application_end: isVerifiedCall ? (raw.application_end ?? raw.close_date ?? null) : null,
    source_kind: sourceKind,
  };
}

export function getNormalizedFallbackScholarships(): ScholarshipRow[] {
  return (fallbackScholarships as ScholarshipRow[]).map((row) =>
    normalizeScholarshipRow(row, "fallback")
  );
}

export interface ReviewRow {
  id: string;
  name: string;
  country: string | null;
  rating: number;
  comment: string;
  created_at: string;
}

export const listScholarshipsWithMeta = createServerFn({ method: "GET" }).handler(
  async (): Promise<ScholarshipFeedResult> => {
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
    const url = process.env["SUPABASE_URL"];
    const supabaseConfigured = Boolean(key && url);
    if (!supabaseConfigured) {
      return {
        rows: getNormalizedFallbackScholarships(),
        sourceKind: "fallback",
        supabaseConfigured: false,
      };
    }

    try {
      const { data, error } = await publicClient()
        .from("regional_scholarships")
        .select("id,agency,region,university_slugs,portal_url,open_date,close_date,notes");
      if (error || !data || data.length === 0) {
        return {
          rows: getNormalizedFallbackScholarships(),
          sourceKind: "fallback",
          supabaseConfigured: true,
        };
      }

      const merged = mergeScholarshipSources(data as ScholarshipRow[]);
      return {
        rows: merged,
        sourceKind: "supabase",
        supabaseConfigured: true,
      };
    } catch (err) {
      console.error("Failed to execute listScholarships:", err);
      return {
        rows: getNormalizedFallbackScholarships(),
        sourceKind: "fallback",
        supabaseConfigured: true,
      };
    }
  }
);

export const listScholarships = createServerFn({ method: "GET" }).handler(async () => {
  const result = await listScholarshipsWithMeta();
  return result.rows;
});

export const listReviews = createServerFn({ method: "GET" }).handler(async (): Promise<ReviewRow[]> => {
  // Only reviews a staff member approved are ever returned; pending and rejected stay private.
  const { listApprovedReviews, publicReviewsTable } = await import("./reviews-public");
  return listApprovedReviews(publicReviewsTable());
});

export const scholarshipsFeedQuery = queryOptions({
  queryKey: ["scholarships-feed"],
  queryFn: async (): Promise<ScholarshipFeedResult> => {
    try {
      const res = await listScholarshipsWithMeta();
      if (res && res.rows && res.rows.length > 0) return res;
      return {
        rows: getNormalizedFallbackScholarships(),
        sourceKind: "fallback",
        supabaseConfigured: false,
      };
    } catch (err) {
      console.warn("scholarshipsFeedQuery: listScholarshipsWithMeta failed, using fallback:", err);
      return {
        rows: getNormalizedFallbackScholarships(),
        sourceKind: "fallback",
        supabaseConfigured: false,
      };
    }
  },
  staleTime: 1000 * 60 * 15,
  gcTime: 1000 * 60 * 60,
});

export const scholarshipsQuery = queryOptions({
  queryKey: ["scholarships"],
  queryFn: async () => {
    try {
      const res = await listScholarships();
      return res && res.length > 0 ? res : getNormalizedFallbackScholarships();
    } catch (err) {
      console.warn("scholarshipsQuery: listScholarships failed, using fallback:", err);
      return getNormalizedFallbackScholarships();
    }
  },
  staleTime: 1000 * 60 * 15,
  gcTime: 1000 * 60 * 60,
});

export const reviewsQuery = queryOptions({
  queryKey: ["reviews"],
  queryFn: async () => {
    try {
      return await listReviews();
    } catch (err) {
      console.warn("reviewsQuery: listReviews failed, returning empty:", err);
      return [] as ReviewRow[];
    }
  },
  staleTime: 1000 * 60 * 10,
  gcTime: 1000 * 60 * 30,
});
