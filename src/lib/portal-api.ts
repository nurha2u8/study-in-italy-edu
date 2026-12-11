/**
 * Server-Side Authentication & D1 Portal API Handler
 * 
 * Provides:
 * - Edge cookie session signing & verification (HMAC-SHA256, 24h expiration)
 * - Salted SHA-256 password hashing
 * - IP rate-limiting for brute force prevention (5 failed attempts / 15 min -> 429)
 * - Multi-tenant D1 persistence (portal_staff, portal_students, portal_rate_limits)
 * - Safe fallback in-memory store for local testing/dev environments
 */

import { getServerEnv } from "./server-env";
import {
  normalizeStudentRecord,
  sanitizeStudentProfileData,
  DEFAULT_DOCUMENT_CHECKLIST,
  DEFAULT_VISA_CHECKLIST,
} from "./student-store";
import {
  decryptCredentialsForOwner,
  encryptCredentialsForStorage,
  maskCredentialsForList,
} from "./portal-credentials-crypto";
import { DEFAULT_CMS_CONFIG, normalizeCmsConfig, type CmsConfig } from "./cms-store";
import { bySlug } from "../data/universities";

const ALLOWED_APPLICATION_STATUSES = new Set([
  "Draft",
  "Pending",
  "Submitted",
  "Under Evaluation",
  "Pre-enrolled",
  "Admitted",
  "Offer Received",
  "Rejected",
  "Waitlisted",
  "Visa In-Progress",
  "Visa Approved",
]);

const ALLOWED_DOCUMENT_STATUSES = new Set(["Pending", "Submitted", "Verified"]);

function extractAndValidateStudentUpdates(
  src: Record<string, unknown>,
  existingData: Record<string, unknown>
): { ok: true; allowedUpdates: Record<string, unknown> } | { ok: false; error: string } {
  const out: Record<string, unknown> = {};
  const scalarKeys = [
    "ielts",
    "academicBackground",
    "cimeaRequest",
    "expenseBudget",
    "savedExpenseBudget",
    "visaChecklist",
    "activityLog",
    "activityLogs",
    "applicationEmail",
    "applicationEmailPassword",
    "profile",
    "degreeLevel",
    "targetYear",
  ];
  for (const k of scalarKeys) {
    if (src[k] !== undefined) out[k] = src[k];
  }

  if (src["selectedUniversities"] !== undefined) {
    if (!Array.isArray(src["selectedUniversities"])) {
      return { ok: false, error: "selectedUniversities must be an array." };
    }
    const cleanSelected: Array<{ slug: string; universityName: string; subjectName: string }> = [];
    for (const rawItem of src["selectedUniversities"]) {
      if (!rawItem || typeof rawItem !== "object") {
        return { ok: false, error: "Malformed selected university entry." };
      }
      const item = rawItem as Record<string, unknown>;
      const slug = String(item["slug"] ?? "").trim();
      const uni = bySlug(slug);
      if (!uni) {
        return { ok: false, error: `Invalid university slug: ${slug || "(empty)"}` };
      }
      const subjectName = String(item["subjectName"] ?? "").trim().slice(0, 200);
      if (!subjectName) {
        return { ok: false, error: "Programme name (subjectName) is required." };
      }
      cleanSelected.push({
        slug: uni.slug,
        universityName: uni.name,
        subjectName,
      });
    }
    out["selectedUniversities"] = cleanSelected;
  }

  if (src["universityCredentials"] !== undefined) {
    if (!Array.isArray(src["universityCredentials"])) {
      return { ok: false, error: "universityCredentials must be an array." };
    }
    const cleanCreds: Array<Record<string, unknown>> = [];
    for (const rawItem of src["universityCredentials"]) {
      if (!rawItem || typeof rawItem !== "object") {
        return { ok: false, error: "Malformed application tracking record." };
      }
      const item = rawItem as Record<string, unknown>;
      const slug = String(item["universitySlug"] ?? "").trim();
      const uni = bySlug(slug);
      if (!uni) {
        return { ok: false, error: `Invalid application university slug: ${slug || "(empty)"}` };
      }
      const subjectName = String(item["subjectName"] ?? "").trim().slice(0, 200);
      if (!subjectName) {
        return { ok: false, error: "Application programme name (subjectName) is required." };
      }
      const status = String(item["status"] ?? "Draft").trim();
      if (!ALLOWED_APPLICATION_STATUSES.has(status)) {
        return { ok: false, error: `Invalid application status: ${status}` };
      }
      const id = String(item["id"] ?? `cred-${Date.now()}`).trim().slice(0, 120);
      const portalLink = String(item["portalLink"] ?? uni.website ?? "").trim().slice(0, 500);
      const userId = String(item["userId"] ?? "").trim().slice(0, 200);
      const password = String(item["password"] ?? "").slice(0, 200);
      const updatedAt = String(item["updatedAt"] ?? new Date().toISOString()).slice(0, 64);

      const cleanEntry: Record<string, unknown> = {
        id,
        universityName: uni.name,
        universitySlug: uni.slug,
        subjectName,
        portalLink,
        userId,
        password,
        status,
        updatedAt,
      };
      if (typeof item["applicationFeeEur"] === "number" && Number.isFinite(item["applicationFeeEur"]) && item["applicationFeeEur"] >= 0) {
        cleanEntry["applicationFeeEur"] = item["applicationFeeEur"];
      }
      if (typeof item["deadline"] === "string" && item["deadline"].trim()) {
        cleanEntry["deadline"] = item["deadline"].trim().slice(0, 100);
      }
      if (typeof item["notes"] === "string") {
        cleanEntry["notes"] = item["notes"].slice(0, 1000);
      }
      if (typeof item["pinNotes"] === "string") {
        cleanEntry["pinNotes"] = item["pinNotes"].slice(0, 500);
      }
      cleanCreds.push(cleanEntry);
    }
    out["universityCredentials"] = cleanCreds;
  }

  if (src["documentsChecklist"] !== undefined) {
    if (!Array.isArray(src["documentsChecklist"])) {
      return { ok: false, error: "documentsChecklist must be an array." };
    }
    const existingDocs = Array.isArray(existingData["documentsChecklist"])
      ? (existingData["documentsChecklist"] as Array<Record<string, unknown>>)
      : [];
    const existingById = new Map(
      existingDocs.map((d) => [String(d["id"] ?? ""), d])
    );

    const cleanDocs: Array<Record<string, unknown>> = [];
    for (const rawDoc of src["documentsChecklist"]) {
      if (!rawDoc || typeof rawDoc !== "object") {
        return { ok: false, error: "Malformed document checklist entry." };
      }
      const doc = rawDoc as Record<string, unknown>;
      const id = String(doc["id"] ?? "").trim().slice(0, 100);
      if (!id) return { ok: false, error: "Document checklist item id is required." };
      const prev = existingById.get(id);
      const reqStatus = String(doc["status"] ?? "Pending");
      const safeStatus =
        reqStatus === "Verified" && prev?.["status"] !== "Verified"
          ? "Submitted"
          : ALLOWED_DOCUMENT_STATUSES.has(reqStatus)
            ? reqStatus
            : "Pending";

      const cleanDoc: Record<string, unknown> = {
        id,
        title: String(doc["title"] ?? prev?.["title"] ?? "").slice(0, 200),
        description: String(doc["description"] ?? prev?.["description"] ?? "").slice(0, 500),
        category: String(doc["category"] ?? prev?.["category"] ?? "academic").slice(0, 40),
        requiredFor: String(doc["requiredFor"] ?? prev?.["requiredFor"] ?? "Bachelor & Master").slice(0, 40),
        status: safeStatus,
      };
      if (typeof doc["fileName"] === "string" && doc["fileName"].trim()) {
        cleanDoc["fileName"] = doc["fileName"].trim().slice(0, 200);
      }
      if (typeof doc["fileSize"] === "string" && doc["fileSize"].trim()) {
        cleanDoc["fileSize"] = doc["fileSize"].trim().slice(0, 40);
      }
      if (typeof doc["driveUrl"] === "string" && doc["driveUrl"].trim()) {
        cleanDoc["driveUrl"] = doc["driveUrl"].trim().slice(0, 500);
      }
      if (typeof doc["notes"] === "string" && doc["notes"].trim()) {
        cleanDoc["notes"] = doc["notes"].trim().slice(0, 500);
      }
      if (typeof doc["submittedAt"] === "string" && doc["submittedAt"].trim()) {
        cleanDoc["submittedAt"] = doc["submittedAt"].trim().slice(0, 60);
      }
      // Block new base64 dataUrl payloads in D1 JSON; preserve only pre-existing legacy dataUrl.
      if (typeof prev?.["dataUrl"] === "string" && doc["dataUrl"] === prev["dataUrl"]) {
        cleanDoc["dataUrl"] = prev["dataUrl"];
      }
      cleanDocs.push(cleanDoc);
    }
    out["documentsChecklist"] = cleanDocs;
  }

  if (src["paymentReceipts"] !== undefined) {
    out["paymentReceipts"] = Array.isArray(src["paymentReceipts"])
      ? src["paymentReceipts"].map((r: any) => ({ ...r, status: "Pending Verification" }))
      : src["paymentReceipts"];
  }

  return { ok: true, allowedUpdates: out };
}

export interface SessionPayload {
  id: string;
  email: string;
  name: string;
  role: "admin" | "consultant" | "counselor" | "co-admin" | "student";
  exp: number; // Unix timestamp seconds
}

function isConsultantRole(role?: string | null): boolean {
  const r = String(role || "").toLowerCase();
  return r === "consultant" || r === "counselor" || r.includes("consultant") || r.includes("counselor");
}

function isStudentAssignedToSession(studentObj: any, session: SessionPayload): boolean {
  if (!isConsultantRole(session.role)) return true;
  const assignedId = String(studentObj?.assignedConsultantId || studentObj?.assigned_consultant_id || "").trim();
  const assignedEmail = String(studentObj?.assignedConsultantEmail || studentObj?.assigned_consultant_email || "").trim().toLowerCase();
  return (
    (Boolean(assignedId) && assignedId === session.id) ||
    (Boolean(assignedEmail) && assignedEmail === session.email.toLowerCase())
  );
}

export interface PortalStaffRecord {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: string;
  phone: string;
  active: number;
  created_at: string;
}

export interface PortalStudentRecord {
  id: string;
  full_name: string;
  email: string;
  password_hash: string;
  phone: string;
  active: number;
  created_at: string;
  updated_at: string;
  data: string; // JSON string
}

// In-Memory store for environments where D1 is unbound (e.g. tests or local SSR)
const memStaff = new Map<string, PortalStaffRecord>();
const memStudents = new Map<string, PortalStudentRecord>();
const memRateLimits = new Map<string, { attempts: number; lockedUntil: number; lastAttempt: number }>();
const memCms = new Map<string, string>();

// Local-dev/test-only fallback secret (never used in production)
const LOCAL_DEV_SESSION_SECRET = "eb-portal-local-dev-only-secret-do-not-use-in-prod";
export const SESSION_COOKIE_NAME = "eb_portal_session";

