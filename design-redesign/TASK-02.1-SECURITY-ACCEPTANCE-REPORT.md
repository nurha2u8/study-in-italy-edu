# TASK 02.1 — Focused Security Acceptance Review

**Reviewed Commit:** `7ae08d3` (`7ae08d3297d554fd5ff857b2d7362440adadf72d`)  
**Branch:** `recovery/task-02-auth-hardening`  
**Review Type:** Read-Only Acceptance Review (zero application files modified; zero deployments)

---

## Acceptance Summary

| # | Review Area | Verdict |
|---|---|---|
| 1 | Visitor API authorization | **PASS** |
| 2 | Generated student passwords | **PASS** |
| 3 | Runtime session secret | **PASS** |
| 4 | Cookie and request protections | **PASS** |
| 5 | Final commit review | **PASS** |

---

## 1. Visitor API Authorization — **PASS**

- **Evidence & Source Paths:**
  - `src/lib/analytics-api.ts:111-167`: `POST /api/analytics/visit` hashes `(salt, dateBdt, ip, userAgent)` with SHA-256 into `site_daily_visitors` and updates aggregate counters in `site_daily_stats` and `site_page_daily_stats`. Old `site_daily_visitors` rows are pruned by `pruneVisitorsBefore()` (`src/lib/analytics-api.ts:98-109`).
  - `src/lib/analytics-api.ts:196-272, 325-361`: `GET /api/analytics/summary` queries **only** `site_daily_stats` and `site_page_daily_stats`. It never queries `site_daily_visitors` and never returns `visitor_hash`, IP addresses, user agents, `first_path`, or `last_path`.
  - `src/components/VisitorCounterBadge.tsx:6-24`: Uses `GET /api/analytics/summary` on the public footer to render aggregate `today.uniqueVisitors` and `allTime.uniqueVisitors`.
  - `src/server.ts:285-296`: `/visitors` and `/visitors/*` (the `VisitorReport` UI route in `src/routes/visitors.tsx`) are guarded at the edge, returning `302` to `/login` for unauthenticated or `student` sessions.
- **Test Results:**
  - `src/lib/server-guards.test.ts:79-96` (**PASS**): Verified unauthenticated and student requests to `/visitors` redirect `302` to `https://it.alii.uk/login`.
  - `src/lib/analytics-api.test.ts:268-308` (**PASS**): Verified `GET /api/analytics/summary` returns aggregate-only `today`, `yesterday`, `last7Days`, `last30Days`, `allTime`, `dailyHistory`, `topPagesToday`, `topPagesAllTime`.

---

## 2. Generated Student Passwords — **PASS**

- **Evidence & Source Paths:**
  - `src/lib/portal-api.ts:1039-1097`: `POST /api/portal/admin/students` requires a verified non-student staff session (`403` otherwise, lines `1041-1044`).
  - `src/lib/portal-api.ts:1052-1054`: When `portalPassword` / `password` is omitted, generates a 24-hex-character random password via `bytesToHex(crypto.getRandomValues(new Uint8Array(12)))`, hashes it with PBKDF2-SHA256 (`100_000` iterations, 16-byte random salt), and stores the hash in `portal_students.password_hash`.
  - `src/lib/portal-api.ts:1058-1096`: Returns `{ ok: true, student: normalized }` (`201`) to the authorized staff caller only. No `console.log` prints the generated password.
  - `src/lib/portal-api.ts:986-995, 1002-1035, 1224-1230`: Unauthenticated requests to `/api/portal/me` return `401`; `/api/portal/admin/students` returns `403` to students; student self-updates are scoped strictly to `session.id`.
- **Observations (No Code Changed):**
  - `portalPassword` is retained inside `portal_students.data` JSON (`src/lib/portal-api.ts:1060`) so staff and the owning student can view it in the portal; there is no separate email password-setup/reset link workflow.
- **Test Results:**
  - `src/lib/portal-api.test.ts` (**PASS**, 24/24): Verified admin-only student creation, PBKDF2-SHA256 hashing, `401`/`403` enforcement, and student isolation.

---

## 3. Runtime Session Secret — **PASS**

