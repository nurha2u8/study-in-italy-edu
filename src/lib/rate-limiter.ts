import { createServerOnlyFn } from "@tanstack/react-start";
import { getServerEnv } from "@/lib/server-env";
/** Per-instance throttling. Edge and shared limits are required for distributed attacks. */

export interface RateLimitConfig {
  maxRequests: number; // Maximum allowed requests
  windowMs: number;    // Window size in milliseconds
  tierName: string;    // Human readable identifier
}

interface RateLimitRecord {
  timestamps: number[];
  windowMs: number;
}

// In-memory cache for sliding window tracking
const ipStore = new Map<string, RateLimitRecord>();
const MAX_RECORDS = 10000;

// Periodic garbage collection every 5 minutes to prevent memory leak
const CLEANUP_INTERVAL_MS = 5 * 60 * 1000;
let lastCleanup = Date.now();

function cleanupExpiredRecords(force = false) {
  const now = Date.now();
  if (!force && now - lastCleanup < CLEANUP_INTERVAL_MS) return;
  lastCleanup = now;

  for (const [key, record] of ipStore.entries()) {
    const expirationThreshold = now - record.windowMs;
    record.timestamps = record.timestamps.filter((t) => t > expirationThreshold);
    if (record.timestamps.length === 0) {
      ipStore.delete(key);
    }
  }
}

/**
 * Standard security tiers
 */
export const SECURITY_TIERS = {
  // AI Help Me Bot: 20 requests per minute per IP (prevents draining AI credits while allowing conversational chat)
  AI_BOT: { maxRequests: 20, windowMs: 60 * 1000, tierName: "Help Me Bot AI" },

  // AI Course Finder matching: 15 requests per minute
  AI_MATCHING: { maxRequests: 15, windowMs: 60 * 1000, tierName: "AI Course Matcher" },

  // Checklist & Eligibility: 25 requests per minute
  GENERAL_FUNCTIONS: { maxRequests: 25, windowMs: 60 * 1000, tierName: "General Application Services" },

  // Form Submissions (Consultations & Reports): 6 submissions per 10 minutes
  FORM_SUBMISSION: { maxRequests: 6, windowMs: 10 * 60 * 1000, tierName: "Form Submissions" },

  // Auth & Student Portal Login: 5 attempts per 2 minutes (brute-force defense)
  AUTH_PORTAL: { maxRequests: 5, windowMs: 2 * 60 * 1000, tierName: "Authentication Security" },

  // Sensitive Data & Credentials Vault: 20 requests per minute
  CREDENTIALS_VAULT: { maxRequests: 20, windowMs: 60 * 1000, tierName: "Credentials Vault Protection" },
} as const;

export interface RateLimitCheckResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
  clientIp: string;
}

/**
 * Extracts best-effort client IP from headers
 */
export type TrustedProxy = "none" | "cloudflare" | "forwarded";

function configuredProxy(): TrustedProxy {
  const value = typeof process !== "undefined" ? (process.env["TRUSTED_PROXY_HEADERS"] || getServerEnv("TRUSTED_PROXY_HEADERS")) : getServerEnv("TRUSTED_PROXY_HEADERS");
  if (value === "cloudflare" || value === "forwarded" || value === "none") return value;
  // Cloudflare Pages / Workers is the primary hosting platform; default to "cloudflare"
  return "cloudflare";
}

function normalizeIp(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const ip = value.trim();
  if (ip.length > 64) return undefined;
  if (/^(?:\d{1,3}\.){3}\d{1,3}$/.test(ip)) {
    if (ip.split(".").every((part) => Number(part) <= 255 && String(Number(part)) === part)) return ip;
  }
  if (ip.includes(":") && /^[a-fA-F0-9:]+$/.test(ip)) {
    try { return new URL("http://[" + ip + "]/").hostname.slice(1, -1); } catch { return undefined; }
  }
  return undefined;
}

