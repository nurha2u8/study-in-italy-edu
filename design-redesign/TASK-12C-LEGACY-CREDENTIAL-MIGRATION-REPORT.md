# TASK 12C — Student Credential Legacy Migration Tooling & Rehearsal Report

**Date:** 2026-12-11  
**Branch:** `recovery/task-12-credential-migration` (branched from `5b3bdf1` on `recovery/task-12-student-persistence-remediation`)  
**Scope:** Legacy plaintext university credential migration tooling and isolated local D1 rehearsal (no production access).

## 1. Executive Summary & Acceptance Status

- **Local migration verified:** `PASS — Local migration verified`
- **Backup and rollback verified:** `PASS — Backup and rollback verified`
- **Idempotency verified:** `PASS — Idempotency verified`
- **Production database status:** `PRODUCTION NOT MODIFIED`

A safe, dry-run-by-default, idempotent migration tool was built on top of the Task 12B AES-256-GCM encryption format (`src/lib/portal-credentials-crypto.ts`), tested with Vitest, and rehearsed end-to-end against an isolated local SQLite/Miniflare D1 database using synthetic student records.

## 2. Git Preflight & Ancestry

- Repository root: `C:\Users\Asus\Music\study-in-italy-edu`
- Base commit verified: `5b3bdf1` (Task 12B — Student Portal Persistence, Credential Security & Data Protection Remediation)
- Working branch: `recovery/task-12-credential-migration`
- Existing audit and remediation reports in `design-redesign/` were preserved.

## 3. Existing Encryption Implementation Inspection

Inspected `src/lib/portal-credentials-crypto.ts`, `src/lib/portal-api.ts`, and `portal_students` table usage:

- **Envelope format:** JSON-serialized envelope stored in `universityCredentials[i].password` when encrypted:
  - `v: 1`
  - `alg: "AES-256-GCM"`
  - `iv: string` (Base64-encoded 12-byte random IV)
  - `ct: string` (Base64-encoded ciphertext + 16-byte GCM authentication tag)
- **AES-GCM key format:** 32-byte symmetric key supplied via `PORTAL_CREDENTIALS_ENCRYPTION_KEY` (64-character hex string or Base64 encoding of 32 bytes).
- **IV generation:** `crypto.getRandomValues(new Uint8Array(12))` per encryption call.
- **AAD construction:** UTF-8 bytes of `eb-portal-cred:v1:${studentId}:${credentialId}`, binding each ciphertext to both the owning student ID and credential entry ID.
- **Credential ID & Student ID requirements:** Both `studentId` and `credential.id` must be non-empty strings so AAD binding is deterministic and tamper-evident.
- **Decryption & Legacy handling:** `decryptCredentialPassword()` decrypts valid `v: 1` envelopes with matching AAD and transparently returns legacy plaintext strings when the stored value is not an encrypted envelope.

## 4. Migration Tool Design & Safety Guards

### Core Engine (`src/lib/portal-credentials-migration.ts`)

Exports `migrateStudentCredentialsRows()` with deterministic classification into 8 states:
1. `LEGACY_PLAINTEXT` — Non-empty plaintext `password` string requiring encryption.
2. `ALREADY_ENCRYPTED` — Valid `v: 1` `AES-256-GCM` envelope verified by round-trip decryption.
3. `EMPTY_OR_MISSING` — Absent or empty `password` string (left untouched).
4. `INVALID_RECORD` — Malformed `data` JSON or non-array `universityCredentials`.
5. `MISSING_CREDENTIAL_ID` — Credential entry lacks a non-empty `id`.
6. `MISSING_STUDENT_ID` — Row lacks a non-empty `id` (`studentId`).
7. `UNSUPPORTED_ENVELOPE_VERSION` — Encrypted-looking object with an unsupported `v` or `alg`.
8. `DECRYPTION_FAILED` — Existing `v: 1` envelope failed GCM verification/decryption.

Key behavioral guarantees:
- **Dry-run by default:** `--dry-run` is the default mode; zero rows are modified.
- **Backup gate for apply:** Apply mode refuses to run unless backup metadata is confirmed.
- **Post-encryption verification:** Every newly encrypted credential is immediately decrypted with the same key and AAD before committing the row update.
- **Transactional updates:** Row updates run inside a SQLite transaction (`BEGIN` / `COMMIT` / `ROLLBACK`).
- **Non-credential preservation:** Profile fields (e.g., `notes`, `nextStepMessage`, `currentStage`, `documentsChecklist`) and other credential fields remain untouched.