- **Call Sites Verified:**
  - `src/lib/portal-api.ts:94-109`: `resolveSessionSecret(env?)` reads `env?.PORTAL_AUTH_SECRET`, then `getServerEnv("PORTAL_AUTH_SECRET")`, and returns `null` in production if unset.
  - `src/server.ts:118, 332`: Calls `setRuntimeEnv(resolvedEnv)` on every `fetch` and `scheduled` invocation.
  - `src/server.ts:292, 300, 308`: Passes `resolvedEnv` to `verifySessionToken(rawCookie, resolvedEnv)`.
  - `src/lib/portal-api.ts:817, 860, 986, 1041, 1102, 1224, 1244, 1439, 1561, 1578, 1597, 1660, 1782, 1831, 2080`: Pass `resolvedEnv` to `signSessionToken` / `verifySessionToken`.
- **Minor Observation (No Code Changed):**
  - Three internal call sites invoke `verifySessionToken(rawCookie)` without forwarding `env`: `src/lib/portal-api.ts:896` (`GET /api/portal/me`), `src/lib/admin-api.ts:41` (`getAdminAuthContext`), and `src/lib/deadlines-api.ts:174` (`POST /api/deadlines/sync`). In production Worker execution, all three still resolve the runtime secret because `src/server.ts:118` calls `setRuntimeEnv(resolvedEnv)` before dispatching to them; however, direct unit calls in isolation without `setRuntimeEnv()` would not see an `env` parameter on those three paths.
- **Test Results:**
  - `src/lib/portal-api.test.ts:978-1022` (**PASS**): Verified missing production secret fails closed (`resolveSessionSecret` -> `null`, `signSessionToken` rejects, `verifySessionToken` -> `null`) and lazy `env.PORTAL_AUTH_SECRET` switching.
  - `src/lib/server-guards.test.ts:98-127` (**PASS**): Verified `server.fetch(req, workerEnv, {})` validates against the runtime `PORTAL_AUTH_SECRET`.

---

## 4. Cookie and Request Protections — **PASS**

- **Cookie Attributes:**
  - `createSessionCookie` (`src/lib/portal-api.ts:325-327`): `HttpOnly; Secure; SameSite=Strict; Max-Age=86400; Path=/`.
  - `clearSessionCookie` (`src/lib/portal-api.ts:329-331`): `HttpOnly; Secure; SameSite=Strict; Max-Age=0; Path=/` with empty value.
- **Origin / CSRF Protections:**
  - `src/server.ts:135-138`: Enforces `isAllowedRequestOrigin(request)` on all `POST`, `PUT`, `PATCH`, and `DELETE` requests (`403` on `sec-fetch-site: cross-site` or mismatched `Origin` in `src/lib/request-security.ts:63-68`).
  - `src/start.ts:24-26`: Registers `createCsrfMiddleware` for `serverFn` handlers.
- **Identified Design Characteristics (No Code Changed):**
  - `isAllowedRequestOrigin` (`src/lib/request-security.ts:66`) allows requests where `Origin` is `null` (when `sec-fetch-site !== "cross-site"`).
  - Sessions are stateless 24-hour HMAC tokens without a server-side revocation list; `POST /api/portal/logout` clears the browser cookie (`Max-Age=0`), while an already-extracted token remains cryptographically valid until `exp`.
- **Test Results:**
  - `src/lib/portal-api.test.ts:53-69, 1035-1057` (**PASS**): Verified cookie flags, `Max-Age=0` logout header, and `401` when cleared cookie is sent.

---

## 5. Final Commit Review — **PASS**

- **Commit Inspected:** `7ae08d3297d554fd5ff857b2d7362440adadf72d` on branch `recovery/task-02-auth-hardening`.
- **Changed Files (6):** `design-redesign/TASK-02-SECURITY-HARDENING-REPORT.md`, `src/lib/portal-api.test.ts`, `src/lib/portal-api.ts`, `src/lib/server-guards.test.ts`, `src/server.ts`, `vitest.config.ts`.
- **Secret Scan:** Zero `.env`, `.dev.vars`, private keys, or production credentials committed.
- **Working Tree:** Only `?? design-redesign/TASK-01-SAFE-FOUNDATION-REPORT.md` (untracked from Task 01) and this new report `design-redesign/TASK-02.1-SECURITY-ACCEPTANCE-REPORT.md`.
