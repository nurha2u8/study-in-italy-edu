# TASK 12A — Student Portal Durable Persistence & Recovery Audit

**Date:** 2026-12-11
**Branch:** `recovery/task-12-student-persistence-audit` (branched from `a047864`)
**Starting Commit:** `a047864`

---

## 1. Git Preflight & Starting Commit

- Repository root: `C:\Users\Asus\Music\study-in-italy-edu`
- Starting commit: `a047864` (Task 11B.3 integration acceptance)
- Created branch: `recovery/task-12-student-persistence-audit`
- Working tree clean of tracked modifications; all earlier audit reports preserved.

---

## 2. Complete Student Portal Data-Flow Map

`Student UI (src/routes/student.tsx)` → `Client Store (StudentStore.saveStudentSelf in src/lib/student-store.ts)` → `Portal API (handlePortalApiRequest in src/lib/portal-api.ts)` → `Persistence Adapter (Cloudflare D1 env.DB / getRuntimeDb() or volatile memStudents Map)` → `Database (SQLite/D1 table portal_students)` → `Read API (GET /api/portal/me)` → `Student UI`

- **Self-service writes (`POST /api/portal/student/update`):** `student.tsx` calls `StudentStore.saveStudentSelf(next)`, which sends `fetch("/api/portal/student/update", { credentials: "include" })` without writing student PII to `localStorage`.
- **Saved / Bookmarked Universities (`src/hooks/useBookmarkedUniversities.ts`):** Stored purely in browser `window.localStorage` (`eb_bookmarked_unis_v1`), not sent to any server API.

---

## 3. Persistence Provider Architecture

| Provider | Implemented | Runtime available | Durable persistence verified |
|---|---|---|---|
| **D1** | Yes (`portal_students`, `portal_staff`, `portal_rate_limits`, `portal_cms` in `src/lib/portal-api.ts`) | Yes when `env.DB` binding is present (`wrangler dev` Miniflare local SQLite D1 & Cloudflare Workers) | **PASS — Durable persistence verified** (isolated local SQLite D1 restart test) |
| **Supabase** | **No** (not implemented in `portal-api.ts` for student portal accounts) | N/A | **NOT VERIFIED — Evidence unavailable** (no Supabase student-portal adapter exists) |
| **In-memory (`memStudents`)** | Yes (`const memStudents = new Map<string, PortalStudentRecord>()`) | Active when `env.DB` is absent (e.g. `vite dev` or unit tests without `DB`) | Never classify as durable |

---

## 4. D1 Availability & Durability Evidence

- `.output/server/wrangler.json` binds `d1_databases: [{ binding: "DB", database_name: "whatsapp-bot-db" }]`.
- `ensurePortalBootstrapped(db, env)` creates `portal_students` (`id`, `full_name`, `email`, `password_hash`, `phone`, `active`, `created_at`, `updated_at`, `data JSON`) via `db.batch(...)` on first request.
- Verified with an isolated local SQLite D1 directory (`--persist-to .../scratch/d1-audit-persist`) and synthetic student `EB-AUDIT-901` (`audit.student@example.test`) across two separate `wrangler dev` processes.

---

## 5. Supabase Availability & Durability Evidence

- `src/lib/portal-api.ts` contains **zero** Supabase client calls for `portal_students`, `portal_staff`, or student portal sessions.
- Status: **NOT VERIFIED — Evidence unavailable** (not implemented for Student Portal).

---

## 6. In-Memory Fallback Behavior

- When `db` (`env.DB` / `getRuntimeDb()`) is `null`, `portal-api.ts` silently falls back to `memStudents` (`Map`) and returns HTTP `200 { ok: true }` on `POST /api/portal/student/update`, `POST /api/portal/admin/students`, `PUT /api/portal/admin/students/:id`, and `PATCH /api/admin/users`.
- Data written to `memStudents` is lost on process/isolate restart.

---

## 7. Actual Restart-Persistence Results (Isolated Local SQLite D1)

1. **Process 1 (`wrangler dev --port 4173 --persist-to .../scratch/d1-audit-persist`):**
   - Authenticated `EB-AUDIT-901` (`POST /api/portal/login` → `200`).
   - Mutated `universityCredentials` (`polito`, `Pre-enrolled`, `syn-user-1` / `syn-pass-only`), `documentsChecklist` (`doc-passport` → `Submitted`), and `profile.notes` (`"Audit persistence check note 12A"`) via `POST /api/portal/student/update` → `200 { ok: true }`.
2. **Killed Process 1** and **Started Process 2** (`wrangler dev --port 4173` on the same `--persist-to` SQLite D1 directory):
   - Re-authenticated `EB-AUDIT-901` (`200`) and queried `GET /api/portal/me` (`200`).
   - Confirmed all mutated fields survived the genuine process restart in local SQLite D1.

---

## 8. Application Data Persistence (Test A)

- **Status:** **PASS — Durable persistence verified**
- `universityCredentials` entry (`audit-app-polito-1`, `Politecnico di Torino`, `polito`, `status: "Pre-enrolled"`) persisted across Worker restart in isolated local D1.

---

## 9. University Credentials Persistence & Security (Test B)

- **Status:** **PASS — Durable persistence verified**
- Synthetic `userId: "syn-user-1"` and `password: "syn-pass-only"` persisted across Worker restart.
- Portal login password is stored only in `password_hash` (`pbkdf2:100000:...`) and never serialized into `data` JSON or returned by `/api/portal/me`.
- `studentId` is derived strictly from the signed HMAC-SHA256 session cookie (`session.id`), preventing student A from reading or updating student B's credentials.

---

## 10. Document Checklist Persistence (Test C)

