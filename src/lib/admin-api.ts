import { getRuntimeDb } from "./d1-runtime";
import { getServerEnv } from "./server-env";
import { parseSessionCookie, verifySessionToken } from "./portal-api";
import { isAllowedRequestOrigin, readLimitedBody, RequestBodyError } from "./request-security";
import { syncDeadlinesFromSource } from "./deadlines-sync";
import { decodeSourceAnchor, isSourceAnchorId } from "./deadline-source-anchor";
import { syncCisiaSeatsAndNotify, type SeatAlertsEnv } from "./seat-alerts-api";
import {
  ensureAdminCmsTables,
  readFullCmsSnapshot,
  DEFAULT_FULL_CMS_SNAPSHOT,
  type D1DatabaseLike,
} from "./admin-cms";

async function readJsonBody(request: Request, maxBytes: number): Promise<any> {
  const buf = await readLimitedBody(request, maxBytes);
  const text = new TextDecoder().decode(buf);
  return JSON.parse(text);
}

async function constantTimeEqual(a: string, b: string): Promise<boolean> {
  const encoder = new TextEncoder();
  const [da, db] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(a)),
    crypto.subtle.digest("SHA-256", encoder.encode(b)),
  ]);
  const ua = new Uint8Array(da);
  const ub = new Uint8Array(db);
  let diff = 0;
  for (let i = 0; i < ua.length; i += 1) {
    diff |= (ua[i] ?? 0) ^ (ub[i] ?? 0);
  }
  return diff === 0;
}

export async function getAdminAuthContext(
  request: Request,
  env?: Record<string, unknown>
): Promise<{ authorized: boolean; role: "admin" | "consultant" | "api_token" | null }> {
  const rawCookie = parseSessionCookie(request);
  if (rawCookie) {
    const session = await verifySessionToken(rawCookie, env);
    if (session && session.role !== "student") {
      const r = String(session.role || "").toLowerCase();
      return {
        authorized: true,
        role: r === "consultant" || r === "counselor" ? "consultant" : "admin",
      };
    }
  }

  const bearer = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim() || "";
  const adminToken = String(env?.["ADMIN_TOKEN"] ?? getServerEnv("ADMIN_TOKEN") ?? "");
  const cronSecret = String(env?.["CRON_SECRET"] ?? getServerEnv("CRON_SECRET") ?? "");

  if (bearer && adminToken && (await constantTimeEqual(bearer, adminToken))) {
    return { authorized: true, role: "api_token" };
  }
  if (bearer && cronSecret && (await constantTimeEqual(bearer, cronSecret))) {
    return { authorized: true, role: "api_token" };
  }
  return { authorized: false, role: null };
}

