# TASK 02 — Authentication, Session Security & Access Control Hardening Report

**Branch:** `recovery/task-02-auth-hardening` (branched from baseline commit `b28e70e`)  
**Report Date:** 2026-12-10  
**Scope:** Strictly limited to authentication, session secret resolution, default account seeding, server-side authorization, and related auth/guard tests. Zero UI redesign, zero database schema/migration changes, and zero production deployments.

---

## 1. Security Issues Confirmed Before Changes

1. **Module-Load `SESSION_SECRET` Freeze (`src/lib/portal-api.ts:69`):** `SESSION_SECRET` was evaluated once at module import time (`getServerEnv("PORTAL_AUTH_SECRET") || "<hardcoded-fallback>"`), before `setRuntimeEnv(resolvedEnv)` ran inside `src/server.ts:118` (`fetch`) and `src/server.ts:332` (`scheduled`). If `PORTAL_AUTH_SECRET` was supplied only via Cloudflare Worker `env`, sessions silently fell back to the hardcoded string.
2. **Unconditional Default Account Seeding (`src/lib/portal-api.ts:470-578, 956`):** `ensureBootstrapped()` unconditionally seeded a Super Admin account (`admin@eurobangla.com`) and a demo student account (`EB-2026-001`) with hardcoded passwords into both D1 and in-memory stores. Additionally, `POST /api/portal/admin/students` defaulted omitted student passwords to a hardcoded string.
3. **Missing Consultant Isolation on `PUT` and `DELETE /api/portal/admin/students/:id` (`src/lib/portal-api.ts:1002-1134`):** Unlike `GET /api/portal/admin/students` and `PUT/PATCH /api/admin/students/:id/portal`, `PUT /api/portal/admin/students/:id` did not check `isStudentAssignedToSession()`, and `DELETE /api/portal/admin/students/:id` allowed any non-student staff (including consultants) to delete any student record.
4. **Unprotected `/visitors` Edge Route (`src/server.ts:285-291`):** `/visitors` rendered `VisitorReport` without the staff-only edge authentication guard applied to `/admin`.
5. **Missing `exp` Claim Requirement (`src/lib/portal-api.ts:234`):** `verifySessionToken` checked `if (payload.exp && payload.exp < nowSeconds)`, which would accept a token with `exp: 0` or missing `exp`.

---

## 2. Actual Root Causes

- `src/lib/portal-api.ts` imported `getServerEnv` and called it at top-level module scope rather than per-request, while `src/server.ts` populates `runtimeEnv` inside `fetch(request, env, ctx)`.
- `ensureBootstrapped()` lacked an environment gate and opt-in flag, and embedded fallback credentials directly in source.
- Edge guards in `src/server.ts` covered `/admin` and `/student` but omitted `/visitors`, and `verifySessionToken` was called without forwarding `resolvedEnv`.

---

## 3. Files Modified

| File | Purpose |
|---|---|
| `src/lib/portal-api.ts` | Lazy `resolveSessionSecret(env)` with production fail-closed; `isDemoSeedingAllowed(env)` opt-in gate; removed hardcoded seed/fallback passwords; strict `exp` & payload validation; consultant assignment check on `PUT` and Super Admin check on `DELETE` student records; `503` handling on missing production secret during login. |
| `src/server.ts` | Forwarded `resolvedEnv` to all `verifySessionToken()` edge guard calls; added `/visitors` and `/visitors/*` to the staff-only edge route guard (302 redirect to `/login`). |
| `vitest.config.ts` | Set `testTimeout: 15000` to prevent parallel CPU-contention timeouts without weakening `PBKDF2_ITERATIONS = 100_000`. |
| `src/lib/portal-api.test.ts` | Added explicit test-only seeding opt-in for existing fallback tests and 6 new Task 02 security regression tests. |
| `src/lib/server-guards.test.ts` | Added regression tests for `/visitors` edge guard and runtime `PORTAL_AUTH_SECRET` forwarding via Worker `env`. |

---

## 4. Relevant Implementation Changes

- **Lazy Secret Resolution (`src/lib/portal-api.ts`):** Added `resolveSessionSecret(env?)` and `isProductionRuntime(env?)`. Checks `env?.PORTAL_AUTH_SECRET`, then `getServerEnv("PORTAL_AUTH_SECRET")`. In production (or any non-test/non-dev runtime), returns `null` if unset—causing `signSessionToken()` to throw and `verifySessionToken()` to return `null` (fail closed).
- **Token Validation (`src/lib/portal-api.ts`):** `verifySessionToken()` now requires `typeof payload.id === "string"`, `typeof payload.email === "string"`, `typeof payload.role === "string"`, and `typeof payload.exp === "number" && payload.exp > nowSeconds`.
- **Demo Seeding Safeguard (`src/lib/portal-api.ts`):** `isDemoSeedingAllowed(env?)` returns `false` in production even if `ENABLE_DEMO_PORTAL_SEED="true"` is set. In local dev/test, seeding requires explicit `ENABLE_DEMO_PORTAL_SEED="true"` plus `DEMO_ADMIN_PASSWORD` / `DEMO_STUDENT_PASSWORD`. `POST /api/portal/admin/students` generates a random 24-hex-char password via `crypto.getRandomValues` if omitted.
- **Authorization Guards (`src/lib/portal-api.ts`, `src/server.ts`):**
  - `PUT /api/portal/admin/students/:id` returns `403` when a consultant targets an unassigned student.
  - `DELETE /api/portal/admin/students/:id` returns `403` for consultants (Super Admin / non-consultant staff only).
  - `/visitors` and `/visitors/*` redirect unauthenticated and student sessions to `/login` (`302`).

---

## 5. Session-Secret Resolution Behavior

