/**
 * Public side of the review lifecycle: submissions are stored as "pending"; only "approved"
 * reviews are ever returned for display. Moderation lives in review-moderation-api.ts.
 */
import { createClient } from "@supabase/supabase-js";

export interface PublicReview {
  id: string;
  name: string;
  country: string | null;
  rating: number;
  comment: string;
  created_at: string;
}

/** The minimal query surface used here, so tests can provide a fake. */
export interface ReviewsTable {
  selectApproved(limit: number): Promise<{ data: unknown[] | null; error: { code?: string } | null }>;
  insertPending(row: { name: string; country: string | null; rating: number; comment: string }): Promise<{ error: { code?: string } | null }>;
}

const PUBLIC_COLUMNS = "id,name,country,rating,comment,created_at";

/**
 * Uses the publishable (anon) key on purpose: database policies then also restrict reads to
 * approved reviews, in addition to the explicit filter below.
 */
export function publicReviewsTable(): ReviewsTable | null {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) return null;
  const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  return {
    async selectApproved(limit) {
      const { data, error } = await client
        .from("reviews")
        .select(`${PUBLIC_COLUMNS},status`)
        .eq("status", "approved")
        .order("created_at", { ascending: false })
        .limit(limit);
      return { data: data as unknown[] | null, error };
    },
    async insertPending(row) {
      const { error } = await client.from("reviews").insert({ ...row, status: "pending" });
      return { error };
    },
  };
}

/** Returns approved reviews only. Any row not explicitly approved is dropped; errors yield an empty list. */
export async function listApprovedReviews(table: ReviewsTable | null, limit = 100): Promise<PublicReview[]> {
  if (!table) return [];
  const { data, error } = await table.selectApproved(limit);
  if (error || !data) {
    if (error) console.warn("listApprovedReviews failed:", error.code ?? "unknown");
    return [];
  }
  return (data as Array<PublicReview & { status?: string }>)
    .filter((r) => r.status === "approved")
    .map(({ id, name, country, rating, comment, created_at }) => ({ id, name, country: country ?? null, rating, comment, created_at }));
}