export async function isAuthorizedAdminRequest(
  request: Request,
  env?: Record<string, unknown>
): Promise<boolean> {
  const ctx = await getAdminAuthContext(request, env);
  return ctx.authorized;
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

export async function handleAdminCmsApiRequest(
  request: Request,
  env?: Record<string, unknown>
): Promise<Response> {
  const url = new URL(request.url);
  const db = ((env?.["DB"] as D1DatabaseLike | undefined) ?? (getRuntimeDb() as D1DatabaseLike | null));

  // Public read-only CMS snapshot for frontend pages & <PageVideoHero />
  if (url.pathname === "/api/cms/full" && request.method === "GET") {
    const snapshot = await readFullCmsSnapshot(db, false);
    // Deadline overrides carry admin notes and source anchors and are applied server-side to the
    // public deadline feed; public pages never read them, so they are not published here.
    return json({ ok: true, snapshot: { ...snapshot, deadlineOverrides: [] } });
  }

  // All /api/admin/* endpoints require origin check (for mutations) + timing-safe admin auth
  if (request.method !== "GET" && request.method !== "HEAD" && !isAllowedRequestOrigin(request)) {
    return json({ ok: false, error: "Forbidden origin" }, 403);
  }

  const authCtx = await getAdminAuthContext(request, env);
  if (!authCtx.authorized) {
    return json({ ok: false, error: "Unauthorized admin access" }, 401);
  }

  if (
    authCtx.role === "consultant" &&
    (url.pathname === "/api/admin/site-settings" ||
      url.pathname === "/api/admin/page-configs" ||
      url.pathname === "/api/admin/university-overrides" ||
      url.pathname === "/api/admin/deadline-overrides" ||
      url.pathname === "/api/admin/blog-posts" ||
      url.pathname.startsWith("/api/admin/actions/"))
  ) {
    return json({ ok: false, error: "Forbidden: Super Admin access required" }, 403);
  }

  if (!db) {
    return json({ ok: false, error: "D1 database unavailable" }, 503);
  }

  await ensureAdminCmsTables(db);

  // 1. Overview & full admin snapshot (including unpublished)
  if (url.pathname === "/api/admin/overview" && request.method === "GET") {
    const snapshot = await readFullCmsSnapshot(db, true);
    let subCount = 0;
    let leadCount = 0;
    let callsCount = 0;
    let lastDeadlineSync: string | null = null;
    try {
      const sRow = await db.prepare("SELECT COUNT(*) as cnt FROM seat_alert_subscribers WHERE active = 1").first?.<{ cnt: number }>();
      subCount = Number(sRow?.cnt ?? 0);
    } catch { /* ignore */ }
    try {
      const lRow = await db.prepare("SELECT COUNT(*) as cnt FROM consultation_leads").first?.<{ cnt: number }>();
      leadCount = Number(lRow?.cnt ?? 0);
    } catch { /* ignore */ }
    try {
      const cRow = await db.prepare("SELECT COUNT(*) as cnt FROM university_deadlines").first?.<{ cnt: number }>();
      callsCount = Number(cRow?.cnt ?? 0);
      const syncRow = await db
        .prepare("SELECT synced_at FROM deadline_sync_logs WHERE status = 'ok' ORDER BY id DESC LIMIT 1")
        .first?.<{ synced_at: string }>();
      lastDeadlineSync = syncRow?.synced_at ?? null;
    } catch { /* ignore */ }

    return json({
      ok: true,
      snapshot,
      stats: {
        activeSubscribers: subCount,
        consultationLeads: leadCount,
        syncedCalls: callsCount,
        lastDeadlineSync,
      },
    });
  }

  // 2. Live actions (sync deadlines, check CISIA seats)
  if (url.pathname === "/api/admin/actions/sync-deadlines" && request.method === "POST") {
    const outcome = await syncDeadlinesFromSource(db as any);
    return json({ ok: outcome.ok, outcome }, outcome.ok ? 200 : 502);
  }

  if (url.pathname === "/api/admin/actions/check-seats" && request.method === "POST") {
    const summary = await syncCisiaSeatsAndNotify(env as SeatAlertsEnv);
    return json({ ok: summary.ok, summary });
  }

  // 3. Page configs (PUT save / DELETE reset)
  if (url.pathname === "/api/admin/page-configs") {
    if (request.method === "DELETE") {
      const routePath = url.searchParams.get("route_path")?.trim();
      if (!routePath) return json({ ok: false, error: "route_path required" }, 400);
      await db.prepare("DELETE FROM page_configs WHERE route_path = ?1").bind(routePath).run();
      return json({ ok: true, reset: routePath });
    }
    if (request.method === "PUT" || request.method === "POST") {
      let body: any = {};
      try {
        body = await readJsonBody(request, 64 * 1024);
      } catch (err) {
        if (err instanceof RequestBodyError) return json({ ok: false, error: err.message }, err.status);
        return json({ ok: false, error: "Invalid JSON" }, 400);
      }
      const routePath = String(body.route_path || "").trim();
      if (!routePath.startsWith("/")) return json({ ok: false, error: "Valid route_path required" }, 400);
      const now = Date.now();
      await db
        .prepare(
          `INSERT INTO page_configs (route_path, eyebrow, title, subtitle, cta_label, cta_href, video_url, poster_url, video_enabled, custom_notice, is_published, updated_at)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12)
           ON CONFLICT(route_path) DO UPDATE SET
             eyebrow = ?2, title = ?3, subtitle = ?4, cta_label = ?5, cta_href = ?6,
             video_url = ?7, poster_url = ?8, video_enabled = ?9, custom_notice = ?10,
             is_published = ?11, updated_at = ?12`
        )
        .bind(
          routePath,
          String(body.eyebrow || "").slice(0, 160),
          String(body.title || "").slice(0, 200),
          String(body.subtitle || "").slice(0, 600),
          String(body.cta_label || "").slice(0, 80),
          String(body.cta_href || "").slice(0, 200),
          String(body.video_url || "").slice(0, 400),
          String(body.poster_url || "").slice(0, 400),
          body.video_enabled === false ? 0 : 1,
          String(body.custom_notice || "").slice(0, 400),
          body.is_published === false ? 0 : 1,
          now
        )
        .run();
      return json({ ok: true, route_path: routePath, updated_at: now });
    }
  }

  // 4. University overrides (PUT save / DELETE reset)
  if (url.pathname === "/api/admin/university-overrides") {
    if (request.method === "DELETE") {
      const slug = url.searchParams.get("slug")?.trim();
      if (!slug) return json({ ok: false, error: "slug required" }, 400);
      await db.prepare("DELETE FROM university_overrides WHERE slug = ?1").bind(slug).run();
      return json({ ok: true, reset: slug });
    }
    if (request.method === "PUT" || request.method === "POST") {
      let body: any = {};
      try {
        body = await readJsonBody(request, 64 * 1024);
      } catch (err) {
        if (err instanceof RequestBodyError) return json({ ok: false, error: err.message }, err.status);
        return json({ ok: false, error: "Invalid JSON" }, 400);
      }
      const slug = String(body.slug || "").trim();
      if (!slug) return json({ ok: false, error: "slug required" }, 400);
      const now = Date.now();
      await db
        .prepare(
          `INSERT INTO university_overrides (slug, fee, english, cgpa, portal_url, dsu_agency, featured, custom_description, campus_image, updated_at)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)
           ON CONFLICT(slug) DO UPDATE SET
             fee = ?2, english = ?3, cgpa = ?4, portal_url = ?5, dsu_agency = ?6,
             featured = ?7, custom_description = ?8, campus_image = ?9, updated_at = ?10`
        )
        .bind(
          slug,
          String(body.fee || "").slice(0, 60),
          String(body.english || "").slice(0, 160),
          String(body.cgpa || "").slice(0, 60),
          String(body.portal_url || "").slice(0, 400),
          String(body.dsu_agency || "").slice(0, 120),
          body.featured ? 1 : 0,
          String(body.custom_description || "").slice(0, 1000),
          String(body.campus_image || "").slice(0, 400),
          now
        )
        .run();
      return json({ ok: true, slug, updated_at: now });
    }
  }

  // 5. Deadline overrides (PUT save / DELETE)
  if (url.pathname === "/api/admin/deadline-overrides") {
    if (request.method === "DELETE") {
      const id = url.searchParams.get("id")?.trim();
      if (!id) return json({ ok: false, error: "id required" }, 400);
      await db.prepare("DELETE FROM deadline_overrides WHERE id = ?1").bind(id).run();
      return json({ ok: true, deleted: id });
    }
    if (request.method === "PUT" || request.method === "POST") {
      let body: any = {};
      try {
        body = await readJsonBody(request, 64 * 1024);
      } catch (err) {
        if (err instanceof RequestBodyError) return json({ ok: false, error: err.message }, err.status);
        return json({ ok: false, error: "Invalid JSON" }, 400);
      }
      const id = String(body.id || `ov-${Date.now()}`).trim();
      let universitySlug = String(body.university_slug || "").trim();
      let callName = String(body.call_name || "Custom Call").trim();
      // Anchored corrections ("source-fix:" ids) are validated here, and the anchor decides the
      // round's identity: a malformed or unknown-version anchor is refused, never stored.
      if (isSourceAnchorId(id)) {
        const decoded = decodeSourceAnchor(id);
        if (!decoded.ok) return json({ ok: false, error: `Invalid source anchor: ${decoded.reason}` }, 400);
        universitySlug = decoded.anchor.sourceSlug;
        callName = decoded.anchor.callName;
        body.level = decoded.anchor.level;
      }
      if (!universitySlug) return json({ ok: false, error: "university_slug required" }, 400);
      const now = Date.now();
      await db
        .prepare(
          `INSERT INTO deadline_overrides (id, university_slug, call_name, level, open_date, close_date, fee, portal_url, status, notes, hidden, updated_at)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12)
           ON CONFLICT(id) DO UPDATE SET
             university_slug = ?2, call_name = ?3, level = ?4, open_date = ?5, close_date = ?6,
             fee = ?7, portal_url = ?8, status = ?9, notes = ?10, hidden = ?11, updated_at = ?12`
        )
        .bind(
          id,
          universitySlug,
          callName.slice(0, 120),
          String(body.level || "").slice(0, 80),
          String(body.open_date || "").slice(0, 40),
          String(body.close_date || "").slice(0, 40),
          String(body.fee || "").slice(0, 60),
          String(body.portal_url || "").slice(0, 400),
          String(body.status || "Open").slice(0, 40),
          String(body.notes || "").slice(0, 500),
          body.hidden ? 1 : 0,
          now
        )
        .run();
      return json({ ok: true, id, updated_at: now });
    }
  }

  // 6. Blog posts CMS (PUT save / DELETE)
  if (url.pathname === "/api/admin/blog-posts") {
    if (request.method === "DELETE") {
      const slug = url.searchParams.get("slug")?.trim();
      if (!slug) return json({ ok: false, error: "slug required" }, 400);
      await db.prepare("DELETE FROM blog_posts WHERE slug = ?1").bind(slug).run();
      return json({ ok: true, deleted: slug });
    }
    if (request.method === "PUT" || request.method === "POST") {
      let body: any = {};
      try {
        body = await readJsonBody(request, 96 * 1024);
      } catch (err) {
        if (err instanceof RequestBodyError) return json({ ok: false, error: err.message }, err.status);
        return json({ ok: false, error: "Invalid JSON" }, 400);
      }
      const slug = String(body.slug || "")
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, "-")
        .replace(/^-|-$/g, "");
      const title = String(body.title || "").trim();
      if (!slug || !title) return json({ ok: false, error: "slug and title required" }, 400);
      const now = Date.now();
      await db
        .prepare(
          `INSERT INTO blog_posts (slug, title, category, summary, body_markdown, cover_image, reading_time_min, is_published, updated_at)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)
           ON CONFLICT(slug) DO UPDATE SET
             title = ?2, category = ?3, summary = ?4, body_markdown = ?5,
             cover_image = ?6, reading_time_min = ?7, is_published = ?8, updated_at = ?9`
        )
        .bind(
          slug,
          title.slice(0, 200),
          String(body.category || "Admissions 2026/27").slice(0, 80),
          String(body.summary || "").slice(0, 500),
          String(body.body_markdown || "").slice(0, 40000),
          String(body.cover_image || "/media/blog-featured-guide.jpg").slice(0, 400),
          Math.max(1, Math.min(60, Number(body.reading_time_min || 5))),
          body.is_published === false ? 0 : 1,
          now
        )
        .run();
      return json({ ok: true, slug, updated_at: now });
    }
  }

  // 7. Site settings (PUT save)
  if (url.pathname === "/api/admin/site-settings" && (request.method === "PUT" || request.method === "POST")) {
    let body: any = {};
    try {
      body = await readJsonBody(request, 64 * 1024);
    } catch (err) {
      if (err instanceof RequestBodyError) return json({ ok: false, error: err.message }, err.status);
      return json({ ok: false, error: "Invalid JSON" }, 400);
    }
    const merged = {
      ...DEFAULT_FULL_CMS_SNAPSHOT.siteSettings,
      ...body,
    };
    const now = Date.now();
    await db
      .prepare(
        `INSERT INTO site_settings (key, value_json, updated_at)
         VALUES ('global', ?1, ?2)
         ON CONFLICT(key) DO UPDATE SET value_json = ?1, updated_at = ?2`
      )
      .bind(JSON.stringify(merged), now)
      .run();
    return json({ ok: true, siteSettings: merged, updated_at: now });
  }

  // 8. Subscribers management (GET list / POST pause|resume|remove)
  if (url.pathname === "/api/admin/subscribers") {
    if (request.method === "GET") {
      try {
        const res = await db
          .prepare("SELECT phone, full_name, email, active, created_at, notified_sessions FROM seat_alert_subscribers ORDER BY created_at DESC LIMIT 200")
          .all?.<any>();
        return json({ ok: true, subscribers: res?.results || [] });
      } catch {
        return json({ ok: true, subscribers: [] });
      }
    }
    if (request.method === "POST") {
      let body: any = {};
      try {
        body = await readJsonBody(request, 16 * 1024);
      } catch (err) {
        if (err instanceof RequestBodyError) return json({ ok: false, error: err.message }, err.status);
        return json({ ok: false, error: "Invalid JSON" }, 400);
      }
      const action = String(body.action || "");
      const phone = String(body.phone || "").trim();
      if (!phone) return json({ ok: false, error: "phone required" }, 400);
      if (action === "pause") {
        await db.prepare("UPDATE seat_alert_subscribers SET active = 0 WHERE phone = ?1").bind(phone).run();
      } else if (action === "resume") {
        await db.prepare("UPDATE seat_alert_subscribers SET active = 1 WHERE phone = ?1").bind(phone).run();
      } else if (action === "remove") {
        await db.prepare("DELETE FROM seat_alert_subscribers WHERE phone = ?1").bind(phone).run();
      } else {
        return json({ ok: false, error: "Unsupported subscriber action" }, 400);
      }
      return json({ ok: true, action, phone });
    }
  }

  return json({ ok: false, error: "Not found" }, 404);
}