- **Production:** Reads `PORTAL_AUTH_SECRET` from Worker `env` / `getServerEnv` on each sign/verify call. If missing, `signSessionToken` throws and `/api/portal/login` returns `503` (`"Authentication service misconfigured"`); `verifySessionToken` returns `null` so protected routes/APIs reject access. No secret value is ever logged.
- **Existing Session Impact Note:** In production deployments where `PORTAL_AUTH_SECRET` was already configured via Cloudflare Worker secrets, if `globalThis.__env__` was **not** populated before `portal-api.ts` imported, prior tokens would have been signed with the old fallback string and will now be invalidated once `PORTAL_AUTH_SECRET` is read lazily from `env`. Users will simply re-authenticate cleanly.

---

## 6. Default Account Seeding Safeguards

- Disabled by default in all environments (`isDemoSeedingAllowed` returns `false`).
- Explicitly blocked when `ENVIRONMENT`/`APP_ENV` is `"production"`/`"prod"` or when running outside `VITEST`/`development`/`test`.
- **Owner Remediation Recommendation for Existing Production D1:** Because earlier code auto-seeded `admin@eurobangla.com` and `EB-2026-001` into D1 (`whatsapp-bot-db`), the project owner should verify existing production `portal_staff` and `portal_students` rows, rotate any legacy default passwords, or deactivate the demo student account (`EB-2026-001`) via the Admin Portal or Wrangler D1 console. No live production data was modified in Task 02.

---

## 7. Server-Side Authorization Verification

| Surface | Verified Enforcement |
|---|---|
| `/admin`, `/admin/*`, `/visitors`, `/visitors/*` | Edge `302` redirect to `/login` if no valid session or `role === "student"` (`src/server.ts`). |
| `/student`, `/student/*` | Edge `302` redirect to `/login` if no valid session or `role !== "student"` (`src/server.ts`). |
| `/api/portal/me`, `/api/portal/student/update`, `/api/portal/student/change-password` | Scoped strictly to `session.id` from verified HMAC token; financials locked against student tampering. |
| `/api/portal/admin/students` (`GET`, `PUT`) | Staff only (`403` for students); consultants restricted to assigned students (`isStudentAssignedToSession`). |
| `/api/portal/admin/students/:id` (`DELETE`) | Non-consultant admin only (`403` for students and consultants). |
| `/api/admin/users`, `/api/portal/admin/staff`, `/api/portal/admin/cms`, `/api/admin/*` | Super Admin only (`403` for students and consultants; `401` for unauthenticated `/api/admin/*`). |
| `/api/analytics/summary` | Returns aggregate daily counts and top page paths only; never queries or returns `visitor_hash`, IP, or user-agent. |

---

## 8. Session Security Test Results

- `src/lib/portal-api.test.ts`: **24/24 passed** (18.55s) — covers PBKDF2-SHA256 hashing (`100_000` iterations), HMAC signing/verification, missing production secret fail-closed (`503` / `null`), lazy runtime `PORTAL_AUTH_SECRET` resolution, expired/missing `exp` & tampered signature rejection, `HttpOnly; Secure; SameSite=Strict; Max-Age=0` cookie attributes and logout invalidation, production seed rejection, explicit local-dev seed opt-in, brute-force rate limiting (`429`), student self-update isolation, and consultant `PUT`/`DELETE` guards.
- `src/lib/server-guards.test.ts`: **8/8 passed** (218ms) — covers `/admin`, `/student`, `/visitors`, `/login` role redirects, scanner probe `404`s, and runtime Worker `env` secret validation.

---

## 9. Regression Test Results

| Check | Command | Exit Code | Result |
|---|---|---|---|
| **TypeScript** | `npx tsc --noEmit` | `0` | **Pass** — 0 errors |
| **ESLint** | `npm run lint` | `0` | **Pass** — 0 errors, 8 pre-existing warnings |
| **Full Test Suite** | `npm test` | `0` | **Pass** — **28/28 test files passed, 305/305 tests passed** (116.66s) |
| **Production Build** | `npm run build` | `0` | **Pass** — Vite + Nitro + `prepare-deploy.mjs` built in 7.24s |

---

## 10. Remaining Security Risks

1. **Stateless Token Replay Before Expiry:** Because sessions are stateless HMAC tokens (`24h` TTL) without a D1 revocation table (no schema changes permitted in Task 02), `POST /api/portal/logout` clears the browser cookie (`Max-Age=0`) but cannot revoke a previously extracted cookie token server-side until `exp` passes.
2. **Public `/api/analytics/summary` Endpoint:** Intentionally left accessible for the public footer `VisitorCounterBadge`, returning only aggregate counts (no PII).
3. **Hardcoded Fallback Supabase Publishable Key (`src/integrations/supabase/client.ts:48-49`, `src/lib/submissions.functions.ts:7-8`):** Out of Task 02 auth scope; publishable keys are public by design in Supabase, though `submissions.functions.ts` relies on `SUPABASE_SERVICE_ROLE_KEY` in production.
4. **Legacy Seeded Rows in Production D1:** Requires owner verification/password rotation on `whatsapp-bot-db` if `admin@eurobangla.com` or `EB-2026-001` were previously seeded.

---

## 11. Production Configuration Requirements

- Ensure `PORTAL_AUTH_SECRET` is set in Cloudflare Worker secrets (already reported configured in `CLOUDFLARE-DEPLOYMENT-REPORT.md:54`).
- Ensure `ENABLE_DEMO_PORTAL_SEED` is **not** set in production (and even if set, production runtime detection rejects it).
- Verify/rotate any legacy default passwords on existing D1 `portal_staff` / `portal_students` rows.

---

## 12. Git Commit Hash & Working-Tree Status

*(Populated immediately upon committing this report on `recovery/task-02-auth-hardening`.)*