function isProductionRuntime(env?: Record<string, unknown>): boolean {
  const explicitEnv = String(
    env?.["ENVIRONMENT"] ??
      env?.["APP_ENV"] ??
      getServerEnv("ENVIRONMENT") ??
      getServerEnv("APP_ENV") ??
      ""
  )
    .trim()
    .toLowerCase();
  if (explicitEnv === "production" || explicitEnv === "prod") return true;

  const isVitest = typeof process !== "undefined" && process.env?.["VITEST"] === "true";
  if (isVitest) return false;

  const nodeEnv = typeof process !== "undefined" ? process.env?.["NODE_ENV"] : undefined;
  if (nodeEnv === "development" || nodeEnv === "test") return false;

  // Cloudflare Workers production or any non-dev/non-test runtime defaults to production
  return true;
}

export function resolveSessionSecret(env?: Record<string, unknown>): string | null {
  const fromEnvObj =
    env && typeof env["PORTAL_AUTH_SECRET"] === "string"
      ? env["PORTAL_AUTH_SECRET"].trim()
      : "";
  if (fromEnvObj) return fromEnvObj;

  const fromRuntime = getServerEnv("PORTAL_AUTH_SECRET")?.trim();
  if (fromRuntime) return fromRuntime;

  if (isProductionRuntime(env)) {
    return null;
  }
  return LOCAL_DEV_SESSION_SECRET;
}

export function isDemoSeedingAllowed(env?: Record<string, unknown>): boolean {
  if (isProductionRuntime(env)) return false;
  const flag = String(
    env?.["ENABLE_DEMO_PORTAL_SEED"] ?? getServerEnv("ENABLE_DEMO_PORTAL_SEED") ?? ""
  )
    .trim()
    .toLowerCase();
  return flag === "true";
}

export function isInMemoryTestAdapterAllowed(env?: Record<string, unknown>): boolean {
  const isVitest = typeof process !== "undefined" && process.env?.["VITEST"] === "true";
  if (!isVitest) return false;
  const forceMissing = env?.["__FORCE_MISSING_DB_503"];
  if (forceMissing === true || forceMissing === "true") return false;
  return true;
}

export function resetPortalStateForTest(): void {
  if (isProductionRuntime()) return;
  memStaff.clear();
  memStudents.clear();
  memRateLimits.clear();
  memCms.clear();
  d1Bootstrapped = false;
  memBootstrapped = false;
}

// ==========================================
// Cryptography: Salted SHA-256 & HMAC-SHA256
// ==========================================

function hexToBytes(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.substring(i, i + 2), 16);
  }
  return bytes;
}

function bytesToHex(bytes: Uint8Array): string {
  let hex = "";
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i];
    if (b !== undefined) {
      hex += b.toString(16).padStart(2, "0");
    }
  }
  return hex;
}

function timingSafeEqualBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  }
  return diff === 0;
}

const PBKDF2_ITERATIONS = 100_000;

export async function hashPassword(password: string, saltHex?: string): Promise<string> {
  const salt = saltHex ? hexToBytes(saltHex) : crypto.getRandomValues(new Uint8Array(16));
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: salt.buffer as ArrayBuffer,
      iterations: PBKDF2_ITERATIONS,
      hash: "SHA-256",
    },
    keyMaterial,
    256
  );
  const hashBytes = new Uint8Array(derivedBits);
  return `pbkdf2:${PBKDF2_ITERATIONS}:${bytesToHex(salt)}:${bytesToHex(hashBytes)}`;
}

async function hashLegacySha256(password: string, saltHex: string): Promise<string> {
  const salt = hexToBytes(saltHex);
  const encoder = new TextEncoder();
  const passwordBytes = encoder.encode(password);
  const combined = new Uint8Array(salt.length + passwordBytes.length);
  combined.set(salt, 0);
  combined.set(passwordBytes, salt.length);
  const hashBuffer = await crypto.subtle.digest("SHA-256", combined);
  return `${saltHex}:${bytesToHex(new Uint8Array(hashBuffer))}`;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  if (!storedHash || !storedHash.includes(":")) return false;
  const parts = storedHash.split(":");
  if (parts[0] === "pbkdf2" && parts.length === 4) {
    const iterations = Math.max(10_000, Number(parts[1]) || PBKDF2_ITERATIONS);
    const saltHex = parts[2] || "";
    const expectedHex = parts[3] || "";
    if (!saltHex || !expectedHex) return false;
    const salt = hexToBytes(saltHex);
    const encoder = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey(
      "raw",
      encoder.encode(password),
      "PBKDF2",
      false,
      ["deriveBits"]
    );
    const derivedBits = await crypto.subtle.deriveBits(
      {
        name: "PBKDF2",
        salt: salt.buffer as ArrayBuffer,
        iterations,
        hash: "SHA-256",
      },
      keyMaterial,
      256
    );
    return timingSafeEqualBytes(new Uint8Array(derivedBits), hexToBytes(expectedHex));
  }
  if (parts.length === 2 && parts[0] && parts[1]) {
    const computed = await hashLegacySha256(password, parts[0]);
    const encoder = new TextEncoder();
    return timingSafeEqualBytes(encoder.encode(computed), encoder.encode(storedHash));
  }
  return false;
}

