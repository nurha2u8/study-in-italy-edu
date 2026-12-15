import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";
import { handleBotApiRequest } from "./lib/bot-api";
import { handleDeadlinesApiRequest } from "./lib/deadlines-api";
import { handleSeatAlertsApiRequest, syncCisiaSeatsAndNotify, type SeatAlertsEnv } from "./lib/seat-alerts-api";
import { handlePortalApiRequest, parseSessionCookie, verifySessionToken } from "./lib/portal-api";
import { handleStudentDocumentsApiRequest } from "./lib/student-documents-api";
import { dispatchNotificationOutbox, handleNotificationOutboxAdminRequest, purgeNotificationHistory } from "./lib/wacrm-notifications";
import { runOutboxScheduledJobs } from "./lib/outbox-schedule";
import { handleAnalyticsApiRequest } from "./lib/analytics-api";
import { handleReadinessLeadRequest } from "./lib/readiness-api";
import { handleAdminCmsApiRequest } from "./lib/admin-api";
import { handleReviewModerationRequest } from "./lib/review-moderation-api";
import { getRuntimeDb, setRuntimeDb } from "./lib/d1-runtime";
import { syncDeadlinesFromSource } from "./lib/deadlines-sync";
import { getLiveCallData } from "./lib/aws-sync";
import { isAllowedRequestOrigin, readLimitedBody, RequestBodyError } from "./lib/request-security";
import { setRuntimeEnv } from "./lib/server-env";

const DEADLINES_SYNC_CRON_6H = "0 */6 * * *";
const DEADLINES_SYNC_CRON_15MIN = "*/15 * * * *";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

