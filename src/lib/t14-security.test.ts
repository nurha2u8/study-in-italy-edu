import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { signSessionToken, SESSION_COOKIE_NAME, type SessionPayload } from "./portal-api";
import { handleAnalyticsApiRequest } from "./analytics-api";
import { handleReviewModerationRequest, type ReviewModerationStore } from "./review-moderation-api";
import { listApprovedReviews, type ReviewsTable } from "./reviews-public";

const env = { PORTAL_AUTH_SECRET: "synthetic-test-portal-secret-32-bytes" };

async function cookieFor(role: SessionPayload["role"], id = "SYNTH-1"): Promise<string> {
  const token = await signSessionToken(
    { id, name: "Synthetic", email: "synthetic@example.invalid", role, exp: Math.floor(Date.now() / 1000) + 3600 },
    env,
  );
  return `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`;
}

function req(path: string, init: RequestInit & { cookie?: string } = {}) {
  const headers = new Headers(init.headers);
  if (init.cookie) headers.set("Cookie", init.cookie);
  return new Request(`https://study.synthetic.invalid${path}`, { ...init, headers });
}

describe("visitor summary API", () => {
  it("refuses anonymous callers and students, without data", async () => {
    const anon = await handleAnalyticsApiRequest(req("/api/analytics/summary"), env, undefined);
    expect(anon.status).toBe(401);
    expect(await anon.json()).toEqual({ ok: false, error: "Sign in required" });
    expect(anon.headers.get("Cache-Control")).toBe("no-store");

    const forged = await handleAnalyticsApiRequest(req("/api/analytics/summary", { cookie: `${SESSION_COOKIE_NAME}=not.a-token` }), env, undefined);
    expect(forged.status).toBe(401);

    const student = await handleAnalyticsApiRequest(req("/api/analytics/summary", { cookie: await cookieFor("student") }), env, undefined);
    expect(student.status).toBe(403);
    expect(await student.json()).toEqual({ ok: false, error: "Not allowed" });
  });

  it("refuses an expired staff session", async () => {
    const token = await signSessionToken(
      { id: "SYNTH-OLD", name: "Synthetic", email: "synthetic@example.invalid", role: "admin", exp: Math.floor(Date.now() / 1000) - 5 },
      env,
    );
    const res = await handleAnalyticsApiRequest(req("/api/analytics/summary", { cookie: `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}` }), env, undefined);
    expect(res.status).toBe(401);
  });

  it("lets admins and consultants through to the report", async () => {
    for (const role of ["admin", "consultant"] as const) {
      const res = await handleAnalyticsApiRequest(req("/api/analytics/summary", { cookie: await cookieFor(role) }), env, undefined);
      // No synthetic D1 here, so the authorised request reaches the storage check.
      expect(res.status).toBe(503);
      expect(res.headers.get("Cache-Control")).toBe("no-store");
    }
  });

  it("keeps page-view recording open (it is consent-gated in the browser)", async () => {
    const res = await handleAnalyticsApiRequest(req("/api/analytics/visit", { method: "GET" }), env, undefined);
    expect(res.status).toBe(405);
  });
});

function fakeStore(overrides: Partial<ReviewModerationStore> = {}): ReviewModerationStore {
  return {
    list: vi.fn(async () => [
      { id: "9b2f6c1e-1111-4a2b-9c3d-000000000001", name: "Synthetic", country: null, rating: 4, comment: "Synthetic review.", created_at: "2026-12-14T10:00:00Z", status: "pending" as const, moderated_at: null },
    ]),
    decide: vi.fn(async () => "ok" as const),
    ...overrides,
  };
}
const REVIEW_ID = "9b2f6c1e-1111-4a2b-9c3d-000000000001";