### CLI Runner (`scripts/migrate-portal-credentials.mjs` & `npm run portal:credentials:migrate`)

- Uses Node built-in `node:sqlite` (`DatabaseSync`) and Web Crypto (`crypto.subtle`).
- Supports `--local`, `--dry-run`, `--apply`, `--rollback`, `--db`, `--persist-dir`, `--backup-dir`, and `--backup`.
- Excludes Miniflare's `metadata.sqlite` when discovering local D1 `.sqlite` files under `--persist-dir`.
- **Hard-fail safety guards:**
  - Rejects `--remote`, `--prod`, and `--production`.
  - Rejects production-like environment variables (`NODE_ENV=production`, `CF_PAGES=1`, `ENVIRONMENT=production`, `WORKERS_ENV=production`).
  - Rejects CLI `--key` / `--encryption-key` flags (requires `PORTAL_CREDENTIALS_ENCRYPTION_KEY` via environment variable only).
  - Never prints keys, plaintext passwords, or raw ciphertexts in console output.

## 5. Rehearsal Setup (Isolated Local D1 Only)

- **Persisted local Miniflare D1 directory:** `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\d1-migration-rehearsal`
- **Synthetic dataset:** 5 rows in `portal_students`:
  - `EB-REH-1` (`reh1@example.test`): 2 legacy plaintext credentials (`cred-1` / `polimi`, `cred-2` / `polito`), 1 empty credential (`cred-empty` / `bologna`), plus `notes: "Unchanged profile note"`.
  - `EB-REH-ENC`: 1 already-encrypted `v: 1` credential.
  - `EB-REH-EMPTY`: empty `universityCredentials: []`.
  - `EB-REH-MALFORMED`: malformed JSON string in `data`.
  - `EB-REH-ISSUES`: 1 credential missing `id` (`MISSING_CREDENTIAL_ID`) and 1 credential with `v: 9` (`UNSUPPORTED_ENVELOPE_VERSION`).
- **Test key:** Ephemeral 64-hex local test key passed via `$env:PORTAL_CREDENTIALS_ENCRYPTION_KEY` (never committed).

## 6. Rehearsal Phase 1 — Dry-Run Audit

- Ran `--local --dry-run`:
  - `mode: "dry-run"`
  - `overallSuccess: false` (accurately flagged `EB-REH-MALFORMED` and `EB-REH-ISSUES`)
  - `studentsScanned: 5`, `studentsModified: 0`, `studentsWithIssues: 2`
  - `countsByState`: `LEGACY_PLAINTEXT: 2`, `ALREADY_ENCRYPTED: 1`, `EMPTY_OR_MISSING: 1`, `INVALID_RECORD: 1`, `MISSING_CREDENTIAL_ID: 1`, `MISSING_STUDENT_ID: 0`, `UNSUPPORTED_ENVELOPE_VERSION: 1`, `DECRYPTION_FAILED: 0`
  - `verifiedCount: 1`
- Zero rows modified in SQLite.

## 7. Rehearsal Phase 2 — Backup & Apply Migration

- Ran `--local --apply`:
  - Created backup outside repository: `C:\Users\Asus\AppData\Local\Temp\eb-portal-migration-backups\portal-d1-backup-2026-12-11T08-49-25-834Z.sqlite` (`45056` bytes, `5` rows).
  - Migrated `EB-REH-1`: `studentsModified: 1`, `migratedCount: 2`.
  - Post-encryption round-trip verification succeeded for both migrated credentials.
  - Zero passwords or keys printed to stdout/stderr.

## 8. Rehearsal Phase 3 — Local Worker Restart & API Decryption Verification

- Started isolated Wrangler preview (`npx wrangler dev --port 4173 --compatibility-date 2026-10-13 --persist-to ...`) pointing to the migrated local D1 directory.
- Executed `verify-task12c-phase3.mjs`:
  - `POST /api/portal/login` as `reh1@example.test` returned HTTP `200`.
  - `GET /api/portal/me` returned HTTP `200`:
    - `cred-1` (`polimi`): `hasDecryptedPw: true`, `pwMatchesExpected: true`
    - `cred-2` (`polito`): `hasDecryptedPw: true`, `pwMatchesExpected: true`
    - `cred-empty` (`bologna`): `hasDecryptedPw: false`, `pwMatchesExpected: true`
    - `profileNotes`: `"Unchanged profile note"` (preserved intact)