- **Status:** **PASS — Durable persistence verified**
- `documentsChecklist` (`doc-passport` `status: "Submitted"`, `notes: "Audit submitted check"`) persisted across Worker restart.
- `extractAndValidateStudentUpdates()` enforces canonical `documentsChecklist` (ignoring unvalidated `documents`), prevents students from self-promoting items to `Verified`, and blocks new base64 `dataUrl` payloads (`portal-api.ts:199`).

---

## 11. Profile Update Persistence (Test D)

- **Status:** **PASS — Durable persistence verified**
- `profile.notes` (`"Audit persistence check note 12A"`) persisted across Worker restart via `scalarKeys` `"profile"`.

---

## 12. Saved University Storage Behavior (Test E)

- **Status:** **NOT VERIFIED — Evidence unavailable** (client-only `localStorage`)
- `useBookmarkedUniversities` (`src/hooks/useBookmarkedUniversities.ts`) stores bookmarked university slugs strictly in browser `localStorage` (`eb_bookmarked_unis_v1`), not in D1 or any server database.

---

## 13. Failure & Recovery Behavior

- **Client rollback (`src/routes/student.tsx:186-207`):** `persistStudentUpdate()` captures `previous`, applies optimistic state, calls `StudentStore.saveStudentSelf(next)`, and restores `setStudent(previous)` + displays an error banner if `!res.ok` or network failure occurs.
- **Mocked/unit failure tests (`src/lib/portal-api.test.ts`):** **MOCKED — Only simulated behavior tested** (in-memory D1/mocked requests verify `401` unauthorized, `400` invalid slug/malformed payload, and financial lock).
- **Gap when `db` is `null`:** `portal-api.ts` falls back to `memStudents` and returns `200 { ok: true }` instead of failing closed with `503` when no durable database is bound.

---

## 14. Authentication & Student Ownership Findings

- `/student` redirects unauthenticated users to `/login` (verified in Playwright).
- `POST /api/portal/logout` invalidates the session cookie (`GET /api/portal/me` returns `401` immediately after logout).
- `PORTAL_AUTH_SECRET` fails closed in production (`resolveSessionSecret` returns `null`).
- `POST /api/portal/student/update` locks `financials` (`lockedFinancials`) and derives `studentId = session.id` exclusively from the verified session.

---

## 15. Demo Seed Protection

- `isDemoSeedingAllowed(env)` returns `false` whenever `isProductionRuntime(env)` is `true` (`portal-api.ts:311`).
- Confirmed during this audit: even with `--var ENABLE_DEMO_PORTAL_SEED:true` passed to the built Worker in `wrangler dev`, `isProductionRuntime()` returned `true` and refused to seed demo accounts (`loginStatus: 401` until `EB-AUDIT-901` was explicitly seeded into the isolated local SQLite D1).

---

## 16. Binary Document Storage Status

- No R2, S3, or binary object-storage integration exists for student documents.
- `documentsChecklist` stores metadata and optional external `driveUrl` links only; external links do not promote status to `Submitted` or `Verified` (`student.tsx:369`).

---

## 17. Browser Screenshots & Results

Verified in Chromium via Playwright on isolated Wrangler Worker preview (`http://localhost:4173`, `errors: []`, `localStorageKeys: []`):
- Unauthenticated `/student` → `/login`: `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task12a\login-desktop-1440.png`
- Authenticated `/student` Desktop (`1440×900`, `h1s: 1`, `hasOverflow: false`, `brokenImgs: 0`): `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task12a\student-desktop-1440.png`
- Authenticated `/student` Mobile (`390×844`, `hasOverflow: false`, `brokenImgs: 0`): `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task12a\student-mobile-390.png`

---

## 18. Automated Test & Build Results

- `npx tsc --noEmit`: **PASS** (`0` errors)
- `npm run lint`: **PASS** (`0` errors, `7` pre-existing warnings)
- `npm test`: **PASS** (`35` test files, `346/346` tests passed)
- `npm run build`: **PASS** (exit `0`)

---

## 19. Findings by Severity

- **High:** `portal-api.ts` silently falls back to volatile `memStudents` and returns `200 { ok: true }` when `env.DB` is missing outside tests (risk of silent non-durable writes if `DB` binding is ever misconfigured).
- **Medium:** `portal_students`, `portal_staff`, `portal_rate_limits`, and `portal_cms` DDL is only in runtime `ensurePortalBootstrapped()` rather than tracked in `d1/migrations/*.sql`.
- **Medium:** Admin `StudentStore` (`getStudents` / `syncWithServer` / `saveStudent`) still caches `PaidStudent[]` in browser `localStorage` (`STORAGE_KEY_STUDENTS`).
- **Low:** Saved/bookmarked universities (`useBookmarkedUniversities`) are browser-local (`localStorage`), not synced to `portal_students`.

---

## 20. Prioritized Remediation Plan for Task 12B

1. **Fail closed on missing D1 in non-test production/Worker runtimes (`portal-api.ts`):** Return HTTP `503` when `db` is unavailable in production/Worker requests instead of writing to volatile `memStudents` and claiming `200 { ok: true }` (keeping `memStudents` strictly for explicit unit-test/vitest mode).
2. **Track `portal_*` schema in `d1/migrations/`:** Add an idempotent `CREATE TABLE IF NOT EXISTS` migration for `portal_students`, `portal_staff`, `portal_rate_limits`, and `portal_cms` (or document/coordinate if Lovable-managed).
3. **Remove `localStorage` student-list caching in Admin `StudentStore`:** Rely on server API responses instead of persisting `PaidStudent[]` in `localStorage`.
4. **Optional:** Sync saved/bookmarked universities to `portal_students.data` for authenticated students while keeping anonymous bookmarks in `localStorage`.