export function extractClientIp(headers?: Headers | Record<string, string | undefined> | null, trustedProxy: TrustedProxy = configuredProxy()): string {
  if (!headers) return "anonymous-client";

  const getHeader = (name: string): string | undefined => {
    if (typeof (headers as Headers).get === "function") {
      return (headers as Headers).get(name) || undefined;
    }
    const val = (headers as Record<string, string | undefined>)[name.toLowerCase()];
    if (typeof val === "string") return val;
    return (headers as Record<string, string | undefined>)[name];
  };

  // Cloudflare Connecting IP is highest priority
  if (trustedProxy === "cloudflare") {
    return normalizeIp(getHeader("cf-connecting-ip")) ?? "default-edge-client";
  }

  // Prefer X-Real-IP when trustedProxy is forwarded (tamper-proof single value set directly by reverse proxy)
  const realIp = trustedProxy === "forwarded" ? normalizeIp(getHeader("x-real-ip")) : undefined;
  if (realIp) return realIp.trim();

  // X-Forwarded-For fallback
  const forwarded = trustedProxy === "forwarded" ? getHeader("x-forwarded-for") : undefined;
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    const normalized = normalizeIp(first);
    if (normalized) return normalized;
  }

  return "default-edge-client";
}

/**
 * Retrieves client IP from the current TanStack Start server execution context
 */
export const getClientIpFromContext = createServerOnlyFn(async (): Promise<string> => {
  try {
    const serverModule = await import("@tanstack/react-start/server");
    const trustedProxy = configuredProxy();
    if (trustedProxy !== "none") {
      const headers = serverModule.getRequestHeaders?.() || serverModule.getRequest?.()?.headers;
      // Behind a configured ingress, the socket address identifies the proxy.
      // Missing/invalid client headers share a fallback limit rather than bypassing it.
      return headers ? extractClientIp(headers, trustedProxy) : "default-edge-client";
    }
    const ip = normalizeIp(serverModule.getRequestIP?.({ xForwardedFor: false }));
    if (ip) return ip;
  } catch {
    // Context unavailable (e.g. during client hydration or testing)
  }
  return "anonymous-client";
});

/**
 * Evaluates rate limit for a client IP under a specific security tier
 */
export function checkRateLimit(
  clientIdentifier: string,
  config: RateLimitConfig
): RateLimitCheckResult {
  const now = Date.now();
  const windowStart = now - config.windowMs;
  const storeKey = `${config.tierName}:${clientIdentifier}`;

  cleanupExpiredRecords();

  let record = ipStore.get(storeKey);
  if (!record) {
    if (ipStore.size >= MAX_RECORDS) cleanupExpiredRecords(true);
    if (ipStore.size >= MAX_RECORDS || clientIdentifier.length > 128) {
      return { allowed: false, remaining: 0, retryAfterSeconds: Math.ceil(config.windowMs / 1000), clientIp: "capacity-limited" };
    }
    record = { timestamps: [], windowMs: config.windowMs };
    ipStore.set(storeKey, record);
  }

  // Filter timestamps within current sliding window
  record.timestamps = record.timestamps.filter((t) => t > windowStart);

  if (record.timestamps.length >= config.maxRequests) {
    const oldestTimestamp = record.timestamps[0] ?? windowStart;
    const retryAfterMs = oldestTimestamp + config.windowMs - now;
    const retryAfterSeconds = Math.max(1, Math.ceil(retryAfterMs / 1000));

    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds,
      clientIp: clientIdentifier,
    };
  }

  // Record this request
  record.timestamps.push(now);

  return {
    allowed: true,
    remaining: config.maxRequests - record.timestamps.length,
    retryAfterSeconds: 0,
    clientIp: clientIdentifier,
  };
}

/**
 * Throws or returns payload error if content exceeds max allowed size (default 16KB)
 */
export function validatePayloadSize(payload: unknown, maxBytes: number = 16384): boolean {
  if (!payload) return true;
  try {
    const serialized = typeof payload === "string" ? payload : JSON.stringify(payload);
    if (serialized === undefined) return false;
    const size = new TextEncoder().encode(serialized).byteLength;
    return size <= maxBytes;
  } catch {
    return false;
  }
}
