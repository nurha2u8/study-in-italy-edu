# TASK 12C.1 — Legacy Credential Migration Final Acceptance Report

**Date:** 2026-12-11  
**Branch:** `recovery/task-12-credential-migration-acceptance` (branched from `bff702d` on `recovery/task-12-credential-migration`)  
**Status:** `PASS — Accepted for Local & Staging Readiness` | `PRODUCTION NOT MODIFIED`

## 1. Git Preflight & Ancestry

- **Repository root:** `C:\Users\Asus\Music\study-in-italy-edu`
- **Starting commit verified:** `bff702d` (`feat: add safe student credential migration tooling`)
- **Ancestry verified:** `5b3bdf1` (Task 12B), `737f9ed` (Task 12A), `a047864` (Task 11B.3)
- **Preserved files:** All existing untracked audit reports in `design-redesign/` remain intact.

## 2. Encryption & AAD Compatibility Verification

Inspected `src/lib/portal-credentials-crypto.ts`, `src/lib/portal-credentials-migration.ts`, and `scripts/migrate-portal-credentials.mjs`:

- **Exact AAD string:** `eb-portal-cred-v1:${studentId}:${credId}` (UTF-8 encoded via `TextEncoder`).
  - `src/lib/portal-credentials-crypto.ts:66`: ``new TextEncoder().encode(`eb-portal-cred-v1:${ctx.studentId}:${ctx.credId}`)``
  - `src/lib/portal-credentials-migration.ts`: imports and calls `encryptCredentialSecret`, `decryptCredentialSecret`, `isEncryptedCredentialEnvelope`, and `resolveCredentialsEncryptionKey` directly from `./portal-credentials-crypto`.
  - `scripts/migrate-portal-credentials.mjs:149,166`: ``new TextEncoder().encode(`eb-portal-cred-v1:${studentId}:${credId}`)``
- **Documentation typo resolved:** The Task 12C report (`design-redesign/TASK-12C-LEGACY-CREDENTIAL-MIGRATION-REPORT.md`) previously wrote `eb-portal-cred:v1:...` (with a colon). That was a documentation-only typo and has been corrected to `eb-portal-cred-v1:${studentId}:${credId}`.
- **Envelope & key compatibility:** Both production code and migration tooling use `{ v: 1, alg: "AES-256-GCM", iv: <12-byte base64url>, ct: <ciphertext+128-bit tag base64url> }` with 32-byte keys decoded from 64-hex or Base64/Base64URL strings.
- **Cross-helper regression test:** Added a Vitest test in `src/lib/portal-credentials-migration.test.ts` that runs `scripts/migrate-portal-credentials.mjs --local --db ... --apply` on an isolated SQLite database and verifies that Task 12B's `decryptCredentialSecret()` and `decryptCredentialsForOwner()` decrypt the CLI-migrated records cleanly.

## 3. CLI Database Isolation & Safety Verification

Inspected and hardened `scripts/migrate-portal-credentials.mjs`:

- **Explicit local target required:** Requires `--local` and either `--db <sqlite-path>` or `--persist-dir <isolated-dir>`. No default database path exists, preventing accidental fallback to production or workspace state.
- **Miniflare metadata exclusion:** `--persist-dir` filters out `metadata.sqlite` (`f.endsWith(".sqlite") && f !== "metadata.sqlite"`) and fails if the remaining `.sqlite` file count is not `1`. Verified during rehearsal with a `metadata.sqlite` file present in the same directory.
- **Schema validation (`assertPortalStudentsSchema`):** Verifies `portal_students` exists in `sqlite_master` and contains required columns `id`, `updated_at`, and `data` via `PRAGMA table_info(portal_students)` before dry-run, backup, apply, and rollback. Also validates the backup database schema before overwriting the target during `--rollback`.
- **Forbidden flags & environments:** Rejects `--remote*`, `--prod*`, `--production`, `--key*`, `--encryption-key*`, `--secret*`, and `NODE_ENV`/`ENVIRONMENT`/`APP_ENV`/`WORKERS_ENV` set to `production` or `prod`.
- **Key sourcing:** Reads `PORTAL_CREDENTIALS_ENCRYPTION_KEY` strictly from runtime environment variables.
- **Mode & backup gates:** Dry-run is the default; `--apply` requires `--local`, a valid 32-byte key, and creates/verifies an external SQLite backup outside the Git repository before opening `BEGIN IMMEDIATE;`.

## 4. Classification Counting Model

Clarified the counting model across `src/lib/portal-credentials-migration.ts` and `scripts/migrate-portal-credentials.mjs`:

- **Row-level metrics:**
  - `studentsScanned`: Total rows in `portal_students` (`5` in rehearsal).
  - `studentsModified`: Distinct student rows updated during `--apply` (`1` in rehearsal).
  - `studentsWithIssues`: Distinct student IDs with at least one recorded issue (`2` in rehearsal).
  - `rowLevelFailures`: Student rows that failed before credential-entry iteration (`MISSING_STUDENT_ID`, malformed `data` JSON, or non-array `universityCredentials`) (`1` in rehearsal: `EB-ACC-MALFORMED`).