// Browser security headers; edge controls provide volumetric DDoS protection
function applySecurityHeaders(response: Response): Response {
  const headers = new Headers(response.headers);
  headers.set("X-Frame-Options", "SAMEORIGIN");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("X-XSS-Protection", "0");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()");
  headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload");
  headers.set(
    "Content-Security-Policy",
    "default-src 'self'; script-src 'self' 'unsafe-inline' https://unpkg.com; style-src 'self' 'unsafe-inline' https://unpkg.com https://fonts.googleapis.com; img-src 'self' data: blob: https://*.tile.openstreetmap.org https://tile.openstreetmap.org https://unpkg.com https://images.unsplash.com https://upload.wikimedia.org; connect-src 'self' https://*.supabase.co wss://*.supabase.co https://unpkg.com https://wp.alii.uk; font-src 'self' data: https://fonts.gstatic.com; object-src 'none'; base-uri 'self'; form-action 'self' https://wa.me https://api.whatsapp.com; frame-ancestors 'self'; upgrade-insecure-requests;"
  );

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

// Hosting compresses every response at the edge. Never compress a body (gzip, brotli,
// CompressionStream) or set content-encoding here or in a server route: the body gets encoded
// twice and renders garbled.
function mergeWorkerEnv(env: unknown, request?: Request): Record<string, unknown> {
  const merged: Record<string, unknown> = {};
  const sources = [
    (globalThis as any).__env__,
    (request as any)?.runtime?.cloudflare?.env,
    env,
  ];
  for (const src of sources) {
    if (src && typeof src === "object") {
      for (const [key, val] of Object.entries(src as Record<string, unknown>)) {
        if (val !== undefined) {
          merged[key] = val;
        }
      }
    }
  }
  return merged;
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    // Fast-reject scanner/bot probes before touching SSR or D1 bootstrap
    const { pathname } = new URL(request.url);
    if (/^\/(\.git|\.env|wp-login\.php|xmlrpc\.php)/i.test(pathname)) {
      return new Response("Not Found", { status: 404 });
    }

    // Nitro's lazyService forwards only `request` or an empty `{}`; merge all Cloudflare env sources.
    const resolvedEnv = mergeWorkerEnv(env, request);
    const resolvedCtx = ctx ?? (request as any)?.runtime?.cloudflare?.context;

    // Populate runtime env bindings from Cloudflare Worker/Pages env
    setRuntimeEnv(resolvedEnv);
    setRuntimeDb(resolvedEnv);

    // 1. Anti-Hacking & Malicious Bot / Vulnerability Scanner Defense
    const userAgent = (request.headers.get("user-agent") || "").toLowerCase();
    const isMaliciousScanner = /sqlmap|nikto|acunetix|masscan|wpscan|nuclei|dirbuster|nmap|havij|nessus/i.test(userAgent);
    if (isMaliciousScanner) {
      return applySecurityHeaders(new Response("Access Denied: Malicious Scanner Signature Detected", { status: 403 }));
    }

    // 2. Reject suspicious probe paths immediately without invoking SSR
    const url = new URL(request.url);
    const probePatterns = /\.(env|git|svn|hg|php|asp|aspx|jsp|cgi|sh|bash)|(wp-admin|phpmyadmin|\.well-known\/traffic-advice)/i;
    if (probePatterns.test(url.pathname)) {
      return applySecurityHeaders(new Response("Not Found", { status: 404 }));
    }

    if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method)) {
      if (!isAllowedRequestOrigin(request)) {
        return applySecurityHeaders(new Response("Forbidden", { status: 403 }));
      }
      if (url.pathname !== "/api/portal/documents/upload") {
        try {
          const maxBytes = url.pathname === "/api/bot" ? 16384 : 100 * 1024;
          const body = await readLimitedBody(request.clone(), maxBytes);
          const headers = new Headers(request.headers);
          headers.delete("content-length");
          request = new Request(request.url, {
            method: request.method,
            headers,
            body,
            signal: request.signal,
            redirect: request.redirect,
          });
        } catch (error) {
          console.error("Request boundary failure", error instanceof Error ? error.name + ": " + error.message : "Unknown error");
          return applySecurityHeaders(new Response(error instanceof RequestBodyError ? error.message : "Invalid request body", {
            status: error instanceof RequestBodyError ? error.status : 400,
            headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
          }));
        }
      }
    }

    // Direct URL Redirects (e.g., /deadline -> /deadlines, /cents-tracker -> /cents-seat-tracker)
    if (url.pathname === "/deadline" || url.pathname === "/deadline/") {
      return applySecurityHeaders(Response.redirect(new URL("/deadlines", request.url), 301));
    }
    const centsAliases = [
      "/cents",
      "/cents/",
      "/cents-track",
      "/cents-track/",
      "/cents-tracker",
      "/cents-tracker/",
      "/cents-seat",
      "/cents-seat/",
      "/tolc",
      "/tolc/",
      "/tolc-tracker",
      "/tolc-tracker/",
      "/tolc-seat-tracker",
      "/tolc-seat-tracker/",
    ];
    if (centsAliases.includes(url.pathname)) {
      return applySecurityHeaders(Response.redirect(new URL("/cents-seat-tracker", request.url), 301));
    }
    const subjectAliases = [
      "/subject",
      "/subject/",
      "/subjects/",
      "/subjects-overview",
      "/subjects-overview/",
      "/subject-overview",
      "/subject-overview/",
      "/subject-scope",
      "/subject-scope/",
      "/subjects-scope",
      "/subjects-scope/",
      "/scope-and-overview",
      "/scope-and-overview/",
      "/subjects/overview",
      "/subjects/overview/",
      "/subjects/scope",
      "/subjects/scope/",
      "/course-finder",
      "/course-finder/",
    ];
    if (subjectAliases.includes(url.pathname)) {
      const targetPath = url.pathname.includes("course-finder") ? "/finder" : "/subjects";
      return applySecurityHeaders(Response.redirect(new URL(targetPath, request.url), 301));
    }

    // Direct High-Speed API Route: /api/bot (Permanent, immune to Seroval/hash mismatch)
    if (url.pathname === "/api/bot") {
      if (request.method === "OPTIONS") {
        if (!isAllowedRequestOrigin(request)) return applySecurityHeaders(new Response(null, { status: 403 }));
        return applySecurityHeaders(
          new Response(null, {
            status: 204,
            headers: {
              "Access-Control-Allow-Methods": "POST, OPTIONS",
              "Access-Control-Allow-Headers": "Content-Type",
            },
          })
        );
      }
      if (request.method !== "POST") {
        return applySecurityHeaders(
          new Response(JSON.stringify({ error: "Method Not Allowed" }), {
            status: 405,
            headers: { "Content-Type": "application/json", Allow: "POST, OPTIONS" },
          })
        );
      }
      const botResponse = await handleBotApiRequest(request);
      return applySecurityHeaders(botResponse);
    }

    // Direct High-Speed API Routes: /api/deadlines (D1-synced intake registry) and /api/deadlines/sync (admin or cron token)
    if (url.pathname === "/api/deadlines" || url.pathname.startsWith("/api/deadlines/")) {
      const deadlinesResponse = await handleDeadlinesApiRequest(request, resolvedEnv, resolvedCtx);
      return applySecurityHeaders(deadlinesResponse);
    }

    // Direct High-Speed API Routes: /api/seat-alerts/register, /hook-check, & protected /cron
    if (
      url.pathname === "/api/seat-alerts/register" ||
      url.pathname === "/api/seat-alerts/register/" ||
      url.pathname === "/api/seat-alerts/hook-check" ||
      url.pathname === "/api/seat-alerts/hook-check/" ||
      url.pathname === "/api/seat-alerts/cron" ||
      url.pathname === "/api/seat-alerts/cron/"
    ) {
      const seatAlertsResponse = await handleSeatAlertsApiRequest(request, resolvedEnv as any, resolvedCtx);
      return applySecurityHeaders(seatAlertsResponse);
    }

    // Direct High-Speed API Route: /api/eligibility/lead (readiness check -> wp.alii.uk contact; never messages)
    if (url.pathname === "/api/eligibility/lead" || url.pathname === "/api/eligibility/lead/") {
      const leadResponse = await handleReadinessLeadRequest(request, resolvedEnv as SeatAlertsEnv);
      return applySecurityHeaders(leadResponse);
    }

    // Direct High-Speed API Routes: /api/analytics/visit & /api/analytics/summary (cookie-free D1 visitor stats)
    if (url.pathname.startsWith("/api/analytics/")) {
      const analyticsResponse = await handleAnalyticsApiRequest(request, resolvedEnv, resolvedCtx);
      return applySecurityHeaders(analyticsResponse);
    }

    // Student Document Upload & Admin Proxy Stream (Google Drive + Supabase Metadata)
    if (
      url.pathname === "/api/portal/documents/upload" ||
      url.pathname === "/api/portal/documents" ||
      /^\/api\/portal\/admin\/students\/[^/]+\/documents(\/[^/]+\/content)?$/.test(url.pathname) ||
      url.pathname.startsWith("/api/portal/admin/google-drive/oauth/")
    ) {
      const docResponse = await handleStudentDocumentsApiRequest(request, resolvedEnv);
      if (docResponse) return applySecurityHeaders(docResponse);
    }

    // Staff-Only Notification Outbox Operational Status & Dispatch
    if (url.pathname.startsWith("/api/portal/admin/notifications/outbox")) {
      const outboxResponse = await handleNotificationOutboxAdminRequest(request, resolvedEnv);
      if (outboxResponse) return applySecurityHeaders(outboxResponse);
    }

    // Staff-only review moderation (admin/consultant session; Supabase service role server-side)
    if (url.pathname === "/api/admin/reviews" || url.pathname.startsWith("/api/admin/reviews/")) {
      const moderationResponse = await handleReviewModerationRequest(request, resolvedEnv);
      if (moderationResponse) return applySecurityHeaders(moderationResponse);
    }

    // Direct High-Speed API Route: /api/portal/*, /api/auth/login, /api/admin/users, /api/admin/students/* & /api/cms/config
    if (
      url.pathname.startsWith("/api/portal") ||
      url.pathname === "/api/auth/login" ||
      url.pathname === "/api/admin/users" ||
      url.pathname.startsWith("/api/admin/students/") ||
      url.pathname === "/api/cms/config"
    ) {
      const portalResponse = await handlePortalApiRequest(request, resolvedEnv, resolvedCtx);
      return applySecurityHeaders(portalResponse);
    }

    // Direct High-Speed API Route: /api/cms/full & /api/admin/* (Full-Site D1 CMS & Command Center)
    if (url.pathname === "/api/cms/full" || url.pathname.startsWith("/api/admin/")) {
      const adminResponse = await handleAdminCmsApiRequest(request, resolvedEnv);
      return applySecurityHeaders(adminResponse);
    }

    // Edge Route Guard: Protection for /admin, /visitors, and /student routes
    if (
      url.pathname === "/admin" ||
      url.pathname.startsWith("/admin/") ||
      url.pathname === "/visitors" ||
      url.pathname.startsWith("/visitors/")
    ) {
      const rawCookie = parseSessionCookie(request);
      const session = rawCookie ? await verifySessionToken(rawCookie, resolvedEnv) : null;
      if (!session || session.role === "student") {
        return applySecurityHeaders(Response.redirect(new URL("/login", request.url), 302));
      }
    }

    if (url.pathname === "/student" || url.pathname.startsWith("/student/")) {
      const rawCookie = parseSessionCookie(request);
      const session = rawCookie ? await verifySessionToken(rawCookie, resolvedEnv) : null;
      if (!session || session.role !== "student") {
        return applySecurityHeaders(Response.redirect(new URL("/login", request.url), 302));
      }
    }

    if (url.pathname === "/login" || url.pathname === "/login/") {
      const rawCookie = parseSessionCookie(request);
      const session = rawCookie ? await verifySessionToken(rawCookie, resolvedEnv) : null;
      if (session) {
        const dest = session.role === "student" ? "/student" : "/admin";
        return applySecurityHeaders(Response.redirect(new URL(dest, request.url), 302));
      }
    }

    try {
      const handler = await getServerEntry();
      const response = await handler.fetch(request, resolvedEnv, resolvedCtx);
      const normalized = await normalizeCatastrophicSsrResponse(response);
      return applySecurityHeaders(normalized);
    } catch (error) {
      console.error(error);
      const errorResponse = new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
      return applySecurityHeaders(errorResponse);
    }
  },

  // Cloudflare Cron Triggers: seat checks every 15 minutes; deadline sync every 6 hours.
  // Cron expressions for schedule dispatch
  // Six-hour cron: persistent AbroadWithShariar deadline synchronization to D1
  // Fifteen-minute cron: CISIA seat synchronization and notification processing

