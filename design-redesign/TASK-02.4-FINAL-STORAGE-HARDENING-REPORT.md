# TASK 02.4 — Final Legacy Credential Write-Path Hardening Report

**Branch:** `recovery/task-02-auth-hardening`  
**Report Date:** 2026-12-10  
**Scope:** Centralized student profile credential sanitization (`sanitizeStudentProfileData`) and applied it to every `portal_students.data` and `memStudents` write path, closing the remaining legacy-field persistence gap on `POST /api/portal/student/update` and `PATCH /api/admin/users`. Zero production database modifications and zero deployments.

---

## 1. Student Persistence Paths Investigated

All write sites to `portal_students.data` and `memStudents` across `src/` reside in `src/lib/portal-api.ts`:

| Endpoint / Function | Line(s) (`portal-api.ts`) | Role | Sanitized Before Persistence |
|---|---|---|---|
| `ensureBootstrapped()` (local opt-in seed) | `617, 632, 658` | Demo seed | Yes (`sanitizeStudentProfileData`) |
| `POST /api/portal/admin/students` | `1057-1080` | Admin/staff create | Yes (`sanitizeStudentProfileData`) |
| `PUT /api/portal/admin/students/:id` | `1140-1208` | Admin/assigned consultant update | Yes (`sanitizeStudentProfileData`) |
| `POST /api/portal/student/update` | `1332-1427` | Student self-service update (D1 & memory) | **Fixed** (`sanitizeStudentProfileData`) |
| `POST /api/portal/student/change-password` | `1491-1540` | Student password rotation (D1 & memory) | Yes (`sanitizeStudentProfileData`) |
| `POST /api/admin/users` | `1932-1971` | Unified admin user create | Yes (`normalizeStudentRecord` -> `sanitizeStudentProfileData`) |
| `PATCH /api/admin/users` | `2010-2046` | Unified admin user update (D1 & memory) | **Fixed** (`sanitizeStudentProfileData`) |
| `PUT/PATCH /api/admin/students/:id/portal` | `2112-2126` | Admin/assigned consultant portal patch | Yes (`sanitizeStudentProfileData`) |

---

## 2. Sanitization Implementation

- **Shared Helper (`src/lib/student-store.ts`):** Added `sanitizeStudentProfileData(data)` which strips `password`, `portalPassword`, `password_hash`, and `passwordHash` while preserving all legitimate fields (`passwordConfigured`, `passwordUpdatedAt`, `targetYear`, `degreeLevel`, `assignedConsultantId`, `academicBackground`, etc.).
- **Shared Normalizer (`src/lib/student-store.ts`):** `normalizeStudentRecord()` now delegates directly to `sanitizeStudentProfileData()` so read/API serialization and write-path persistence share one sanitization rule.
- **Write-Path Enforcement (`src/lib/portal-api.ts`):** Every `JSON.stringify(...)` write to `portal_students.data` and `memStudents` now passes through `sanitizeStudentProfileData()`.
- **Authentication Preserved:** `portal_students.password_hash` (`pbkdf2:100000:...`) remains untouched and continues to authenticate logins.

---

## 3. Regression Test Results

Added in `src/lib/portal-api.test.ts` (`describe("Task 02.4 Legacy Credential Write-Path Sanitization")`):
- `sanitizeStudentProfileData` strips `password`, `portalPassword`, `password_hash`, and `passwordHash` while preserving `id`, `targetYear`, `passwordConfigured`, and `passwordUpdatedAt` (**PASS**).
- `POST /api/portal/student/update` and `PATCH /api/admin/users` on a mock D1 row containing legacy `portalPassword`, `password`, and `password_hash` inside `data` JSON scrub all three keys from persisted `data`, preserve `targetYear`, `degreeLevel`, `assignedConsultantId`, `passwordConfigured`, and `passwordUpdatedAt`, and preserve PBKDF2 login verification (**PASS**).

---

## 4. Verification Results

| Check | Command | Exit Code | Result |
|---|---|---|---|
| **TypeScript** | `npx tsc --noEmit` | `0` | **Pass** — 0 errors |
| **ESLint** | `npm run lint` | `0` | **Pass** — 0 errors, 8 pre-existing warnings |
| **Full Test Suite** | `npm test` | `0` | **Pass** — **28/28 test files, 309/309 tests passed** (68.78s) |
| **Production Build** | `npm run build` | `0` | **Pass** — Vite + Nitro + `prepare-deploy.mjs` built in 3.91s |

---

## 5. Remaining Production Data-Cleanup Risk

Untouched rows in production D1 (`whatsapp-bot-db`, `portal_students.data`) created prior to Task 02.2/02.4 may still hold legacy `portalPassword` keys at rest until either:
1. The row is updated through any student/admin endpoint (which now scrubs it automatically), or
2. The project owner executes the controlled D1 cleanup procedure below.

---

## 6. Safe Future Owner-Controlled Remediation Procedure

1. **Confirm D1 Binding & Database:** Verify `wrangler.json` / Cloudflare dashboard points to `DB` -> `whatsapp-bot-db` (`ccc0016a-b04b-4de5-a5b5-6866d690454b`).
2. **Independent Backup:** Export a full D1 snapshot before any write (`npx wrangler d1 export whatsapp-bot-db --remote --output=backup-portal-students.sql`).
3. **Read-Only Count of Affected Records:**
   ```sql
   SELECT COUNT(*) AS affected_rows
   FROM portal_students
   WHERE json_type(data, '$.portalPassword') IS NOT NULL
      OR json_type(data, '$.password') IS NOT NULL
      OR json_type(data, '$.password_hash') IS NOT NULL;
   ```
4. **Verify Affected JSON Keys (Read-Only, No Values Printed):**
   ```sql
   SELECT id,
          json_type(data, '$.portalPassword') AS has_portal_password,
          json_type(data, '$.password') AS has_password,
          json_type(data, '$.password_hash') AS has_password_hash
   FROM portal_students
   WHERE json_type(data, '$.portalPassword') IS NOT NULL
      OR json_type(data, '$.password') IS NOT NULL
      OR json_type(data, '$.password_hash') IS NOT NULL;
   ```
5. **Narrowly Scoped Cleanup (Preserves All Other Fields & `password_hash` Column):**
   ```sql
   UPDATE portal_students
   SET data = json_remove(data, '$.portalPassword', '$.password', '$.password_hash', '$.passwordHash')
   WHERE json_type(data, '$.portalPassword') IS NOT NULL
      OR json_type(data, '$.password') IS NOT NULL
      OR json_type(data, '$.password_hash') IS NOT NULL
      OR json_type(data, '$.passwordHash') IS NOT NULL;
   ```
6. **Post-Cleanup Read-Only Verification:** Re-run the Step 3 count query and confirm `affected_rows = 0`, and spot-check `json_valid(data) = 1` across `portal_students`.
7. **Rollback Plan:** If any unexpected JSON issue occurs, restore `portal_students` from `backup-portal-students.sql` (`npx wrangler d1 execute whatsapp-bot-db --remote --file=backup-portal-students.sql`).

---

## 7. Commit Hash & Working-Tree Status

*(Populated immediately upon committing this report on `recovery/task-02-auth-hardening`.)*
