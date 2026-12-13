/**
 * Staff-only review moderation.
 *
 *   GET  /api/admin/reviews?status=pending|approved|rejected   list reviews in one state
 *   POST /api/admin/reviews/:id/decision  { "decision": "approve" | "reject" }
 *
 * Access: a portal session with role admin or consultant (checked here, server-side).
 * Writes use the Supabase service-role key, which never leaves the server. Without it the API
 * answers 503 rather than falling back to weaker access.
 */
import { createClient } from "@supabase/supabase-js";
import { authorizeStaffRequest } from "./staff-auth";
import { isAllowedRequestOrigin } from "./request-security";
import { getServerEnv } from "./server-env";

export const REVIEW_STATUSES = ["pending", "approved", "rejected"] as const;
export type ReviewStatus = (typeof REVIEW_STATUSES)[number];

export interface ModeratedReview {
  id: string;
  name: string;
  country: string | null;
  rating: number;
  comment: string;
  created_at: string;
  status: ReviewStatus;
  moderated_at: string | null;
}

export interface ReviewModerationStore {
  list(status: ReviewStatus): Promise<ModeratedReview[] | null>;
  /** Resolves "not_found" when no review has this id. */
  decide(id: string, status: "approved" | "rejected", moderatorId: string): Promise<"ok" | "not_found" | "failed">;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

function readEnv(env: unknown, key: string): string | undefined {
  const fromEnv = env && typeof env === "object" ? (env as Record<string, unknown>)[key] : undefined;
  if (typeof fromEnv === "string" && fromEnv.trim()) return fromEnv.trim();
  return getServerEnv(key)?.trim() || undefined;
}

/** Supabase-backed store using the service-role key. Null when the server is not configured for moderation. */
export function createSupabaseReviewStore(env: unknown): ReviewModerationStore | null {
  const url = readEnv(env, "SUPABASE_URL");
  const key = readEnv(env, "SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) return null;
  const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const columns = "id,name,country,rating,comment,created_at,status,moderated_at";
  return {
    async list(status) {
      const { data, error } = await client.from("reviews").select(columns).eq("status", status).order("created_at", { ascending: false }).limit(200);
      if (error) {
        console.warn("review moderation list failed:", error.code ?? "unknown");
        return null;
      }
      return (data ?? []) as unknown as ModeratedReview[];
    },
    async decide(id, status, moderatorId) {
      const { data, error } = await client
        .from("reviews")
        .update({ status, moderated_at: new Date().toISOString(), moderated_by: moderatorId })
        .eq("id", id)
        .select("id");
      if (error) {
        console.warn("review moderation update failed:", error.code ?? "unknown");
        return "failed";
      }
      return data && data.length > 0 ? "ok" : "not_found";
    },
  };
}

export async function handleReviewModerationRequest(
  request: Request,
  env: unknown,
  storeFactory: (env: unknown) => ReviewModerationStore | null = createSupabaseReviewStore,
): Promise<Response | null> {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "");
  const decisionMatch = path.match(/^\/api\/admin\/reviews\/([^/]+)\/decision$/);
  if (path !== "/api/admin/reviews" && !decisionMatch) return null;

  const access = await authorizeStaffRequest(request, env);
  if (!access.ok) return json({ ok: false, error: access.error }, access.status);

  const store = storeFactory(env);
  if (!store) return json({ ok: false, error: "Review moderation is not configured on this server." }, 503);

  if (path === "/api/admin/reviews") {
    if (request.method !== "GET") return new Response("Method Not Allowed", { status: 405, headers: { Allow: "GET" } });
    const status = (url.searchParams.get("status") ?? "pending") as ReviewStatus;
    if (!REVIEW_STATUSES.includes(status)) return json({ ok: false, error: "Unknown status" }, 400);
    const reviews = await store.list(status);
    if (!reviews) return json({ ok: false, error: "Could not load reviews." }, 502);
    return json({ ok: true, status, reviews });
  }

  if (request.method !== "POST") return new Response("Method Not Allowed", { status: 405, headers: { Allow: "POST" } });
  if (!isAllowedRequestOrigin(request)) return json({ ok: false, error: "Not allowed" }, 403);
  const id = decodeURIComponent(decisionMatch![1]!);
  if (!UUID_RE.test(id)) return json({ ok: false, error: "Unknown review" }, 400);
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: "Invalid request" }, 400);
  }
  const decision = (body as { decision?: unknown } | null)?.decision;
  if (decision !== "approve" && decision !== "reject") return json({ ok: false, error: "Decision must be approve or reject" }, 400);
  const result = await store.decide(id, decision === "approve" ? "approved" : "rejected", access.session.id);
  if (result === "not_found") return json({ ok: false, error: "Unknown review" }, 404);
  if (result === "failed") return json({ ok: false, error: "Could not save the decision." }, 502);
  return json({ ok: true, id, status: decision === "approve" ? "approved" : "rejected" });
}