- **Credential-entry-level metrics:**
  - `credentialEntriesScanned`: Total credential objects inside `universityCredentials` arrays across valid student rows (`6` in rehearsal: 3 in `EB-ACC-1`, 1 in `EB-ACC-ENC`, 0 in `EB-ACC-EMPTY`, 2 in `EB-ACC-ISSUES`).
  - `migratedCount`: Credential entries encrypted from `LEGACY_PLAINTEXT` during `--apply` (`2` in rehearsal).
  - `verifiedCount`: Encrypted envelopes verified by AES-GCM decryption (`1` in dry-run/first apply, `3` on idempotent repeat).
- **Exact reconciliation identity:**
  - `sum(countsByState) === credentialEntriesScanned + rowLevelFailures`
  - In rehearsal: `(2 + 1 + 1 + 1 + 1 + 0 + 1 + 0) = 7 === 6 + 1`.

## 5. Fresh Isolated D1 Rehearsal (`d1-acceptance-rehearsal`)

Executed against a brand-new isolated Miniflare D1 directory (`d1-acceptance-rehearsal`) containing `metadata.sqlite` and 5 synthetic rows (`EB-ACC-1`, `EB-ACC-ENC`, `EB-ACC-EMPTY`, `EB-ACC-MALFORMED`, `EB-ACC-ISSUES`):

1. **Dry-run (`--local --persist-dir ... --dry-run`):**
   - `mode: "dry-run"`, `studentsScanned: 5`, `studentsModified: 0`, `credentialEntriesScanned: 6`, `rowLevelFailures: 1`, `LEGACY_PLAINTEXT: 2`, `ALREADY_ENCRYPTED: 1`, `EMPTY_OR_MISSING: 1`, `INVALID_RECORD: 1`, `MISSING_CREDENTIAL_ID: 1`, `UNSUPPORTED_ENVELOPE_VERSION: 1`, `verifiedCount: 1`. Zero writes.
2. **Apply + Backup (`--local --persist-dir ... --apply`):**
   - Backup created outside repo: `portal-d1-backup-2026-12-11T10-13-12-418Z.sqlite` (`16384` bytes, `studentRowCount: 5`).
   - `studentsModified: 1`, `migratedCount: 2`. Existing `EB-ACC-ENC` ciphertext untouched. Malformed/issue rows preserved without silent deletion and reported in `issues`.
3. **Wrangler Worker Decryption (`wrangler dev --port 4174`):**
   - `POST /api/portal/login` (`acc1@example.test`) -> HTTP `200`.
   - `GET /api/portal/me` -> HTTP `200`: `cred-1` (`polimi`) and `cred-2` (`polito`) decrypted to exact synthetic values (`pwMatchesExpected: true`), `cred-empty` (`bologna`) remained empty (`hasDecryptedPw: false`), `profile.notes` preserved (`"Acceptance profile note"`).
4. **Wrangler Worker Restart Persistence:**
   - Terminated `wrangler dev` (`task-3588`) and started a fresh `wrangler dev` (`task-3597`) against the same `d1-acceptance-rehearsal` directory.
   - Re-ran login + `/api/portal/me`: HTTP `200`, `cred-1` and `cred-2` decrypted identically (`pwMatchesExpected: true`).
5. **Idempotency (second `--apply`):**
   - `studentsModified: 0`, `migratedCount: 0`, `LEGACY_PLAINTEXT: 0`, `ALREADY_ENCRYPTED: 3`, `verifiedCount: 3`.
6. **Rollback (`--rollback --backup ...`):**
   - Restored `studentRowCount: 5` from pre-migration backup.
   - Subsequent `--dry-run` confirmed exact original counts (`LEGACY_PLAINTEXT: 2`, `ALREADY_ENCRYPTED: 1`, `EMPTY_OR_MISSING: 1`, `INVALID_RECORD: 1`, `MISSING_CREDENTIAL_ID: 1`, `UNSUPPORTED_ENVELOPE_VERSION: 1`).
7. **Secret hygiene:** Zero plaintext passwords or encryption keys appeared in CLI output or logs.

## 6. Final Sequential Verification (After All Edits)

1. `npx tsc --noEmit` — **PASS** (`TSC_EXIT=0`)
2. `npm run lint` — **PASS** (`LINT_EXIT=0`, `0` errors, `7` pre-existing warnings)
3. `npm test` — **PASS** (`TEST_EXIT=0`, `37` test files passed, `355/355` tests passed)
4. `npm run build` — **PASS** (`BUILD_EXIT=0`)

## 7. Production Status & Prerequisites

- **Production database status:** `PRODUCTION NOT MODIFIED` — no remote D1 queries, exports, or writes were executed, and no deployments or Cloudflare/Supabase setting changes were made.
- **Outstanding production prerequisites (for Task 12D / operator runbook):**
  1. Confirm `PORTAL_CREDENTIALS_ENCRYPTION_KEY` (32-byte key) is set and backed up securely in Cloudflare Workers Secrets.
  2. Export a verified production D1 backup prior to any remote migration.
  3. Run a read-only dry-run audit against an authorized offline export of production data to identify and remediate any `INVALID_RECORD` or `MISSING_CREDENTIAL_ID` rows before applying encryption.