- Stopped Wrangler preview task cleanly after verification.

## 9. Rehearsal Phase 4 — Idempotency Verification

- Re-ran `--local --apply` against the already-migrated SQLite database:
  - `studentsModified: 0`, `migratedCount: 0`
  - `LEGACY_PLAINTEXT: 0`, `ALREADY_ENCRYPTED: 3`, `verifiedCount: 3`
  - Existing encrypted envelopes were not re-encrypted or altered.

## 10. Rehearsal Phase 5 — Rollback Verification

- Ran `--local --rollback --backup C:\Users\Asus\AppData\Local\Temp\eb-portal-migration-backups\portal-d1-backup-2026-12-11T08-49-25-834Z.sqlite`:
  - `mode: "rollback"`, `studentRowCount: 5`
- Followed by `--local --dry-run`:
  - Restored exact pre-migration counts: `LEGACY_PLAINTEXT: 2`, `ALREADY_ENCRYPTED: 1`, `EMPTY_OR_MISSING: 1`, `INVALID_RECORD: 1`, `MISSING_CREDENTIAL_ID: 1`, `UNSUPPORTED_ENVELOPE_VERSION: 1`, `verifiedCount: 1`.

## 11. Automated Verification Results

Executed sequentially (all passed):
- `npx tsc --noEmit` — exit `0`
- `npm run lint` — exit `0` (`0` errors, `7` pre-existing warnings)
- `npm test` (re-run after final edit to `scripts/migrate-portal-credentials.mjs`) — exit `0`, `37` test files passed, `354` tests passed (`src/lib/portal-credentials-migration.test.ts` added 3 tests covering dry-run/apply/idempotency/malformed records/wrong-key failure and CLI flag rejection).
- `npm run build` — exit `0` (run prior to the 1-line `metadata.sqlite` filter update in `scripts/migrate-portal-credentials.mjs`, which is not part of the Vite/Nitro application bundle).

## 12. Key Management & Recovery Guidance

- **Key specification:** `PORTAL_CREDENTIALS_ENCRYPTION_KEY` must be a 32-byte symmetric key encoded as 64 hex characters or 32-byte Base64.
- **Generation:** Generate a cryptographically random key offline via `openssl rand -hex 32`.
- **Storage:** Store in **Cloudflare Workers Secrets** (`wrangler secret put PORTAL_CREDENTIALS_ENCRYPTION_KEY`) for production/staging, and `.dev.vars` (gitignored) for local development. Never pass keys as CLI arguments or commit them to source control.
- **Loss / Rotation impact:**
  - Because `AES-256-GCM` envelopes contain only `iv` and `ct` encrypted under a single active key (no key-version ID), losing `PORTAL_CREDENTIALS_ENCRYPTION_KEY` renders all encrypted `universityCredentials[].password` values permanently unrecoverable.
  - Rotating the key requires decrypting existing envelopes with the old key and re-encrypting with the new key before cutting over `PORTAL_CREDENTIALS_ENCRYPTION_KEY` in Cloudflare Workers Secrets.

## 13. Recommended Follow-Up (Task 12D)

- **D1 Schema & Operational Migration Readiness:** Add a controlled production runbook / Task 12D plan for:
  1. Verifying `portal_students` schema consistency across local and remote D1 migrations.
  2. Performing an authorized D1 export backup before any remote migration execution.
  3. Resolving any `INVALID_RECORD` or `MISSING_CREDENTIAL_ID` rows identified by an initial read-only dry-run audit before applying encryption.

## 14. Modified & Added Files

- `src/lib/portal-credentials-migration.ts` (added)
- `src/lib/portal-credentials-migration.test.ts` (added)
- `scripts/migrate-portal-credentials.mjs` (added)
- `package.json` (updated: added `portal:credentials:migrate` script)
- `design-redesign/TASK-12C-LEGACY-CREDENTIAL-MIGRATION-REPORT.md` (added)
