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

export interface ScholarshipRow {
  id: string;
  agency: string;
  region: string;
  university_slugs: string[];
  portal_url: string | null;
  open_date: string | null;
  close_date: string | null;
  notes: string | null;
}

export interface ReviewRow {
  id: string;
  name: string;
  country: string | null;
  rating: number;
  comment: string;
  created_at: string;
}

export const listScholarships = createServerFn({ method: "GET" }).handler(async () => {
  try {
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
    const url = process.env["SUPABASE_URL"];
    if (!key || !url) return fallbackScholarships as ScholarshipRow[];
    const { data, error } = await publicClient()
      .from("regional_scholarships")
      .select("id,agency,region,university_slugs,portal_url,open_date,close_date,notes");
    if (error || !data || data.length === 0) {
      return fallbackScholarships as ScholarshipRow[];
    }

    // Merge in any regional agencies from fallbackScholarships not in db
    const dbAgencies = new Set(data.map((d) => d.agency.toLowerCase()));
    const merged = [...data];
    for (const fb of fallbackScholarships as ScholarshipRow[]) {
      if (!dbAgencies.has(fb.agency.toLowerCase())) {
        merged.push(fb);
      }
    }
    return merged as ScholarshipRow[];
  } catch (err) {
    console.error("Failed to execute listScholarships:", err);
    return fallbackScholarships as ScholarshipRow[];
  }
});

export const listReviews = createServerFn({ method: "GET" }).handler(async () => {
  // Reviews are served from verified static records; public.reviews is not provisioned in Supabase.
  return [] as ReviewRow[];
});

export const scholarshipsQuery = queryOptions({
  queryKey: ["scholarships"],
  queryFn: async () => {
    try {
      const res = await listScholarships();
      return res && res.length > 0 ? res : (fallbackScholarships as ScholarshipRow[]);
    } catch (err) {
      console.warn("scholarshipsQuery: listScholarships failed, using fallback:", err);
      return fallbackScholarships as ScholarshipRow[];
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