describe("review moderation API", () => {
  it("ignores unrelated paths", async () => {
    expect(await handleReviewModerationRequest(req("/api/admin/users"), env, () => fakeStore())).toBeNull();
  });

  it("requires a staff session for listing and deciding", async () => {
    const store = fakeStore();
    expect((await handleReviewModerationRequest(req("/api/admin/reviews"), env, () => store))!.status).toBe(401);
    expect((await handleReviewModerationRequest(req("/api/admin/reviews", { cookie: await cookieFor("student") }), env, () => store))!.status).toBe(403);
    const post = req(`/api/admin/reviews/${REVIEW_ID}/decision`, { method: "POST", body: JSON.stringify({ decision: "approve" }), cookie: await cookieFor("student") });
    expect((await handleReviewModerationRequest(post, env, () => store))!.status).toBe(403);
    expect(store.list).not.toHaveBeenCalled();
    expect(store.decide).not.toHaveBeenCalled();
  });

  it("answers 503 instead of weakening access when the service role is not configured", async () => {
    const res = await handleReviewModerationRequest(req("/api/admin/reviews", { cookie: await cookieFor("admin") }), env, () => null);
    expect(res!.status).toBe(503);
  });

  it("lists by status for staff", async () => {
    const store = fakeStore();
    const res = await handleReviewModerationRequest(req("/api/admin/reviews?status=pending", { cookie: await cookieFor("consultant") }), env, () => store);
    expect(res!.status).toBe(200);
    expect(store.list).toHaveBeenCalledWith("pending");
    expect((await handleReviewModerationRequest(req("/api/admin/reviews?status=everything", { cookie: await cookieFor("admin") }), env, () => store))!.status).toBe(400);
  });

  it("records approve and reject decisions with the moderator id", async () => {
    const store = fakeStore();
    const approve = await handleReviewModerationRequest(
      req(`/api/admin/reviews/${REVIEW_ID}/decision`, { method: "POST", body: JSON.stringify({ decision: "approve" }), cookie: await cookieFor("admin", "STAFF-7") }),
      env,
      () => store,
    );
    expect(await approve!.json()).toEqual({ ok: true, id: REVIEW_ID, status: "approved" });
    expect(store.decide).toHaveBeenCalledWith(REVIEW_ID, "approved", "STAFF-7");
    const reject = await handleReviewModerationRequest(
      req(`/api/admin/reviews/${REVIEW_ID}/decision`, { method: "POST", body: JSON.stringify({ decision: "reject" }), cookie: await cookieFor("consultant", "STAFF-8") }),
      env,
      () => store,
    );
    expect((await reject!.json()).status).toBe("rejected");
  });

  it("rejects cross-site writes, bad ids, bad decisions and unknown reviews", async () => {
    const store = fakeStore({ decide: vi.fn(async () => "not_found" as const) });
    const admin = await cookieFor("admin");
    const crossSite = req(`/api/admin/reviews/${REVIEW_ID}/decision`, { method: "POST", body: JSON.stringify({ decision: "approve" }), cookie: admin, headers: { Origin: "https://evil.invalid" } });
    expect((await handleReviewModerationRequest(crossSite, env, () => store))!.status).toBe(403);
    const badId = req(`/api/admin/reviews/not-a-uuid/decision`, { method: "POST", body: JSON.stringify({ decision: "approve" }), cookie: admin });
    expect((await handleReviewModerationRequest(badId, env, () => store))!.status).toBe(400);
    const badDecision = req(`/api/admin/reviews/${REVIEW_ID}/decision`, { method: "POST", body: JSON.stringify({ decision: "publish" }), cookie: admin });
    expect((await handleReviewModerationRequest(badDecision, env, () => store))!.status).toBe(400);
    const unknown = req(`/api/admin/reviews/${REVIEW_ID}/decision`, { method: "POST", body: JSON.stringify({ decision: "approve" }), cookie: admin });
    expect((await handleReviewModerationRequest(unknown, env, () => store))!.status).toBe(404);
  });
});

describe("public review listing", () => {
  const rows = [
    { id: "a", name: "A", country: "BD", rating: 5, comment: "Approved one.", created_at: "2026-12-01T00:00:00Z", status: "approved" },
    { id: "b", name: "B", country: null, rating: 3, comment: "Still pending.", created_at: "2026-12-02T00:00:00Z", status: "pending" },
    { id: "c", name: "C", country: null, rating: 1, comment: "Rejected one.", created_at: "2026-12-03T00:00:00Z", status: "rejected" },
  ];
  const table = (data: unknown[] | null, error: { code?: string } | null = null): ReviewsTable => ({
    selectApproved: vi.fn(async () => ({ data, error })),
    insertPending: vi.fn(async () => ({ error: null })),
  });

  it("returns approved reviews only, without moderation fields", async () => {
    expect(await listApprovedReviews(table(rows))).toEqual([
      { id: "a", name: "A", country: "BD", rating: 5, comment: "Approved one.", created_at: "2026-12-01T00:00:00Z" },
    ]);
  });

  it("returns nothing when storage is missing or errors (e.g. before the migration)", async () => {
    expect(await listApprovedReviews(null)).toEqual([]);
    expect(await listApprovedReviews(table(null, { code: "42703" }))).toEqual([]);
  });
});

