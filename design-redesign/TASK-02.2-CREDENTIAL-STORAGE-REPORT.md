# TASK 02.2 — Student Credential Storage Security Remediation Report

**Branch:** `recovery/task-02-auth-hardening`  
**Report Date:** 2026-12-10  
**Scope:** Eliminated plaintext `portalPassword` persistence and exposure across student profile JSON, normalized API responses, and initial student fixtures; added explicit runtime `env` forwarding to `verifySessionToken()` in `portal-api.ts`, `admin-api.ts`, and `deadlines-api.ts`. Zero UI redesign, zero database migrations, and zero production deployments.

---

## 1. Root Cause

1. **Plaintext `portalPassword` Persistence:** `src/lib/portal-api.ts` stored the plaintext `portalPassword` inside `portal_students.data` JSON on student creation (`POST /api/portal/admin/students`, `POST /api/admin/users`), admin updates (`PUT /api/portal/admin/students/:id`, `PUT/PATCH /api/admin/users`), and student password changes (`POST /api/portal/student/change-password`), in addition to the PBKDF2-SHA256 `password_hash` column.
2. **Response Re-Exposure in `normalizeStudentRecord()`:** `src/lib/student-store.ts:445-450` spread `...src` and explicitly mapped `password: String(src.password || src.portalPassword || "")`, re-exposing any stored plaintext password in `/api/portal/me`, `/api/portal/admin/students`, and `/api/admin/users` responses.
3. **Implicit Global Env Reliance:** Three `verifySessionToken()` call sites (`src/lib/portal-api.ts:896`, `src/lib/admin-api.ts:41`, `src/lib/deadlines-api.ts:174`) omitted the request's `env` parameter, relying on `setRuntimeEnv()` module-level state.

---

## 2. Files Modified

| File | Summary of Changes |
|---|---|
| `src/lib/student-store.ts` | Removed `password` and `portalPassword` from `PaidStudent` interface and `INITIAL_STUDENTS`; added `passwordConfigured?: boolean`; stripped `password`, `portalPassword`, and `password_hash` inside `normalizeStudentRecord()`. |
| `src/lib/portal-api.ts` | Stopped writing `portalPassword` into `portal_students.data` across all 6 create/update/password-change/portal-patch endpoints; stripped legacy `portalPassword`/`password`/`password_hash` on writes; returned `temporaryPassword` once on `POST /api/portal/admin/students` only when auto-generated; forwarded `resolvedEnv` to `verifySessionToken` in `GET /api/portal/me`. |
| `src/lib/admin-api.ts` | Forwarded `env` to `verifySessionToken(rawCookie, env)` in `getAdminAuthContext()`. |
| `src/lib/deadlines-api.ts` | Forwarded `resolvedEnv` to `verifySessionToken(cookie, resolvedEnv)` in `isSyncAuthorized()`. |
| `src/lib/portal-api.test.ts` | Updated rotated-password assertion to verify `portalPassword`/`password` are `undefined` and `passwordConfigured === true`; added Task 02.2 regression tests for credential non-persistence, list/detail non-exposure, one-time `temporaryPassword`, injection prevention, and explicit `env` forwarding. |

---

## 3. Credential Storage: Before & After

| Aspect | Before | After |
|---|---|---|
| **Credential Verification** | `portal_students.password_hash` (`pbkdf2:100000:...`) | Unchanged (`pbkdf2:100000:...`) |
| **Profile JSON (`portal_students.data`)** | Stored plaintext `portalPassword` + `passwordUpdatedAt` | Stores only `passwordConfigured: true` + `passwordUpdatedAt`; strips any `password`/`portalPassword`/`password_hash` |
| **New Auto-Generated Student Password** | Stored in `data.portalPassword` and returned on every read | Returned **once** as `temporaryPassword` in `201` creation response to authorized staff; never persisted in plaintext |
| **List / Detail API Responses** | Included `password` and `portalPassword` | Both fields stripped by `normalizeStudentRecord()` and never returned |
| **Admin UI (`AdminAccountsAndPortalModule.tsx`)** | Displays `createdCreds.password` only in the one-time creation modal; never reads student login passwords from list/detail | Unchanged (one-time creation modal only) |

