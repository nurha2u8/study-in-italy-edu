# TASK 12B — Student Portal Persistence, Credential Security & Data Protection Remediation

**Date:** 2026-12-11
**Branch:** `recovery/task-12-student-persistence-remediation` (branched from `737f9ed`)
**Starting Commit:** `737f9ed`

---

## 1. Git Preflight

- Repository root: `C:\Users\Asus\Music\study-in-italy-edu`
- Starting branch & commit: `recovery/task-12-student-persistence-audit` (`737f9ed`)
- Created branch: `recovery/task-12-student-persistence-remediation`
- Preserved all existing audit reports and commits.

---

## 2. Fail-Closed Behavior Changes (`src/lib/portal-api.ts`)

- **Status:** **PASS — Security behavior verified**
- Added `isInMemoryTestAdapterAllowed(env)`: returns `true` only inside `VITEST === "true"` when `__FORCE_MISSING_DB_503` is not set.
- In real application runtime (`!db && !isInMemoryTestAdapterAllowed(resolvedEnv)`), all student/portal data routes (except `/api/portal/logout` and `/api/auth/logout`) immediately fail closed with **HTTP `503`** (`{ ok: false, error: "Student portal database is temporarily unavailable." }`) instead of silently falling back to volatile `memStudents`.
- Wrapped D1 `SELECT`/`UPDATE` calls in `GET /api/portal/me` and `POST /api/portal/student/update` with `try/catch` returning **HTTP `503`** on database error (no fake empty student record or false `200 { ok: true }`).

---

## 3. D1 Provider Behavior

- **Status:** **PASS — Durable persistence verified**
- Cloudflare D1 (`env.DB` / `getRuntimeDb()`, table `portal_students`) is the sole durable Student Portal persistence provider.
- Verified with an isolated local SQLite D1 (`--persist-to .../scratch/d1-audit-persist`) across two separate `wrangler dev` processes.

---

## 4. Credential-at-Rest Security Findings

- **Before Task 12B:** `universityCredentials[].password` was serialized in plaintext inside `portal_students.data` JSON.
- **After Task 12B:** **PASS — Security behavior verified**
  - Plaintext `password` is stripped before serializing `portal_students.data`.
  - Encrypted payload is stored under `passwordEncrypted` (`v: 1`, `alg: "AES-256-GCM"`).
  - Verified directly in isolated SQLite D1 via `wrangler d1 execute`: `raw_pw: null`, `enc_alg: "AES-256-GCM"`, `enc_v: 1`.

---

## 5. Encryption Design & Key Requirements (`src/lib/portal-credentials-crypto.ts`)

- **Algorithm:** Web Crypto `AES-256-GCM` with 12-byte `crypto.getRandomValues` IV per write and 128-bit authentication tag.
- **AAD Binding:** `eb-portal-cred-v1:${studentId}:${credId}` binds each ciphertext to its owning student record and credential ID.
- **Envelope:** `{ v: 1, alg: "AES-256-GCM", iv: base64url, ct: base64url }`.
- **Key Binding:** `PORTAL_CREDENTIALS_ENCRYPTION_KEY` (32-byte key encoded as 64 hex chars or base64, strictly validated to 32 decoded bytes; never hardcoded or stored in D1).
- **Missing Key Behavior:** Writing a non-empty university credential password without a valid key fails closed with **HTTP `503`** without storing plaintext; unrelated updates (`profile.notes`, `documentsChecklist`) continue working.
- **Read Masking:** Admin list endpoints (`GET /api/portal/admin/students`, `GET /api/admin/users`) mask `password: ""` and expose `passwordConfigured: boolean`. Only the authenticated owning student (`/api/portal/me` and `/api/portal/student/update` response) receives decrypted `password`.

---

## 6. Legacy Plaintext Record Migration Strategy

- **Status:** **DEPLOYMENT BLOCKED — Required production configuration is not yet established** (production D1 has not been inspected or modified in this task, and `PORTAL_CREDENTIALS_ENCRYPTION_KEY` must be configured in production Secrets before deploying).
- **Idempotent Migration Plan:**
  1. **Backup:** Export `portal_students` snapshot via `wrangler d1 export` before running any migration.
  2. **Detect:** Scan `portal_students.data` for `universityCredentials[]` entries having non-empty string `password` and no `passwordEncrypted`.
  3. **Encrypt & Strip:** Encrypt each legacy plaintext `password` with `encryptCredentialsForStorage()` using `PORTAL_CREDENTIALS_ENCRYPTION_KEY` and AAD `eb-portal-cred-v1:${studentId}:${credId}`, then remove `password`.
  4. **Verify & Rollback:** Re-query to confirm `json_extract` shows `password IS NULL` and `passwordEncrypted.v = 1`; restore from `wrangler d1 export` snapshot if any row fails.

---

## 7. Admin `localStorage` PII Remediation (`src/lib/student-store.ts`)