async function getHmacKey(env?: Record<string, unknown>): Promise<CryptoKey | null> {
  const secret = resolveSessionSecret(env);
  if (!secret) return null;
  const encoder = new TextEncoder();
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

export async function signSessionToken(
  payload: SessionPayload,
  env?: Record<string, unknown>
): Promise<string> {
  const encoder = new TextEncoder();
  const payloadStr = JSON.stringify(payload);
  const payloadB64 = btoa(payloadStr).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const key = await getHmacKey(env);
  if (!key) {
    throw new Error("PORTAL_AUTH_SECRET is required in production");
  }
  const sigBuffer = await crypto.subtle.sign("HMAC", key, encoder.encode(payloadB64));
  const sigBytes = new Uint8Array(sigBuffer);
  let sigBinary = "";
  for (let i = 0; i < sigBytes.length; i++) {
    const b = sigBytes[i];
    if (b !== undefined) {
      sigBinary += String.fromCharCode(b);
    }
  }
  const sigB64 = btoa(sigBinary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  return `${payloadB64}.${sigB64}`;
}

export async function verifySessionToken(
  token: string,
  env?: Record<string, unknown>
): Promise<SessionPayload | null> {
  try {
    const parts = token.split(".");
    if (parts.length !== 2 || !parts[0] || !parts[1]) return null;
    const [payloadB64, sigB64] = parts as [string, string];
    const key = await getHmacKey(env);
    if (!key) return null;
    const encoder = new TextEncoder();

    const normalizedSig = sigB64.replace(/-/g, "+").replace(/_/g, "/");
    const pad = normalizedSig.length % 4;
    const paddedSig = pad ? normalizedSig + "=".repeat(4 - pad) : normalizedSig;
    const sigStr = atob(paddedSig);
    const sigBytes = new Uint8Array(sigStr.length);
    for (let i = 0; i < sigStr.length; i++) {
      sigBytes[i] = sigStr.charCodeAt(i);
    }

    const isValid = await crypto.subtle.verify("HMAC", key, sigBytes, encoder.encode(payloadB64));
    if (!isValid) return null;

    const normalizedPayload = payloadB64.replace(/-/g, "+").replace(/_/g, "/");
    const padP = normalizedPayload.length % 4;
    const paddedPayload = padP ? normalizedPayload + "=".repeat(4 - padP) : normalizedPayload;
    const payloadStr = atob(paddedPayload);
    const payload = JSON.parse(payloadStr) as SessionPayload;

    if (!payload || typeof payload.id !== "string" || typeof payload.email !== "string" || typeof payload.role !== "string") {
      return null;
    }

    const nowSeconds = Math.floor(Date.now() / 1000);
    if (typeof payload.exp !== "number" || !Number.isFinite(payload.exp) || payload.exp <= nowSeconds) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export function parseSessionCookie(request: Request): string | null {
  const cookieHeader = request.headers.get("Cookie") || request.headers.get("cookie");
  if (!cookieHeader) return null;
  const match = cookieHeader.match(new RegExp(`(?:^|;\\s*)${SESSION_COOKIE_NAME}=([^;]*)`));
  const matchedVal = match?.[1];
  return matchedVal ? decodeURIComponent(matchedVal) : null;
}

export function createSessionCookie(token: string): string {
  return `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=86400`;
}

export function clearSessionCookie(): string {
  return `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;
}

// ==========================================
// D1 / In-Memory Database Accessor
// ==========================================

function mapStaffRow(row: any) {
  return {
    id: String(row.id || ""),
    name: String(row.name || ""),
    email: String(row.email || ""),
    role: String(row.role || "Senior Counselor"),
    phone: String(row.phone || ""),
    status: row.active === 0 ? ("Inactive" as const) : ("Active" as const),
    createdAt: String(row.created_at || row.createdAt || ""),
  };
}

async function loadCmsConfig(db: any): Promise<CmsConfig> {
  const rawObj: Record<string, unknown> = {};
  if (db) {
    try {
      const rows = await db.prepare("SELECT key, value_json FROM portal_cms").all();
      for (const r of rows.results || []) {
        if (r && typeof r.key === "string" && typeof r.value_json === "string") {
          try {
            rawObj[r.key] = JSON.parse(r.value_json);
          } catch {
            // Skip malformed JSON
          }
        }
      }
    } catch {
      // Fallback to defaults
    }
  } else {
    for (const [k, v] of memCms.entries()) {
      try {
        rawObj[k] = JSON.parse(v);
      } catch {
        // Skip malformed JSON
      }
    }
  }
  return normalizeCmsConfig(rawObj);
}

async function saveCmsConfig(db: any, payload: unknown): Promise<CmsConfig> {
  const normalized = normalizeCmsConfig(payload);
  const now = new Date().toISOString();
  if (normalized.studentPortalNotice.enabled && !normalized.studentPortalNotice.updatedAt) {
    normalized.studentPortalNotice.updatedAt = new Date().toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  const sections: Array<[keyof CmsConfig, unknown]> = [
    ["branding", normalized.branding],
    ["announcementBar", normalized.announcementBar],
    ["homepageHero", normalized.homepageHero],
    ["studentPortalNotice", normalized.studentPortalNotice],
    ["feePackages", normalized.feePackages],
    ["customDeadlines", normalized.customDeadlines],
    ["showPublicVisitorCounter", normalized.showPublicVisitorCounter],
  ];

  if (db) {
    for (const [key, value] of sections) {
      await db
        .prepare(
          `INSERT INTO portal_cms (key, value_json, updated_at) VALUES (?, ?, ?)
           ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at`
        )
        .bind(key, JSON.stringify(value), now)
        .run();
    }
  } else {
    for (const [key, value] of sections) {
      memCms.set(key, JSON.stringify(value));
    }
  }
  return normalized;
}

function getDb(env: unknown, request?: Request): any {
  const candidates = [
    env,
    (request as any)?.runtime?.cloudflare?.env,
    (globalThis as any).__env__,
  ];
  for (const candidate of candidates) {
    if (candidate && typeof candidate === "object" && "DB" in candidate && (candidate as any).DB) {
      return (candidate as any).DB;
    }
  }
  return null;
}

function createDemoStudentData() {
  const now = new Date().toISOString();
  return {
    degreeLevel: "Master",
    targetYear: "2026/2027",
    ielts: {
      overall: "6.5",
      listening: "7.0",
      reading: "6.5",
      writing: "6.0",
      speaking: "6.5",
    },
    academicBackground: {
      resultType: "BSc",
      degree: "BSc in Computer Science",
      mediumOfInstruction: "English",
      resultGpa: "CGPA 3.35 / 4.00",
      passingYear: "2024",
      institution: "BRAC University, Dhaka",
      ieltsOverall: "6.5",
      ieltsNblt: { listening: "7.0", reading: "6.5", writing: "6.0", speaking: "6.5" },
    },
    financials: {
      totalServiceFee: 150000,
      totalPaid: 100000,
      totalDue: 50000,
      currentDue: 50000,
      currency: "BDT",
      lastPaymentDate: "15 Oct 2026",
      paymentHistory: [
        { id: "PAY-001", amount: 50000, date: "01 Sep 2026", method: "Bank Transfer", receiptNumber: "EB-REC-901", notes: "First Installment", status: "Verified" },
        { id: "PAY-002", amount: 50000, date: "15 Oct 2026", method: "bKash Merchant", receiptNumber: "EB-REC-942", notes: "Second Installment", status: "Verified" },
      ],
    },
    paymentReceipts: [
      { id: "PAY-001", amount: 50000, date: "01 Sep 2026", method: "Bank Transfer", receiptNumber: "EB-REC-901", notes: "First Installment", status: "Verified" },
      { id: "PAY-002", amount: 50000, date: "15 Oct 2026", method: "bKash Merchant", receiptNumber: "EB-REC-942", notes: "Second Installment", status: "Verified" },
    ],
    applicationEmail: "tanvir.italy.apps2026@gmail.com",
    selectedUniversities: [
      { slug: "polimi", universityName: "Politecnico di Milano", subjectName: "MSc Computer Science and Engineering" },
      { slug: "padova", universityName: "University of Padua", subjectName: "MSc Computer Engineering" },
      { slug: "sapienza", universityName: "Sapienza University of Rome", subjectName: "MSc Artificial Intelligence & Robotics" },
    ],
    universityCredentials: [
      {
        id: "cred-polimi-1",
        universityName: "Politecnico di Milano",
        universitySlug: "polimi",
        subjectName: "MSc Computer Science and Engineering",
        portalLink: "https://www.polimi.it/en/international-prospective-students",
        userId: "10892415",
        password: "",
        status: "Submitted",
        applicationFeeEur: 50,
        deadline: "2026-12-01",
        notes: "First call submitted via Online Services",
        updatedAt: "2026-10-22",
      },
    ],
    cimeaRequest: {
      status: "Under Evaluation",
      serviceType: "normal",
      type: "Normal",
      feeEur: 300,
      requestedAt: "10 Oct 2026",
      notes: "Statement of Comparability submitted for Politecnico di Milano",
      receiptNumber: "DIP-IT-89102",
    },
    documentsChecklist: DEFAULT_DOCUMENT_CHECKLIST,
    visaChecklist: {
      ...DEFAULT_VISA_CHECKLIST,
      cimeaDov: false,
      universitaly: false,
      bankSolvency: false,
      vfsAppointment: false,
      dsuScholarship: false,
      notes: "Preparing CIMEA Statement and Universitaly pre-enrollment dossier.",
      updatedAt: "22 Oct 2026",
    },
    activityLogs: [
      { id: "act-1", title: "Profile Initialized", description: "Assigned Senior Counselor: Tanvir Islam", timestamp: "01 Sep 2026, 11:30 AM", category: "system" },
      { id: "act-2", title: "Politecnico di Milano Submitted", description: "Application successfully submitted for 1st Call", timestamp: "22 Oct 2026, 04:15 PM", category: "application" },
    ],
    profile: {
      passportNumber: "A01928475",
      passportExpiry: "2032-05-18",
      dateOfBirth: "2001-08-14",
      fatherName: "M. A. Rahman",
      motherName: "Fatema Begum",
      presentAddress: "House 24, Road 7, Dhanmondi, Dhaka-1205",
      permanentAddress: "Vill: Alampur, PO: Comilla Sadar, Comilla",
      emergencyContact: "+8801711223344",
      documentsSubmitted: ["Passport", "BSc Certificate", "BSc Transcript", "IELTS TRF", "CV", "SOP"],
      notes: "Candidate has strong academic background and GRE recommended for Polimi.",
    },
    createdAt: now,
    updatedAt: now,
  };
}

// Pre-seeded Admin and Student Hashes (opt-in local dev/test only; never in production)
let d1Bootstrapped = false;
let memBootstrapped = false;
async function ensureBootstrapped(db: any, env?: Record<string, unknown>) {
  const allowSeed = isDemoSeedingAllowed(env);
  const demoAdminPass = String(
    env?.["DEMO_ADMIN_PASSWORD"] ?? getServerEnv("DEMO_ADMIN_PASSWORD") ?? ""
  ).trim();
  const demoStudentPass = String(
    env?.["DEMO_STUDENT_PASSWORD"] ?? getServerEnv("DEMO_STUDENT_PASSWORD") ?? ""
  ).trim();

  if (db) {
    if (!d1Bootstrapped) {
      d1Bootstrapped = true;
      try {
        // Ensure tables exist (use db.batch + db.prepare instead of db.exec, which breaks on multi-line statements in D1)
        await db.batch([
          db.prepare(`CREATE TABLE IF NOT EXISTS portal_staff (
            id TEXT PRIMARY KEY,
            name TEXT,
            email TEXT UNIQUE,
            password_hash TEXT,
            role TEXT,
            phone TEXT,
            active INTEGER DEFAULT 1,
            created_at TEXT
          )`),
          db.prepare(`CREATE TABLE IF NOT EXISTS portal_students (
            id TEXT PRIMARY KEY,
            full_name TEXT,
            email TEXT UNIQUE,
            password_hash TEXT,
            phone TEXT,
            active INTEGER DEFAULT 1,
            created_at TEXT,
            updated_at TEXT,
            data JSON
          )`),
          db.prepare(`CREATE TABLE IF NOT EXISTS portal_rate_limits (
            ip TEXT PRIMARY KEY,
            attempts INTEGER DEFAULT 0,
            locked_until TEXT,
            last_attempt TEXT
          )`),
          db.prepare(`CREATE TABLE IF NOT EXISTS portal_cms (
            key TEXT PRIMARY KEY,
            value_json TEXT NOT NULL,
            updated_at TEXT
          )`),
        ]);
      } catch (err) {
        console.error("[D1 Bootstrap Error]", err);
      }
    }

    if (!allowSeed) return;

    try {
      if (demoAdminPass) {
        const adminExists = await db.prepare("SELECT id FROM portal_staff WHERE email = ?").bind("admin@eurobangla.com").first();
        if (!adminExists) {
          const defaultAdminPassHash = await hashPassword(demoAdminPass, "a1b2c3d4e5f60718");
          await db.prepare(`
            INSERT INTO portal_staff (id, name, email, password_hash, role, phone, active, created_at)
            VALUES (?, ?, ?, ?, ?, ?, 1, ?)
          `).bind(
            "staff-super-admin-1",
            "Euro-Bangla Super Admin",
            "admin@eurobangla.com",
            defaultAdminPassHash,
            "admin",
            "+8801700000000",
            new Date().toISOString()
          ).run();
        }
      }

      if (demoStudentPass) {
        const studentExists = await db.prepare("SELECT id FROM portal_students WHERE id = ?").bind("EB-2026-001").first();
        if (!studentExists) {
          const defaultStudentPassHash = await hashPassword(demoStudentPass, "f0e1d2c3b4a59687");
          const demoStudentData = createDemoStudentData();

          await db.prepare(`
            INSERT INTO portal_students (id, full_name, email, password_hash, phone, active, created_at, updated_at, data)
            VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?)
          `).bind(
            "EB-2026-001",
            "Tanvir Ahmed",
            "tanvir.student@eurobangla.com",
            defaultStudentPassHash,
            "+8801712345678",
            new Date().toISOString(),
            new Date().toISOString(),
            JSON.stringify(sanitizeStudentProfileData(demoStudentData))
          ).run();
        }
      }
    } catch (err) {
      console.error("[D1 Demo Seed Error]", err);
    }
  } else {
    if (!isInMemoryTestAdapterAllowed(env)) {
      return;
    }
    if (!allowSeed) {
      memBootstrapped = true;
      return;
    }
    if (memBootstrapped && (memStaff.has("admin@eurobangla.com") || !demoAdminPass)) return;
    memBootstrapped = true;

    if (demoAdminPass && !memStaff.has("admin@eurobangla.com")) {
      const defaultAdminPassHash = await hashPassword(demoAdminPass, "a1b2c3d4e5f60718");
      memStaff.set("admin@eurobangla.com", {
        id: "staff-super-admin-1",
        name: "Euro-Bangla Super Admin",
        email: "admin@eurobangla.com",
        password_hash: defaultAdminPassHash,
        role: "admin",
        phone: "+8801700000000",
        active: 1,
        created_at: new Date().toISOString(),
      });
    }

    if (demoStudentPass && !memStudents.has("EB-2026-001")) {
      const defaultStudentPassHash = await hashPassword(demoStudentPass, "f0e1d2c3b4a59687");
      memStudents.set("EB-2026-001", {
        id: "EB-2026-001",
        full_name: "Tanvir Ahmed",
        email: "tanvir.student@eurobangla.com",
        password_hash: defaultStudentPassHash,
        phone: "+8801712345678",
        active: 1,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        data: JSON.stringify(createDemoStudentData()),
      });
    }
  }
}

// ==========================================
// Rate Limiter
// ==========================================

function getClientIp(request: Request): string {
  return (
    request.headers.get("CF-Connecting-IP") ||
    request.headers.get("x-real-ip") ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "127.0.0.1"
  );
}

async function checkRateLimit(ip: string, db: any): Promise<{ allowed: boolean; retryAfterSeconds?: number }> {
  const now = Date.now();
  if (db) {
    try {
      const row = await db.prepare("SELECT attempts, locked_until FROM portal_rate_limits WHERE ip = ?").bind(ip).first();
      if (row && row.locked_until) {
        const lockedUntil = new Date(row.locked_until).getTime();
        if (lockedUntil > now) {
          const retryAfterSeconds = Math.ceil((lockedUntil - now) / 1000);
          return { allowed: false, retryAfterSeconds };
        }
      }
    } catch (err) {
      console.warn("[RateLimit Check Error]", err);
    }
  } else {
    const entry = memRateLimits.get(ip);
    if (entry && entry.lockedUntil > now) {
      return { allowed: false, retryAfterSeconds: Math.ceil((entry.lockedUntil - now) / 1000) };
    }
  }
  return { allowed: true };
}

async function recordFailedAttempt(ip: string, db: any): Promise<void> {
  const now = Date.now();
  if (db) {
    try {
      const row = await db.prepare("SELECT attempts, locked_until FROM portal_rate_limits WHERE ip = ?").bind(ip).first();
      const currentAttempts = (row?.attempts || 0) + 1;
      let lockedUntilStr: string | null = null;
      if (currentAttempts >= 5) {
        lockedUntilStr = new Date(now + 15 * 60 * 1000).toISOString();
      }
      await db.prepare(`
        INSERT INTO portal_rate_limits (ip, attempts, locked_until, last_attempt)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(ip) DO UPDATE SET
          attempts = ?,
          locked_until = ?,
          last_attempt = ?
      `).bind(
        ip, currentAttempts, lockedUntilStr, new Date(now).toISOString(),
        currentAttempts, lockedUntilStr, new Date(now).toISOString()
      ).run();
    } catch (err) {
      console.warn("[Record Failed Attempt Error]", err);
    }
  } else {
    const entry = memRateLimits.get(ip) || { attempts: 0, lockedUntil: 0, lastAttempt: 0 };
    entry.attempts += 1;
    entry.lastAttempt = now;
    if (entry.attempts >= 5) {
      entry.lockedUntil = now + 15 * 60 * 1000;
    }
    memRateLimits.set(ip, entry);
  }
}

async function resetRateLimit(ip: string, db: any): Promise<void> {
  if (db) {
    try {
      await db.prepare("DELETE FROM portal_rate_limits WHERE ip = ?").bind(ip).run();
    } catch {
      // Ignore
    }
  } else {
    memRateLimits.delete(ip);
  }
}

// ==========================================
// Main Portal API Router
// ==========================================

export async function handlePortalApiRequest(request: Request, env: unknown, _ctx: unknown): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "");
  const db = getDb(env, request);
  const resolvedEnv = env && typeof env === "object" ? (env as Record<string, unknown>) : undefined;

  await ensureBootstrapped(db, resolvedEnv);

  // Common JSON Response helper
  const json = (data: unknown, status = 200, headers?: Record<string, string>) => {
    return new Response(JSON.stringify(data), {
      status,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store, no-cache, must-revalidate",
        ...headers,
      },
    });
  };

  if (!db && !isInMemoryTestAdapterAllowed(resolvedEnv) && path !== "/api/portal/logout" && path !== "/api/auth/logout") {
    return json(
      { ok: false, error: "Student portal database is temporarily unavailable." },
      503
    );
  }

  // 1. POST /api/portal/login or /api/auth/login
  if ((path === "/api/portal/login" || path === "/api/auth/login") && request.method === "POST") {
    const ip = getClientIp(request);
    const rateCheck = await checkRateLimit(ip, db);
    if (!rateCheck.allowed) {
      return json(
        { ok: false, error: "Too many failed attempts. Account locked for 15 minutes." },
        429,
        { "Retry-After": String(rateCheck.retryAfterSeconds || 900) }
      );
    }

    try {
      const body = await request.json() as { identifier?: string; password?: string };
      const identifier = (body.identifier || "").trim().toLowerCase();
      const password = body.password || "";

      if (!identifier || !password) {
        return json({ ok: false, error: "Please enter your ID/Email and password" }, 400);
      }

      // Check Staff first
      let staffUser: PortalStaffRecord | null = null;
      if (db) {
        staffUser = await db.prepare("SELECT * FROM portal_staff WHERE lower(email) = ? AND active = 1").bind(identifier).first();
      } else {
        const candidate = memStaff.get(identifier);
        if (candidate && candidate.active === 1) staffUser = candidate;
      }

      if (staffUser) {
        const isMatch = await verifyPassword(password, staffUser.password_hash);
        if (isMatch) {
          await resetRateLimit(ip, db);
          const exp = Math.floor(Date.now() / 1000) + 86400; // 24h
          const sessionRole = isConsultantRole(staffUser.role) ? "consultant" : "admin";
          const token = await signSessionToken({
            id: staffUser.id,
            email: staffUser.email,
            name: staffUser.name,
            role: sessionRole,
            exp,
          }, resolvedEnv);

          return json(
            { ok: true, role: sessionRole, staffRole: staffUser.role, redirectTo: "/admin" },
            200,
            { "Set-Cookie": createSessionCookie(token) }
          );
        } else {
          await recordFailedAttempt(ip, db);
          return json({ ok: false, error: "Invalid credentials" }, 401);
        }
      }

      // Check Student
      let studentUser: PortalStudentRecord | null = null;
      if (db) {
        studentUser = await db.prepare(`
          SELECT * FROM portal_students
          WHERE (lower(id) = ? OR lower(email) = ? OR phone = ?) AND active = 1
        `).bind(identifier, identifier, identifier).first();
      } else {
        for (const s of memStudents.values()) {
          if (
            (s.id.toLowerCase() === identifier || s.email.toLowerCase() === identifier || s.phone === identifier) &&
            s.active === 1
          ) {
            studentUser = s;
            break;
          }
        }
      }

      if (studentUser) {
        const isMatch = await verifyPassword(password, studentUser.password_hash);
        if (isMatch) {
          await resetRateLimit(ip, db);
          const exp = Math.floor(Date.now() / 1000) + 86400; // 24h
          const token = await signSessionToken({
            id: studentUser.id,
            email: studentUser.email,
            name: studentUser.full_name,
            role: "student",
            exp,
          }, resolvedEnv);

          return json(
            { ok: true, role: "student", redirectTo: "/student" },
            200,
            { "Set-Cookie": createSessionCookie(token) }
          );
        } else {
          await recordFailedAttempt(ip, db);
          return json({ ok: false, error: "Invalid credentials" }, 401);
        }
      }

      // Neither staff nor student
      await recordFailedAttempt(ip, db);
      return json({ ok: false, error: "Invalid credentials" }, 401);
    } catch (err) {
      if (err instanceof Error && err.message.includes("PORTAL_AUTH_SECRET")) {
        return json({ ok: false, error: "Authentication service misconfigured" }, 503);
      }
      return json({ ok: false, error: "Invalid request format" }, 400);
    }
  }

  // 2. GET /api/portal/me
  if (path === "/api/portal/me" && request.method === "GET") {
    const rawCookie = parseSessionCookie(request);
    if (!rawCookie) {
      return json({ ok: false, error: "Unauthorized" }, 401);
    }
    const session = await verifySessionToken(rawCookie, resolvedEnv);
    if (!session) {
      return json({ ok: false, error: "Session expired or invalid" }, 401, {
        "Set-Cookie": clearSessionCookie(),
      });
    }

    if (session.role === "student") {
      let student: PortalStudentRecord | null = null;
      if (db) {
        try {
          student = await db.prepare("SELECT * FROM portal_students WHERE id = ?").bind(session.id).first();
        } catch {
          return json({ ok: false, error: "Student portal database read failed." }, 503);
        }
      } else {
        student = memStudents.get(session.id) || null;
      }

      if (!student || student.active === 0) {
        return json({ ok: false, error: "Student account inactive" }, 401, {
          "Set-Cookie": clearSessionCookie(),
        });
      }

      let parsedData: any = {};
      try {
        parsedData = typeof student.data === "string" ? JSON.parse(student.data) : student.data;
      } catch {
        parsedData = {};
      }

      const decryptedCreds = await decryptCredentialsForOwner(
        parsedData?.universityCredentials,
        student.id,
        resolvedEnv
      );

      const normalized = normalizeStudentRecord({
        ...parsedData,
        universityCredentials: decryptedCreds,
        id: student.id,
        name: student.full_name,
        email: student.email,
        phone: student.phone,
        createdAt: student.created_at,
        updatedAt: student.updated_at,
      });

      return json({
        ok: true,
        role: "student",
        user: {
          id: normalized.id,
          name: normalized.name,
          email: normalized.email,
          phone: normalized.phone,
          role: "student",
        },
        data: normalized,
      });
    } else {
      // Staff
      let staff: PortalStaffRecord | null = null;
      if (db) {
        staff = await db.prepare("SELECT * FROM portal_staff WHERE id = ?").bind(session.id).first();
      } else {
        staff = memStaff.get(session.email) || null;
      }

      if (!staff || staff.active === 0) {
        return json({ ok: false, error: "Staff account inactive" }, 401, {
          "Set-Cookie": clearSessionCookie(),
        });
      }

      return json({
        ok: true,
        role: staff.role || "admin",
        user: {
          id: staff.id,
          name: staff.name,
          email: staff.email,
          role: staff.role,
          phone: staff.phone,
        },
        data: null,
      });
    }
  }

  // 3. POST /api/portal/logout
  if (path === "/api/portal/logout" && request.method === "POST") {
    return json({ ok: true }, 200, {
      "Set-Cookie": clearSessionCookie(),
    });
  }

  // 4. GET /api/portal/admin/students
  if (path === "/api/portal/admin/students" && request.method === "GET") {
    const rawCookie = parseSessionCookie(request);
    const session = rawCookie ? await verifySessionToken(rawCookie, resolvedEnv) : null;
    if (!session || session.role === "student") {
      return json({ ok: false, error: "Forbidden: Staff access required" }, 403);
    }

    let students: any[] = [];
    if (db) {
      const rows = await db.prepare("SELECT * FROM portal_students ORDER BY created_at DESC").all();
      students = (rows.results || []).map((row: any) => {
        let details: any = {};
        try {
          details = typeof row.data === "string" ? JSON.parse(row.data) : row.data;
        } catch {
          details = {};
        }
        return normalizeStudentRecord({
          ...details,
          universityCredentials: maskCredentialsForList(details?.universityCredentials),
          id: row.id,
          name: row.full_name,
          email: row.email,
          phone: row.phone,
          createdAt: row.created_at,
          updatedAt: row.updated_at,
        });
      });
    } else {
      students = Array.from(memStudents.values()).map((s) => {
        let details: any = {};
        try {
          details = JSON.parse(s.data);
        } catch {
          details = {};
        }
        return normalizeStudentRecord({
          ...details,
          universityCredentials: maskCredentialsForList(details?.universityCredentials),
          id: s.id,
          name: s.full_name,
          email: s.email,
          phone: s.phone,
          createdAt: s.created_at,
          updatedAt: s.updated_at,
        });
      });
    }

    if (isConsultantRole(session.role)) {
      students = students.filter((s) => isStudentAssignedToSession(s, session));
    }

    return json({ ok: true, students });
  }

      // 5. POST /api/portal/admin/students
  if (path === "/api/portal/admin/students" && request.method === "POST") {
    const rawCookie = parseSessionCookie(request);
    const session = rawCookie ? await verifySessionToken(rawCookie, resolvedEnv) : null;
    if (!session || session.role === "student") {
      return json({ ok: false, error: "Forbidden: Staff access required" }, 403);
    }

    try {
      const studentPayload = await request.json() as any;
      const id = (studentPayload.id || `EB-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`).trim();
      const fullName = (studentPayload.name || studentPayload.full_name || "").trim();
      const email = (studentPayload.email || "").trim().toLowerCase();
      const phone = (studentPayload.phone || "").trim();
      const rawPass = String(studentPayload.portalPassword || studentPayload.password || "").trim();
      const password = rawPass || bytesToHex(crypto.getRandomValues(new Uint8Array(12)));
      const passwordHash = await hashPassword(password);
      const now = new Date().toISOString();

      const { id: _i, name: _n, email: _e, phone: _p, password: _pw, portalPassword: _pp, ...restData } = studentPayload;
      if (Array.isArray(restData.universityCredentials)) {
        const enc = await encryptCredentialsForStorage(
          restData.universityCredentials,
          id,
          [],
          resolvedEnv
        );
        if (!enc.ok) {
          return json({ ok: false, error: enc.error }, 503);
        }
        restData.universityCredentials = enc.credentials;
      }
      const dataToPersist = sanitizeStudentProfileData({
        ...restData,
        passwordConfigured: true,
        passwordUpdatedAt: now,
      });

      if (db) {
        await db.prepare(`
          INSERT INTO portal_students (id, full_name, email, password_hash, phone, active, created_at, updated_at, data)
          VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?)
        `).bind(id, fullName, email, passwordHash, phone, now, now, JSON.stringify(dataToPersist)).run();
      } else {
        memStudents.set(id, {
          id,
          full_name: fullName,
          email,
          password_hash: passwordHash,
          phone,
          active: 1,
          created_at: now,
          updated_at: now,
          data: JSON.stringify(dataToPersist),
        });
      }

      const normalized = normalizeStudentRecord({
        ...dataToPersist,
        id,
        name: fullName,
        email,
        phone,
        createdAt: now,
        updatedAt: now,
      });
      return json(
        {
          ok: true,
          student: normalized,
          ...(rawPass ? {} : { temporaryPassword: password }),
        },
        201
      );
    } catch (err: any) {
      return json({ ok: false, error: err?.message || "Failed to create student" }, 400);
    }
  }

  // 6. PUT /api/portal/admin/students/:id
  const studentPutMatch = path.match(/^\/api\/portal\/admin\/students\/([^/]+)$/);
  if (studentPutMatch && request.method === "PUT") {
    const rawCookie = parseSessionCookie(request);
    const session = rawCookie ? await verifySessionToken(rawCookie, resolvedEnv) : null;
    if (!session || session.role === "student") {
      return json({ ok: false, error: "Forbidden: Staff access required" }, 403);
    }

    const rawId = studentPutMatch[1];
    if (!rawId) return json({ ok: false, error: "Missing student ID" }, 400);
    const studentId = decodeURIComponent(rawId);
    try {
      const updatePayload = await request.json() as any;
      const fullName = updatePayload.name || updatePayload.full_name;
      const email = updatePayload.email ? updatePayload.email.trim().toLowerCase() : undefined;
      const phone = updatePayload.phone;
      const now = new Date().toISOString();
      const candidatePass = typeof updatePayload.portalPassword === "string" && updatePayload.portalPassword.trim()
        ? updatePayload.portalPassword.trim()
        : (typeof updatePayload.password === "string" && updatePayload.password.trim() ? updatePayload.password.trim() : undefined);

      const { id: _i, name: _n, email: _e, phone: _p, password: _pw, portalPassword: _pp, ...cleanData } = updatePayload;

      let finalStudent: any;
      if (db) {
        const existing = await db.prepare("SELECT * FROM portal_students WHERE id = ?").bind(studentId).first();
        if (!existing) {
          return json({ ok: false, error: "Student not found" }, 404);
        }

        let existingData: any = {};
        try {
          existingData = typeof existing.data === "string" ? JSON.parse(existing.data) : existing.data;
        } catch {
          existingData = {};
        }

        if (isConsultantRole(session.role) && !isStudentAssignedToSession(existingData, session)) {
          return json({ ok: false, error: "Forbidden: Student is not assigned to this consultant" }, 403);
        }

        const shouldUpdatePass = Boolean(candidatePass);
        const passwordHash = shouldUpdatePass && candidatePass ? await hashPassword(candidatePass) : existing.password_hash;

        if (Array.isArray(cleanData.universityCredentials)) {
          const enc = await encryptCredentialsForStorage(
            cleanData.universityCredentials,
            studentId,
            Array.isArray(existingData.universityCredentials) ? existingData.universityCredentials : [],
            resolvedEnv
          );
          if (!enc.ok) {
            return json({ ok: false, error: enc.error }, 503);
          }
          cleanData.universityCredentials = enc.credentials;
        }

        const mergedData = sanitizeStudentProfileData({
          ...existingData,
          ...cleanData,
          ...(shouldUpdatePass && candidatePass
            ? { passwordConfigured: true, passwordUpdatedAt: now }
            : {}),
        });
        const finalName = fullName || existing.full_name;
        const finalEmail = email || existing.email;
        const finalPhone = phone || existing.phone;

        await db.prepare(`
          UPDATE portal_students
          SET full_name = ?, email = ?, password_hash = ?, phone = ?, updated_at = ?, data = ?
          WHERE id = ?
        `).bind(finalName, finalEmail, passwordHash, finalPhone, now, JSON.stringify(mergedData), studentId).run();

        finalStudent = normalizeStudentRecord({
          ...mergedData,
          id: studentId,
          name: finalName,
          email: finalEmail,
          phone: finalPhone,
          createdAt: existing.created_at,
          updatedAt: now,
        });
      } else {
        const existing = memStudents.get(studentId);
        if (!existing) return json({ ok: false, error: "Student not found" }, 404);

        let existingData: any = {};
        try {
          existingData = JSON.parse(existing.data);
        } catch {
          existingData = {};
        }

        if (isConsultantRole(session.role) && !isStudentAssignedToSession(existingData, session)) {
          return json({ ok: false, error: "Forbidden: Student is not assigned to this consultant" }, 403);
        }

        const shouldUpdatePass = Boolean(candidatePass);
        if (shouldUpdatePass && candidatePass) {
          existing.password_hash = await hashPassword(candidatePass);
        }

        const mergedData = sanitizeStudentProfileData({
          ...existingData,
          ...cleanData,
          ...(shouldUpdatePass && candidatePass
            ? { passwordConfigured: true, passwordUpdatedAt: now }
            : {}),
        });

        existing.full_name = fullName || existing.full_name;
        existing.email = email || existing.email;
        existing.phone = phone || existing.phone;
        existing.updated_at = now;
        existing.data = JSON.stringify(mergedData);

        finalStudent = normalizeStudentRecord({
          ...mergedData,
          id: studentId,
          name: existing.full_name,
          email: existing.email,
          phone: existing.phone,
          createdAt: existing.created_at,
          updatedAt: now,
        });
      }

      return json({ ok: true, student: finalStudent });
    } catch (err: any) {
      return json({ ok: false, error: err?.message || "Failed to update student" }, 400);
    }
  }

  // 7. DELETE /api/portal/admin/students/:id
  const studentDeleteMatch = path.match(/^\/api\/portal\/admin\/students\/([^/]+)$/);
  if (studentDeleteMatch && request.method === "DELETE") {
    const rawCookie = parseSessionCookie(request);
    const session = rawCookie ? await verifySessionToken(rawCookie, resolvedEnv) : null;
    if (!session || session.role === "student" || isConsultantRole(session.role)) {
      return json({ ok: false, error: "Forbidden: Super Admin access required" }, 403);
    }

    const rawId = studentDeleteMatch[1];
    if (!rawId) return json({ ok: false, error: "Missing student ID" }, 400);
    const studentId = decodeURIComponent(rawId);
    if (db) {
      await db.prepare("DELETE FROM portal_students WHERE id = ?").bind(studentId).run();
    } else {
      memStudents.delete(studentId);
    }

    return json({ ok: true });
  }

  // 8. POST /api/portal/student/update (Self-update with D1 persistence & fee protection)
  if (path === "/api/portal/student/update" && request.method === "POST") {
    const rawCookie = parseSessionCookie(request);
    const session = rawCookie ? await verifySessionToken(rawCookie, resolvedEnv) : null;
    if (!session || session.role !== "student") {
      return json({ ok: false, error: "Forbidden: Student access required" }, 403);
    }

    try {
      const updateData = await request.json() as any;
      const studentId = session.id;
      const now = new Date().toISOString();

      if (db) {
        const existing = await db.prepare("SELECT * FROM portal_students WHERE id = ?").bind(studentId).first();
        if (!existing) return json({ ok: false, error: "Student not found" }, 404);

        let existingData: any = {};
        try {
          existingData = typeof existing.data === "string" ? JSON.parse(existing.data) : (existing.data || {});
        } catch {
          existingData = {};
        }

        // Lock financial totals against tampering (staff-only authority)
        const lockedFinancials = existingData.financials || {
          totalServiceFee: 150000,
          totalPaid: 100000,
          totalDue: 50000,
          currentDue: 50000,
          currency: "BDT",
          paymentHistory: [],
        };

        // If student submitted a new payment receipt, enforce 'Pending Verification'
        let safePaymentHistory = lockedFinancials.paymentHistory || [];
        if (updateData.financials?.paymentHistory && Array.isArray(updateData.financials.paymentHistory)) {
          safePaymentHistory = updateData.financials.paymentHistory.map((p: any) => {
            const isExisting = (lockedFinancials.paymentHistory || []).some((ep: any) => ep.id === p.id && ep.status === "Verified");
            return isExisting ? p : { ...p, status: "Pending Verification" };
          });
        }

        const safeFinancials = {
          ...lockedFinancials,
          paymentHistory: safePaymentHistory,
        };

        const validated = extractAndValidateStudentUpdates(updateData, existingData);
        if (!validated.ok) {
          return json({ ok: false, error: validated.error }, 400);
        }

        if (Array.isArray(validated.allowedUpdates["universityCredentials"])) {
          const enc = await encryptCredentialsForStorage(
            validated.allowedUpdates["universityCredentials"] as Array<Record<string, unknown>>,
            studentId,
            Array.isArray(existingData.universityCredentials) ? existingData.universityCredentials : [],
            resolvedEnv
          );
          if (!enc.ok) {
            return json({ ok: false, error: enc.error }, 503);
          }
          validated.allowedUpdates["universityCredentials"] = enc.credentials;
        }

        const merged = sanitizeStudentProfileData({
          ...existingData,
          ...validated.allowedUpdates,
          financials: safeFinancials,
        });

        const finalPhone = updateData.phone || existing.phone;
        const finalName = updateData.name || existing.full_name;

        try {
          await db.prepare(`
            UPDATE portal_students
            SET full_name = ?, phone = ?, updated_at = ?, data = ?
            WHERE id = ?
          `).bind(finalName, finalPhone, now, JSON.stringify(merged), studentId).run();
        } catch {
          return json({ ok: false, error: "Student portal database write failed." }, 503);
        }

        const decryptedCreds = await decryptCredentialsForOwner(
          merged["universityCredentials"],
          studentId,
          resolvedEnv
        );

        const student = normalizeStudentRecord({
          ...merged,
          universityCredentials: decryptedCreds,
          id: studentId,
          name: finalName,
          email: existing.email,
          phone: finalPhone,
          updatedAt: now,
        });

        return json({ ok: true, student, data: student });
      } else {
        const existing = memStudents.get(studentId);
        if (!existing) return json({ ok: false, error: "Student not found" }, 404);

        let existingData: any = {};
        try {
          existingData = JSON.parse(existing.data);
        } catch {
          existingData = {};
        }

        const lockedFinancials = existingData.financials || {
          totalServiceFee: 150000,
          totalPaid: 100000,
          totalDue: 50000,
          currentDue: 50000,
          currency: "BDT",
          paymentHistory: [],
        };

        let safePaymentHistory = lockedFinancials.paymentHistory || [];
        if (updateData.financials?.paymentHistory && Array.isArray(updateData.financials.paymentHistory)) {
          safePaymentHistory = updateData.financials.paymentHistory.map((p: any) => {
            const isExisting = (lockedFinancials.paymentHistory || []).some((ep: any) => ep.id === p.id && ep.status === "Verified");
            return isExisting ? p : { ...p, status: "Pending Verification" };
          });
        }

        const safeFinancials = {
          ...lockedFinancials,
          paymentHistory: safePaymentHistory,
        };

        const validated = extractAndValidateStudentUpdates(updateData, existingData);
        if (!validated.ok) {
          return json({ ok: false, error: validated.error }, 400);
        }

        if (Array.isArray(validated.allowedUpdates["universityCredentials"])) {
          const enc = await encryptCredentialsForStorage(
            validated.allowedUpdates["universityCredentials"] as Array<Record<string, unknown>>,
            studentId,
            Array.isArray(existingData.universityCredentials) ? existingData.universityCredentials : [],
            resolvedEnv
          );
          if (!enc.ok) {
            return json({ ok: false, error: enc.error }, 503);
          }
          validated.allowedUpdates["universityCredentials"] = enc.credentials;
        }

        const merged = sanitizeStudentProfileData({
          ...existingData,
          ...validated.allowedUpdates,
          financials: safeFinancials,
        });

        existing.updated_at = now;
        if (updateData.phone) existing.phone = updateData.phone;
        if (updateData.name) existing.full_name = updateData.name;
        existing.data = JSON.stringify(merged);

        const decryptedCreds = await decryptCredentialsForOwner(
          merged["universityCredentials"],
          studentId,
          resolvedEnv
        );

        const student = normalizeStudentRecord({
          ...merged,
          universityCredentials: decryptedCreds,
          id: studentId,
          name: existing.full_name,
          email: existing.email,
          phone: existing.phone,
          updatedAt: now,
        });

        return json({ ok: true, student, data: student });
      }
    } catch (err: any) {
      return json({ ok: false, error: err?.message || "Failed to update profile" }, 400);
    }
  }

  // 9. POST /api/portal/student/change-password (Self-service with D1 record sync)
  if (path === "/api/portal/student/change-password" && request.method === "POST") {
    const rawCookie = parseSessionCookie(request);
    const session = rawCookie ? await verifySessionToken(rawCookie, resolvedEnv) : null;
    if (!session || session.role !== "student") {
      return json({ ok: false, error: "Forbidden: Student access required" }, 403);
    }

    try {
      const { currentPassword, newPassword, confirmPassword } = await request.json() as any;
      if (!currentPassword) {
        return json({ ok: false, error: "Current password is required" }, 400);
      }
      if (!newPassword || typeof newPassword !== "string" || newPassword.length < 8) {
        return json({ ok: false, error: "New password must be at least 8 characters long" }, 400);
      }
      if (confirmPassword && newPassword !== confirmPassword) {
        return json({ ok: false, error: "Passwords do not match" }, 400);
      }

      const studentId = session.id;
      const now = new Date().toISOString();
      const newHash = await hashPassword(newPassword);

      if (db) {
        const studentRow = await db.prepare("SELECT * FROM portal_students WHERE id = ?").bind(studentId).first();
        if (!studentRow) return json({ ok: false, error: "Student not found" }, 404);

        const isValid = await verifyPassword(currentPassword, studentRow.password_hash);
        if (!isValid) {
          return json({ ok: false, error: "Incorrect current password" }, 400);
        }

        let existingData: any = {};
        try {
          existingData = typeof studentRow.data === "string" ? JSON.parse(studentRow.data) : (studentRow.data || {});
        } catch {
          existingData = {};
        }

        const newLog = {
          id: `log-${Date.now()}`,
          title: "Portal password updated by student",
          description: "Student updated their portal authentication password.",
          timestamp: new Date().toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }),
          category: "security",
        };

        const existingLogs = Array.isArray(existingData.activityLog) ? existingData.activityLog : (Array.isArray(existingData.activityLogs) ? existingData.activityLogs : []);
        const updatedLogs = [newLog, ...existingLogs];

        const mergedData = sanitizeStudentProfileData({
          ...existingData,
          passwordConfigured: true,
          passwordUpdatedAt: now,
          activityLog: updatedLogs,
          activityLogs: updatedLogs,
        });

        await db.prepare(`
          UPDATE portal_students
          SET password_hash = ?, updated_at = ?, data = ?
          WHERE id = ?
        `).bind(newHash, now, JSON.stringify(mergedData), studentId).run();

        return json({ ok: true, message: "Portal password updated successfully" });
      } else {
        const memStudent = memStudents.get(studentId);
        if (!memStudent) return json({ ok: false, error: "Student not found" }, 404);

        const isValid = await verifyPassword(currentPassword, memStudent.password_hash);
        if (!isValid) {
          return json({ ok: false, error: "Incorrect current password" }, 400);
        }

        let existingData: any = {};
        try {
          existingData = JSON.parse(memStudent.data);
        } catch {
          existingData = {};
        }

        const newLog = {
          id: `log-${Date.now()}`,
          title: "Portal password updated by student",
          description: "Student updated their portal authentication password.",
          timestamp: new Date().toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }),
          category: "security",
        };

        const existingLogs = Array.isArray(existingData.activityLog) ? existingData.activityLog : (Array.isArray(existingData.activityLogs) ? existingData.activityLogs : []);
        const updatedLogs = [newLog, ...existingLogs];

        const mergedData = sanitizeStudentProfileData({
          ...existingData,
          passwordConfigured: true,
          passwordUpdatedAt: now,
          activityLog: updatedLogs,
          activityLogs: updatedLogs,
        });

        memStudent.password_hash = newHash;
        memStudent.updated_at = now;
        memStudent.data = JSON.stringify(mergedData);

        return json({ ok: true, message: "Portal password updated successfully" });
      }
    } catch (err: any) {
      return json({ ok: false, error: err?.message || "Failed to update password" }, 400);
    }
  }

  // 10. GET /api/cms/config (Public fast CMS config read)
  if (path === "/api/cms/config" && request.method === "GET") {
    const config = await loadCmsConfig(db);
    return json(
      { ok: true, config },
      200,
      { "Cache-Control": "public, max-age=30, stale-while-revalidate=60" }
    );
  }

  // 11. PUT /api/portal/admin/cms (Admin-only CMS publish endpoint)
  if (path === "/api/portal/admin/cms" && request.method === "PUT") {
    const rawCookie = parseSessionCookie(request);
    const session = rawCookie ? await verifySessionToken(rawCookie, resolvedEnv) : null;
    if (!session || session.role === "student" || isConsultantRole(session.role)) {
      return json({ ok: false, error: "Forbidden: Super Admin access required" }, 403);
    }

    try {
      const body = await request.json();
      const savedConfig = await saveCmsConfig(db, body);
      return json({ ok: true, config: savedConfig });
    } catch (err: any) {
      return json({ ok: false, error: err?.message || "Failed to publish CMS configuration" }, 400);
    }
  }

  // 12. GET /api/portal/admin/staff (List all D1 staff/co-admin accounts)
  if (path === "/api/portal/admin/staff" && request.method === "GET") {
    const rawCookie = parseSessionCookie(request);
    const session = rawCookie ? await verifySessionToken(rawCookie, resolvedEnv) : null;
    if (!session || session.role === "student" || isConsultantRole(session.role)) {
      return json({ ok: false, error: "Forbidden: Admin access required" }, 403);
    }

    let staff: any[] = [];
    if (db) {
      const rows = await db.prepare("SELECT id, name, email, role, phone, active, created_at FROM portal_staff ORDER BY created_at ASC").all();
      staff = (rows.results || []).map(mapStaffRow);
    } else {
      staff = Array.from(memStaff.values()).map(mapStaffRow);
    }

    return json({ ok: true, staff });
  }

  // 13. POST /api/portal/admin/staff (Create new staff/co-admin in D1)
  if (path === "/api/portal/admin/staff" && request.method === "POST") {
    const rawCookie = parseSessionCookie(request);
    const session = rawCookie ? await verifySessionToken(rawCookie, resolvedEnv) : null;
    if (!session || session.role === "student" || isConsultantRole(session.role)) {
      return json({ ok: false, error: "Forbidden: Admin access required" }, 403);
    }

    try {
      const payload = (await request.json()) as any;
      const name = String(payload.name || "").trim();
      const email = String(payload.email || "").trim().toLowerCase();
      const password = String(payload.password || "");
      const role = String(payload.role || "Senior Counselor").trim();
      const phone = String(payload.phone || "").trim();
      const active = payload.status === "Inactive" || payload.active === 0 ? 0 : 1;

      if (!name || !email) {
        return json({ ok: false, error: "Staff name and email are required" }, 400);
      }
      if (!password || password.length < 6) {
        return json({ ok: false, error: "Staff password must be at least 6 characters" }, 400);
      }

      const id = String(payload.id || `staff-${Date.now()}`).trim();
      const passwordHash = await hashPassword(password);
      const now = new Date().toISOString();

      if (db) {
        const dup = await db.prepare("SELECT id FROM portal_staff WHERE lower(email) = ?").bind(email).first();
        if (dup) {
          return json({ ok: false, error: "A staff account with this email already exists" }, 409);
        }
        await db.prepare(`
          INSERT INTO portal_staff (id, name, email, password_hash, role, phone, active, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `).bind(id, name, email, passwordHash, role, phone, active, now).run();
      } else {
        if (memStaff.has(email)) {
          return json({ ok: false, error: "A staff account with this email already exists" }, 409);
        }
        memStaff.set(email, {
          id,
          name,
          email,
          password_hash: passwordHash,
          role,
          phone,
          active,
          created_at: now,
        });
      }

      return json({
        ok: true,
        staff: mapStaffRow({ id, name, email, role, phone, active, created_at: now }),
      }, 201);
    } catch (err: any) {
      return json({ ok: false, error: err?.message || "Failed to create staff account" }, 400);
    }
  }

  // 14. PUT /api/portal/admin/staff/:id (Update staff profile, role, status, or password)
  const staffPutMatch = path.match(/^\/api\/portal\/admin\/staff\/([^/]+)$/);
  if (staffPutMatch && request.method === "PUT") {
    const rawCookie = parseSessionCookie(request);
    const session = rawCookie ? await verifySessionToken(rawCookie, resolvedEnv) : null;
    if (!session || session.role === "student") {
      return json({ ok: false, error: "Forbidden: Staff access required" }, 403);
    }

    const staffId = decodeURIComponent(staffPutMatch[1] || "");
    if (!staffId) return json({ ok: false, error: "Missing staff ID" }, 400);

    try {
      const payload = (await request.json()) as any;
      const newPass = typeof payload.newPassword === "string" && payload.newPassword.trim()
        ? payload.newPassword.trim()
        : (typeof payload.password === "string" && payload.password.trim() ? payload.password.trim() : "");

      if (newPass && newPass.length < 6) {
        return json({ ok: false, error: "Password must be at least 6 characters" }, 400);
      }

      if (db) {
        const existing = await db.prepare("SELECT * FROM portal_staff WHERE id = ?").bind(staffId).first();
        if (!existing) return json({ ok: false, error: "Staff member not found" }, 404);

        if (payload.currentPassword) {
          const validCur = await verifyPassword(String(payload.currentPassword), existing.password_hash);
          if (!validCur) return json({ ok: false, error: "Current password is incorrect" }, 400);
        }

        const nextName = payload.name !== undefined ? String(payload.name).trim() : existing.name;
        const nextEmail = payload.email !== undefined ? String(payload.email).trim().toLowerCase() : existing.email;
        const nextRole = payload.role !== undefined ? String(payload.role).trim() : existing.role;
        const nextPhone = payload.phone !== undefined ? String(payload.phone).trim() : existing.phone;
        const nextActive = payload.status !== undefined
          ? (payload.status === "Inactive" ? 0 : 1)
          : (payload.active !== undefined ? (payload.active ? 1 : 0) : existing.active);

        if ((existing.role === "admin" || existing.role === "Super Admin") && existing.active === 1) {
          const losingAdmin = nextActive === 0 || (nextRole !== "admin" && nextRole !== "Super Admin");
          if (losingAdmin) {
            const adminCountRow = await db.prepare(
              "SELECT COUNT(*) as cnt FROM portal_staff WHERE active = 1 AND (role = 'admin' OR role = 'Super Admin')"
            ).first();
            if ((adminCountRow?.cnt || 0) <= 1) {
              return json({ ok: false, error: "Cannot deactivate or demote the last active Super Admin" }, 400);
            }
          }
        }

        const nextPassHash = newPass ? await hashPassword(newPass) : existing.password_hash;

        await db.prepare(`
          UPDATE portal_staff
          SET name = ?, email = ?, password_hash = ?, role = ?, phone = ?, active = ?
          WHERE id = ?
        `).bind(nextName, nextEmail, nextPassHash, nextRole, nextPhone, nextActive, staffId).run();

        return json({
          ok: true,
          staff: mapStaffRow({
            id: staffId,
            name: nextName,
            email: nextEmail,
            role: nextRole,
            phone: nextPhone,
            active: nextActive,
            created_at: existing.created_at,
          }),
        });
      } else {
        const entries = Array.from(memStaff.entries());
        const found = entries.find(([, v]) => v.id === staffId);
        if (!found) return json({ ok: false, error: "Staff member not found" }, 404);
        const [oldKey, existing] = found;

        if (payload.currentPassword) {
          const validCur = await verifyPassword(String(payload.currentPassword), existing.password_hash);
          if (!validCur) return json({ ok: false, error: "Current password is incorrect" }, 400);
        }

        const nextName = payload.name !== undefined ? String(payload.name).trim() : existing.name;
        const nextEmail = payload.email !== undefined ? String(payload.email).trim().toLowerCase() : existing.email;
        const nextRole = payload.role !== undefined ? String(payload.role).trim() : existing.role;
        const nextPhone = payload.phone !== undefined ? String(payload.phone).trim() : existing.phone;
        const nextActive = payload.status !== undefined
          ? (payload.status === "Inactive" ? 0 : 1)
          : (payload.active !== undefined ? (payload.active ? 1 : 0) : existing.active);

        if ((existing.role === "admin" || existing.role === "Super Admin") && existing.active === 1) {
          const losingAdmin = nextActive === 0 || (nextRole !== "admin" && nextRole !== "Super Admin");
          if (losingAdmin) {
            const activeAdmins = entries.filter(
              ([, v]) => v.active === 1 && (v.role === "admin" || v.role === "Super Admin")
            );
            if (activeAdmins.length <= 1) {
              return json({ ok: false, error: "Cannot deactivate or demote the last active Super Admin" }, 400);
            }
          }
        }

        const nextPassHash = newPass ? await hashPassword(newPass) : existing.password_hash;
        const updatedRecord: PortalStaffRecord = {
          ...existing,
          name: nextName,
          email: nextEmail,
          role: nextRole,
          phone: nextPhone,
          active: nextActive,
          password_hash: nextPassHash,
        };
        if (oldKey !== nextEmail) memStaff.delete(oldKey);
        memStaff.set(nextEmail, updatedRecord);

        return json({ ok: true, staff: mapStaffRow(updatedRecord) });
      }
    } catch (err: any) {
      return json({ ok: false, error: err?.message || "Failed to update staff account" }, 400);
    }
  }

  // 15. DELETE /api/portal/admin/staff/:id (Delete staff member, guarding self & last admin)
  const staffDeleteMatch = path.match(/^\/api\/portal\/admin\/staff\/([^/]+)$/);
  if (staffDeleteMatch && request.method === "DELETE") {
    const rawCookie = parseSessionCookie(request);
    const session = rawCookie ? await verifySessionToken(rawCookie, resolvedEnv) : null;
    if (!session || session.role === "student") {
      return json({ ok: false, error: "Forbidden: Staff access required" }, 403);
    }

    const staffId = decodeURIComponent(staffDeleteMatch[1] || "");
    if (!staffId) return json({ ok: false, error: "Missing staff ID" }, 400);

    if (session.id === staffId) {
      return json({ ok: false, error: "Cannot delete your own active account" }, 400);
    }

    if (db) {
      const target = await db.prepare("SELECT * FROM portal_staff WHERE id = ?").bind(staffId).first();
      if (!target) return json({ ok: false, error: "Staff member not found" }, 404);

      if ((target.role === "admin" || target.role === "Super Admin") && target.active === 1) {
        const adminCountRow = await db.prepare(
          "SELECT COUNT(*) as cnt FROM portal_staff WHERE active = 1 AND (role = 'admin' OR role = 'Super Admin')"
        ).first();
        if ((adminCountRow?.cnt || 0) <= 1) {
          return json({ ok: false, error: "Cannot delete the last active Super Admin" }, 400);
        }
      }

      await db.prepare("DELETE FROM portal_staff WHERE id = ?").bind(staffId).run();
    } else {
      const entries = Array.from(memStaff.entries());
      const found = entries.find(([, v]) => v.id === staffId);
      if (!found) return json({ ok: false, error: "Staff member not found" }, 404);
      const [key, target] = found;

      if ((target.role === "admin" || target.role === "Super Admin") && target.active === 1) {
        const activeAdmins = entries.filter(
          ([, v]) => v.active === 1 && (v.role === "admin" || v.role === "Super Admin")
        );
        if (activeAdmins.length <= 1) {
          return json({ ok: false, error: "Cannot delete the last active Super Admin" }, 400);
        }
      }
      memStaff.delete(key);
    }

    return json({ ok: true });
  }

  // 16. /api/admin/users (Unified Admin-only CRUD for Students & Consultants)
  if (path === "/api/admin/users") {
    const rawCookie = parseSessionCookie(request);
    const session = rawCookie ? await verifySessionToken(rawCookie, resolvedEnv) : null;
    if (!session || session.role === "student" || isConsultantRole(session.role)) {
      return json({ ok: false, error: "Forbidden: Super Admin access required" }, 403);
    }

    if (request.method === "GET") {
      let students: any[] = [];
      let consultants: any[] = [];
      if (db) {
        const sRows = await db.prepare("SELECT * FROM portal_students ORDER BY created_at DESC").all();
        students = (sRows.results || []).map((row: any) => {
          let details: any = {};
          try {
            details = typeof row.data === "string" ? JSON.parse(row.data) : row.data;
          } catch {
            details = {};
          }
          return normalizeStudentRecord({
            ...details,
            universityCredentials: maskCredentialsForList(details?.universityCredentials),
            id: row.id,
            name: row.full_name,
            email: row.email,
            phone: row.phone,
            active: row.active,
            createdAt: row.created_at,
            updatedAt: row.updated_at,
          });
        });
        const stRows = await db.prepare("SELECT id, name, email, role, phone, active, created_at FROM portal_staff ORDER BY created_at ASC").all();
        consultants = (stRows.results || []).map(mapStaffRow);
      } else {
        students = Array.from(memStudents.values()).map((row) => {
          let details: any = {};
          try { details = JSON.parse(row.data); } catch { details = {}; }
          return normalizeStudentRecord({
            ...details,
            universityCredentials: maskCredentialsForList(details?.universityCredentials),
            id: row.id,
            name: row.full_name,
            email: row.email,
            phone: row.phone,
            active: row.active,
            createdAt: row.created_at,
            updatedAt: row.updated_at,
          });
        });
        consultants = Array.from(memStaff.values()).map(mapStaffRow);
      }
      return json({ ok: true, students, consultants });
    }

    if (request.method === "POST") {
      try {
        const payload = (await request.json()) as any;
        const accountType = String(payload.role || payload.accountType || "student").toLowerCase();
        const email = String(payload.email || "").trim().toLowerCase();
        const password = String(payload.password || "");
        const fullName = String(payload.name || payload.fullName || "").trim();
        const phone = String(payload.phone || "").trim();
        const now = new Date().toISOString();

        if (!email || !fullName || password.length < 8) {
          return json({ ok: false, error: "Full name, login email, and password (min 8 chars) are required" }, 400);
        }

        const passwordHash = await hashPassword(password);
        if (accountType === "consultant" || accountType === "admin") {
          const staffId = String(payload.id || `${accountType}-${Date.now()}`).trim();
          const roleLabel = accountType === "consultant" ? "consultant" : "admin";
          if (db) {
            const dup = await db.prepare("SELECT id FROM portal_staff WHERE lower(email) = ?").bind(email).first();
            if (dup) return json({ ok: false, error: "Account with this email already exists" }, 409);
            await db.prepare(
              "INSERT INTO portal_staff (id, name, email, password_hash, role, phone, active, created_at) VALUES (?, ?, ?, ?, ?, ?, 1, ?)"
            ).bind(staffId, fullName, email, passwordHash, roleLabel, phone, now).run();
          } else {
            if (memStaff.has(email)) return json({ ok: false, error: "Account with this email already exists" }, 409);
            memStaff.set(email, {
              id: staffId,
              name: fullName,
              email,
              password_hash: passwordHash,
              role: roleLabel,
              phone,
              active: 1,
              created_at: now,
            });
          }
          return json({ ok: true, user: { id: staffId, name: fullName, email, role: roleLabel, phone, active: 1 } }, 201);
        } else {
          const studentId = String(payload.id || `EB-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`).trim();
          const dataObj = normalizeStudentRecord({
            id: studentId,
            name: fullName,
            email,
            phone,
            targetYear: String(payload.targetYear || "2026/27"),
            degreeLevel: payload.degreeLevel === "Bachelor" ? "Bachelor" : "Master",
            assignedConsultantId: payload.assignedConsultantId || "",
            assignedConsultantName: payload.assignedConsultantName || "",
            assignedConsultantEmail: payload.assignedConsultantEmail || "",
            assignedConsultantPhone: payload.assignedConsultantPhone || "",
            passwordConfigured: true,
            passwordUpdatedAt: now,
            financials: {
              totalServiceFee: Number(payload.totalServiceFee || 0),
              totalPaid: Number(payload.totalPaid || 0),
              totalDue: Math.max(0, Number(payload.totalServiceFee || 0) - Number(payload.totalPaid || 0)),
              currentDue: Math.max(0, Number(payload.totalServiceFee || 0) - Number(payload.totalPaid || 0)),
              currency: "BDT",
              paymentHistory: [],
            },
          });
          if (db) {
            const dup = await db.prepare("SELECT id FROM portal_students WHERE lower(email) = ? OR lower(id) = ?").bind(email, studentId.toLowerCase()).first();
            if (dup) return json({ ok: false, error: "Student with this ID or email already exists" }, 409);
            await db.prepare(
              "INSERT INTO portal_students (id, full_name, email, password_hash, phone, active, created_at, updated_at, data) VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?)"
            ).bind(studentId, fullName, email, passwordHash, phone, now, now, JSON.stringify(dataObj)).run();
          } else {
            memStudents.set(studentId, {
              id: studentId,
              full_name: fullName,
              email,
              password_hash: passwordHash,
              phone,
              active: 1,
              created_at: now,
              updated_at: now,
              data: JSON.stringify(dataObj),
            });
          }
          return json({ ok: true, user: dataObj }, 201);
        }
      } catch (err: any) {
        return json({ ok: false, error: err?.message || "Failed to create user" }, 400);
      }
    }

    if (request.method === "PATCH") {
      try {
        const payload = (await request.json()) as any;
        const id = String(payload.id || "").trim();
        const accountType = String(payload.accountType || payload.role || "student").toLowerCase();
        if (!id) return json({ ok: false, error: "User id is required" }, 400);
        const now = new Date().toISOString();

        if (accountType === "consultant" || accountType === "admin") {
          if (db) {
            const existing = await db.prepare("SELECT * FROM portal_staff WHERE id = ?").bind(id).first();
            if (!existing) return json({ ok: false, error: "Staff user not found" }, 404);
            const nextPassHash = payload.password && String(payload.password).length >= 8 ? await hashPassword(String(payload.password)) : existing.password_hash;
            const nextActive = typeof payload.active === "number" ? payload.active : existing.active;
            await db.prepare(
              "UPDATE portal_staff SET name = ?, phone = ?, active = ?, password_hash = ? WHERE id = ?"
            ).bind(payload.name || existing.name, payload.phone ?? existing.phone, nextActive, nextPassHash, id).run();
          } else {
            const found = Array.from(memStaff.entries()).find(([, v]) => v.id === id);
            if (!found) return json({ ok: false, error: "Staff user not found" }, 404);
            const [k, existing] = found;
            const nextPassHash = payload.password && String(payload.password).length >= 8 ? await hashPassword(String(payload.password)) : existing.password_hash;
            memStaff.set(k, {
              ...existing,
              name: payload.name || existing.name,
              phone: payload.phone ?? existing.phone,
              active: typeof payload.active === "number" ? payload.active : existing.active,
              password_hash: nextPassHash,
            });
          }
          return json({ ok: true });
        } else {
          if (db) {
            const existing = await db.prepare("SELECT * FROM portal_students WHERE id = ?").bind(id).first();
            if (!existing) return json({ ok: false, error: "Student not found" }, 404);
            let parsed: any = {};
            try { parsed = typeof existing.data === "string" ? JSON.parse(existing.data) : existing.data; } catch { parsed = {}; }
            const hasNewPass = payload.password && String(payload.password).length >= 8;
            const nextPassHash = hasNewPass ? await hashPassword(String(payload.password)) : existing.password_hash;
            const nextActive = typeof payload.active === "number" ? payload.active : existing.active;
            const merged = sanitizeStudentProfileData({
              ...parsed,
              ...(payload.assignedConsultantId !== undefined ? { assignedConsultantId: payload.assignedConsultantId } : {}),
              ...(payload.assignedConsultantName !== undefined ? { assignedConsultantName: payload.assignedConsultantName } : {}),
              ...(payload.assignedConsultantEmail !== undefined ? { assignedConsultantEmail: payload.assignedConsultantEmail } : {}),
              ...(payload.assignedConsultantPhone !== undefined ? { assignedConsultantPhone: payload.assignedConsultantPhone } : {}),
              ...(hasNewPass ? { passwordConfigured: true, passwordUpdatedAt: now } : {}),
            });
            await db.prepare(
              "UPDATE portal_students SET full_name = ?, phone = ?, active = ?, password_hash = ?, updated_at = ?, data = ? WHERE id = ?"
            ).bind(payload.name || existing.full_name, payload.phone ?? existing.phone, nextActive, nextPassHash, now, JSON.stringify(merged), id).run();
          } else {
            const existing = memStudents.get(id);
            if (!existing) return json({ ok: false, error: "Student not found" }, 404);
            let parsed: any = {};
            try { parsed = JSON.parse(existing.data); } catch { parsed = {}; }
            const hasNewPass = payload.password && String(payload.password).length >= 8;
            const nextPassHash = hasNewPass ? await hashPassword(String(payload.password)) : existing.password_hash;
            const merged = sanitizeStudentProfileData({
              ...parsed,
              ...(payload.assignedConsultantId !== undefined ? { assignedConsultantId: payload.assignedConsultantId } : {}),
              ...(payload.assignedConsultantName !== undefined ? { assignedConsultantName: payload.assignedConsultantName } : {}),
              ...(payload.assignedConsultantEmail !== undefined ? { assignedConsultantEmail: payload.assignedConsultantEmail } : {}),
              ...(payload.assignedConsultantPhone !== undefined ? { assignedConsultantPhone: payload.assignedConsultantPhone } : {}),
              ...(hasNewPass ? { passwordConfigured: true, passwordUpdatedAt: now } : {}),
            });
            memStudents.set(id, {
              ...existing,
              full_name: payload.name || existing.full_name,
              phone: payload.phone ?? existing.phone,
              active: typeof payload.active === "number" ? payload.active : existing.active,
              password_hash: nextPassHash,
              updated_at: now,
              data: JSON.stringify(merged),
            });
          }
          return json({ ok: true });
        }
      } catch (err: any) {
        return json({ ok: false, error: err?.message || "Failed to update user" }, 400);
      }
    }

    if (request.method === "DELETE") {
      const id = url.searchParams.get("id") || "";
      const accountType = (url.searchParams.get("type") || "student").toLowerCase();
      if (!id) return json({ ok: false, error: "User id is required" }, 400);
      if (accountType === "consultant" || accountType === "admin") {
        if (id === session.id) return json({ ok: false, error: "Cannot delete active admin" }, 400);
        if (db) {
          await db.prepare("DELETE FROM portal_staff WHERE id = ?").bind(id).run();
        } else {
          for (const [k, v] of memStaff.entries()) {
            if (v.id === id) memStaff.delete(k);
          }
        }
      } else {
        if (db) {
          await db.prepare("DELETE FROM portal_students WHERE id = ?").bind(id).run();
        } else {
          memStudents.delete(id);
        }
      }
      return json({ ok: true });
    }
  }

  // 17. PUT/PATCH /api/admin/students/:id/portal (Admin or assigned Consultant full 7-section control)
  const studentPortalPatchMatch = path.match(/^\/api\/admin\/students\/([^/]+)\/portal$/);
  if (studentPortalPatchMatch && (request.method === "PUT" || request.method === "PATCH")) {
    const rawCookie = parseSessionCookie(request);
    const session = rawCookie ? await verifySessionToken(rawCookie, resolvedEnv) : null;
    if (!session || session.role === "student") {
      return json({ ok: false, error: "Forbidden: Staff access required" }, 403);
    }

    const studentId = decodeURIComponent(studentPortalPatchMatch[1] || "");
    if (!studentId) return json({ ok: false, error: "Missing student ID" }, 400);

    try {
      const rawPatch = (await request.json()) as any;
      const { password: _ppw, portalPassword: _ppp, password_hash: _pph, passwordHash: _pph2, ...patch } = rawPatch || {};
      const now = new Date().toISOString();
      if (db) {
        const existing = await db.prepare("SELECT * FROM portal_students WHERE id = ?").bind(studentId).first();
        if (!existing) return json({ ok: false, error: "Student not found" }, 404);
        let existingData: any = {};
        try { existingData = typeof existing.data === "string" ? JSON.parse(existing.data) : existing.data; } catch { existingData = {}; }
        if (!isStudentAssignedToSession(existingData, session)) {
          return json({ ok: false, error: "Forbidden: Student is not assigned to this consultant" }, 403);
        }
        const merged = sanitizeStudentProfileData({ ...existingData, ...patch, updatedAt: now });
        await db.prepare("UPDATE portal_students SET updated_at = ?, data = ? WHERE id = ?")
          .bind(now, JSON.stringify(merged), studentId).run();
        return json({ ok: true, student: normalizeStudentRecord({ ...merged, id: studentId, name: existing.full_name, email: existing.email, phone: existing.phone }) });
      } else {
        const existing = memStudents.get(studentId);
        if (!existing) return json({ ok: false, error: "Student not found" }, 404);
        let existingData: any = {};
        try { existingData = JSON.parse(existing.data); } catch { existingData = {}; }
        if (!isStudentAssignedToSession(existingData, session)) {
          return json({ ok: false, error: "Forbidden: Student is not assigned to this consultant" }, 403);
        }
        const merged = sanitizeStudentProfileData({ ...existingData, ...patch, updatedAt: now });
        memStudents.set(studentId, { ...existing, updated_at: now, data: JSON.stringify(merged) });
        return json({ ok: true, student: normalizeStudentRecord({ ...merged, id: studentId, name: existing.full_name, email: existing.email, phone: existing.phone }) });
      }
    } catch (err: any) {
      return json({ ok: false, error: err?.message || "Failed to update student portal" }, 400);
    }
  }

  return json({ ok: false, error: "Not Found" }, 404);
}