---

## 4. API Exposure Checks

- `POST /api/portal/admin/students` (`403` for unauthenticated/students): stores PBKDF2 hash only; returns `temporaryPassword` once if omitted by admin.
- `GET /api/portal/admin/students`, `GET /api/admin/users`, `GET /api/portal/me`: `normalizeStudentRecord()` strips `password`, `portalPassword`, and `password_hash`, returning `passwordConfigured: true` and `passwordUpdatedAt` instead.
- `POST /api/portal/student/update` and `PUT/PATCH /api/admin/students/:id/portal`: strip `password`, `portalPassword`, `password_hash`, `passwordHash` from incoming payloads and legacy `existingData`.

---

## 5. Runtime Environment Handling

Explicitly forwarded the request's `env` object to `verifySessionToken(token, env)` in:
- `src/lib/portal-api.ts` (`GET /api/portal/me`)
- `src/lib/admin-api.ts` (`getAdminAuthContext`)
- `src/lib/deadlines-api.ts` (`isSyncAuthorized`)

`setRuntimeEnv()` in `src/server.ts` remains intact for server-function compatibility (`bot-api.ts`, `agentrouter.ts`, etc.), while session verification no longer depends on mutable module-level state when `env` is passed.

---

## 6. Regression Tests & Verification Results

| Check | Command | Exit Code | Result |
|---|---|---|---|
| **TypeScript** | `npx tsc --noEmit` | `0` | **Pass** — 0 errors |
| **ESLint** | `npm run lint` | `0` | **Pass** — 0 errors, 8 pre-existing warnings |
| **Full Test Suite** | `npm test` | `0` | **Pass** — **28/28 test files, 307/307 tests passed** (69.89s) |
| **Production Build** | `npm run build` | `0` | **Pass** — Vite + Nitro + `prepare-deploy.mjs` built in 4.95s |

New Task 02.2 tests in `src/lib/portal-api.test.ts`:
- Verified D1 `data` JSON contains no plaintext password or `portalPassword` key, while `password_hash` starts with `pbkdf2:100000:`.
- Verified `GET /api/portal/admin/students` and `GET /api/portal/me` omit `portalPassword`/`password`.
- Verified `temporaryPassword` is returned once on creation, works for login via PBKDF2, and is rejected for unauthorized callers (`403`).
- Verified `POST /api/portal/student/update` cannot inject `portalPassword`, `password`, or `password_hash`.
- Verified `handlePortalApiRequest`, `handleAdminCmsApiRequest`, and `isSyncAuthorized` validate against the explicitly forwarded production `env.PORTAL_AUTH_SECRET`.

---

## 7. Existing Production-Data Risk & Owner Remediation

- **Risk:** Existing rows in production D1 (`whatsapp-bot-db`, `portal_students.data`) created prior to Task 02.2 may still contain a legacy `portalPassword` key in their JSON blob.
- **Mitigation Already Active in Code:** `normalizeStudentRecord()` now strips `portalPassword` and `password` from all API responses immediately, even before D1 rows are rewritten, and any subsequent student/admin update removes `portalPassword` from `data`.
- **Owner-Controlled Remediation (Do Not Automate Without Approval):** An authorized owner can run a one-time Wrangler D1 maintenance script or SQL update (`json_remove(data, '$.portalPassword', '$.password')`) against `whatsapp-bot-db` after backing up D1, and optionally trigger password rotation for any accounts that used legacy default/plaintext credentials.

---

## 8. Remaining Security Limitations

- **No Self-Service Email Password Reset Workflow:** Students still rely on an admin to set/rotate a password if forgotten, or must know their current password for `/api/portal/student/change-password`. Adding an email-token password reset flow is deferred as separate future work.
- **Stateless 24h Session Tokens:** Logout clears the browser cookie; server-side token revocation before `exp` would require a D1 revocation table in a future migration.