async scheduled(controller: unknown, env: unknown, ctx: any) {
    const resolvedEnv = mergeWorkerEnv(env);
    setRuntimeEnv(resolvedEnv);
    setRuntimeDb(resolvedEnv);

    // Six-hour cron: persistent AbroadWithShariar deadline synchronization to D1
    if ((controller as { cron?: string })?.cron === DEADLINES_SYNC_CRON_6H) {
      const db = getRuntimeDb();
      const sync = db
        ? syncDeadlinesFromSource(db).then((outcome) => {
            console.log("[Cron Trigger] Deadlines sync:", outcome.ok ? "ok" : outcome.reason, JSON.stringify({ universities: outcome.universities, calls: outcome.calls }));
          }).catch((error) => console.error("[Cron Trigger] Deadlines sync crashed:", error instanceof Error ? error.name : "unknown"))
        : Promise.resolve().then(() => console.error("[Cron Trigger] Deadlines sync skipped: D1 binding missing"));
      if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(sync);
      else await sync;
      return;
    }

    // Fifteen-minute cron: CISIA seat synchronization and gated outbox notification dispatch
    if ((controller as { cron?: string })?.cron === DEADLINES_SYNC_CRON_15MIN) {
      // Retention must run even if seat synchronization or notification delivery is unavailable.
      const jobs = runOutboxScheduledJobs({
        retention: () => purgeNotificationHistory(resolvedEnv),
        seatSync: () => syncCisiaSeatsAndNotify(resolvedEnv as SeatAlertsEnv),
        dispatch: () => dispatchNotificationOutbox(resolvedEnv),
        dispatchEnabled: resolvedEnv["OUTBOX_DISPATCH_ENABLED"] === "true",
      });
      if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(jobs);
      else await jobs;
      return;
    }

    // Unknown cron: log an unsupported-trigger event and exit without executing either job
    console.log("[Cron Trigger] Unsupported cron expression. No job executed.");
    return;
}
}