- **Status:** **PASS — Security behavior verified**
- Removed `localStorage` persistence of `eb_paid_students_v1` and `eb_co_admins_v1` from `StudentStore` (`getStudents`, `syncWithServer`, `saveStudent`, `deleteStudent`, `getCoAdmins`, `syncStaffFromServer`), replacing it with session-scoped in-memory state and `scrubLegacyPiiStorage()` to remove legacy cached PII keys.
- Harmless bookmark preferences (`eb_bookmarked_unis_v1` in `useBookmarkedUniversities`) remain untouched.

---

## 8. D1 Schema Migration Strategy

- **Current State:** `d1/migrations/` contains `0001_site_analytics.sql`, `0002_university_deadlines.sql`, and `0003_seat_alerts_notified_sessions.sql`; `portal_students`, `portal_staff`, `portal_rate_limits`, and `portal_cms` are created dynamically by `ensurePortalBootstrapped()`.
- **Compatibility Risk:** Applying a non-idempotent `CREATE TABLE` migration to a production D1 that already has `portal_*` tables would fail unless guarded by `CREATE TABLE IF NOT EXISTS` and baselined cleanly.
- **Recommended Sequence:**
  1. Export production D1 backup (`wrangler d1 export`).
  2. Baseline `0004_portal_tables.sql` using idempotent `CREATE TABLE IF NOT EXISTS` matching `ensurePortalBootstrapped()`.
  3. Test on an isolated local D1 copy (`--persist-to`) before applying remotely.

---

## 9. Restart-Durability Results (Isolated Local SQLite D1)

1. **Process 1 (`wrangler dev --port 4173 --persist-to .../scratch/d1-audit-persist`):**
   - Authenticated `EB-AUDIT-901`, saved `polimi` (`Admitted`), `syn-encrypted-pw-12b`, `doc-passport` (`Submitted`), `profile.notes` (`"Task 12B encrypted persistence check"`).
2. **Killed Process 1 & inspected SQLite D1 directly:**
   - `raw_pw: null`, `enc_alg: "AES-256-GCM"`, `enc_v: 1`.
3. **Started Process 2 on same `--persist-to` directory:**
   - Re-authenticated `EB-AUDIT-901` (`200`) and called `GET /api/portal/me` (`200`):
   - Returned `credSlug: "polimi"`, `credStatus: "Admitted"`, `credPassword: "syn-encrypted-pw-12b"`, `docPassportStatus: "Submitted"`, `profileNotes: "Task 12B encrypted persistence check"`.
- **Status:** **PASS — Durable persistence verified**

---

## 10. Ownership & Authorization Results

- **Status:** **PASS — Security behavior verified**
- Cross-student AAD mismatch (`EB-SYN-2` vs `EB-SYN-1`) rejected by AES-GCM decryption.
- `/api/portal/me` and `/api/portal/student/update` derive `studentId = session.id` strictly from the signed HMAC-SHA256 session cookie.
- Missing DB and missing encryption key fail closed with `503`.

---

## 11. Browser Screenshots & Results

Verified in Playwright on isolated Wrangler Worker preview (`http://localhost:4173`, `errors: []`, `localStorageKeys: []`, `hasOverflow: false`):
- `/login` Desktop (`1440×900`): `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task12b\login-desktop-1440.png`
- `/student` Desktop (`1440×900`): `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task12b\student-desktop-1440.png`
- `/student` Mobile (`390×844`): `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task12b\student-mobile-390.png`

---

## 12. Regression Test & Build Results

- `npx tsc --noEmit`: **PASS** (`0` errors)
- `npm run lint`: **PASS** (`0` errors, `7` pre-existing warnings)
- `npm test`: **PASS** (`36` test files, `351/351` tests passed, including [portal-credentials-crypto.test.ts](file:///c:/Users/Asus/Music/study-in-italy-edu/src/lib/portal-credentials-crypto.test.ts) and [student-store.test.ts](file:///c:/Users/Asus/Music/study-in-italy-edu/src/lib/student-store.test.ts))
- `npm run build`: **PASS** (exit `0`)

---

## 13. Production Deployment Prerequisites

1. Configure Worker secret `PORTAL_CREDENTIALS_ENCRYPTION_KEY` (32-byte key as 64 hex chars or base64) in Cloudflare Workers Secrets.
2. Confirm `PORTAL_AUTH_SECRET` and D1 binding `DB` are configured in production.
3. Run the idempotent legacy plaintext credential migration script against a backed-up production D1 snapshot before or during rollout.

---

## 14. Outstanding Risks & Limitations

- Historical production `portal_students.data` records (not inspected here) may still contain plaintext university credentials until the legacy migration is executed.
- Saved/bookmarked universities (`eb_bookmarked_unis_v1`) remain client-side `localStorage` preferences.
- Browser and D1 durability tests ran against an isolated local SQLite D1 Worker preview, not live production.