describe("review storage queries", () => {
  it("inserts reviews as pending and selects approved ones", async () => {
    const calls: Record<string, unknown[]> = {};
    vi.doMock("@supabase/supabase-js", () => ({
      createClient: () => ({
        from: () => {
          const q: Record<string, (...a: unknown[]) => unknown> = {};
          for (const m of ["select", "eq", "order", "limit"]) q[m] = (...a: unknown[]) => ((calls[m] = a), q);
          q["then"] = ((resolve: (v: unknown) => void) => resolve({ data: [], error: null })) as (...a: unknown[]) => unknown;
          q["insert"] = async (row: unknown) => ((calls["insert"] = [row]), { error: null });
          return q;
        },
      }),
    }));
    vi.stubEnv("SUPABASE_URL", "https://database.synthetic.invalid");
    vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "sb_publishable_synthetic");
    vi.resetModules();
    const { publicReviewsTable } = await import("./reviews-public");
    const t = publicReviewsTable()!;
    await t.insertPending({ name: "S", country: null, rating: 4, comment: "Synthetic text." });
    expect(calls["insert"]).toEqual([{ name: "S", country: null, rating: 4, comment: "Synthetic text.", status: "pending" }]);
    await t.selectApproved(10);
    expect(calls["eq"]).toEqual(["status", "approved"]);
  });
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.doUnmock("@supabase/supabase-js");
});

describe("submission storage configuration", () => {
  it("has no hard-coded database fallback, so missing configuration fails honestly", async () => {
    vi.stubEnv("SUPABASE_URL", "");
    vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    const { getSubmissionSupabaseClient } = await import("./submissions.functions");
    expect(getSubmissionSupabaseClient()).toBeNull();
    const source = readFileSync(resolve(__dirname, "submissions.functions.ts"), "utf8");
    expect(source).not.toMatch(/khmmjhnwqgnvaqzngriy|sb_publishable_|wp\.alii\.uk|syncCrm|wacrmFetch/);
  });
});

describe("site copy", () => {
  it("makes no free-consultation or no-commitment promise anywhere in source", () => {
    const files = [
      "../components/HomeExtras.tsx",
      "../components/MobileMoreMenu.tsx",
      "../components/SubjectDetailModal.tsx",
      "../data/faq.ts",
      "../lib/cms-store.ts",
      "../lib/readiness.ts",
      "../routes/blog.$slug.tsx",
      "../routes/guides.index.tsx",
      "../routes/universities.$slug.tsx",
      "../lib/bot-knowledge.ts",
      "../../public/llms-full.txt",
    ];
    for (const f of files) {
      expect(readFileSync(resolve(__dirname, f), "utf8")).not.toMatch(/100% free|no commitment|free (first |initial |1-on-1 )?(consultation|profile evaluation|evaluation)/i);
    }
  });

  it("chatbot knowledge states the embassy language rule from the shared policy, not as an unconditional mandate", () => {
    const kb = readFileSync(resolve(__dirname, "bot-knowledge.ts"), "utf8");
    expect(kb).not.toMatch(/IELTS 6\.0 (Mandatory|বাধ্যতামূলক)|strictly (mandate|requires)[^.]{0,80}IELTS/i);
    expect(kb).toContain("EMBASSY_LANGUAGE.rule");
    expect(kb).toContain("EMBASSY_LANGUAGE_BN.rule");
  });

  it("privacy policy states the document and notification facts without attachments in WhatsApp", () => {
    const policy = readFileSync(resolve(__dirname, "../routes/privacy-policy.tsx"), "utf8");
    expect(policy).toContain("documents are never sent through WhatsApp");
    expect(policy).toContain("not the file itself");
    expect(policy).toContain("Only approved reviews are published");
    expect(policy).not.toMatch(/GDPR compliant|ISO 27001|SOC 2|retained for \d+/i);
  });
});
