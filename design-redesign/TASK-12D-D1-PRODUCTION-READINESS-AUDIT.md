# TASK 12D — D1 Schema Migration Strategy & Production Readiness Audit

**Date:** 2026-12-11  
**Branch:** `recovery/task-12-d1-production-readiness-audit` (branched from `d33f946`)  
**Scope:** READ-ONLY D1 schema, migration, encryption, and production readiness audit (`https://it.alii.uk`). No production access, no remote commands, no deployments.

---

## 1. Git Preflight & Ancestry

- **Repository root:** `C:\Users\Asus\Music\study-in-italy-edu`
- **Starting branch & commit:** `recovery/task-12-credential-migration-acceptance` at `d33f946`
- **Audit branch:** `recovery/task-12-d1-production-readiness-audit`
- **Verified ancestry:**
  - `d33f946` — Task 12C.1 (`test: complete legacy credential migration acceptance`)
  - `bff702d` — Task 12C (`feat: add safe student credential migration tooling`)
  - `5b3bdf1` — Task 12B (`fix: harden student portal persistence and credential security`)
  - `737f9ed` — Task 12A (`docs: add student portal persistence audit`)
  - `a047864` — Task 11B.3 (`test: complete student editorial redesign integration`)
- **Preserved files:** All existing untracked audit reports in `design-redesign/` remain untouched.

---

## 2. D1 Binding & Configuration Inventory

### Active Build & Deployment Configuration
- There is **no static `wrangler.json`, `wrangler.jsonc`, or `wrangler.toml`** in the repository root.
- `npm run build` executes `vite build && node scripts/prepare-deploy.mjs`:
  1. Nitro (`@lovable.dev/vite-tanstack-config`) generates `.output/server/wrangler.json`.
  2. `scripts/prepare-deploy.mjs` mutates `.output/server/wrangler.json` (`name: "study-in-italy-edu"`, `compatibility_date`, `triggers.crons`, `d1_databases`, `services`) and writes `.wrangler/deploy/config.json` (`{ "configPath": "../../.output/server/wrangler.json" }`).
- **Critical gap:** `scripts/prepare-deploy.mjs` does **not** set `migrations_dir` in `.output/server/wrangler.json`.

### Bindings Configured in `scripts/prepare-deploy.mjs`

| Binding | Type | Target Name / Reference | Migration Dir | Runtime Consumers |
|---|---|---|---|---|
| `DB` | D1 Database | `whatsapp-bot-db` (`ccc0016a-...-6866d690454b`) | None configured in `wrangler.json`; `d1/migrations/` exists in repo | `src/server.ts` (`setRuntimeDb`), `portal-api.ts`, `admin-cms.ts`, `deadlines-store.ts`, `analytics-api.ts`, `seat-alerts-api.ts`, `seat-alert-delivery.ts` |
| `WACRM` | Service Binding | `whatsapp-automations-bot` | N/A | `seat-alerts-api.ts` |
| Crons | Triggers | `*/15 * * * *`, `0 */6 * * *` | N/A | `src/server.ts` (`scheduled` handler: CEnT-S seat sync & deadlines sync) |

*Note: `drizzle/migrations/` (`0000`–`0006`) belongs to the separate PostgreSQL/Supabase schema and is not used by Cloudflare D1.*

---

## 3. Database Schema Inventory (D1)

### A. Tables Tracked in `d1/migrations/`

1. **`site_daily_stats`** (`d1/migrations/0001_site_analytics.sql`, also executed at runtime by `analytics-api.ts`)
   - `date_bdt TEXT PRIMARY KEY`, `unique_visitors INTEGER NOT NULL DEFAULT 0`, `page_views INTEGER NOT NULL DEFAULT 0`, `updated_at TEXT NOT NULL`
2. **`site_daily_visitors`** (`0001_site_analytics.sql`, runtime `analytics-api.ts`)
   - `date_bdt TEXT NOT NULL`, `visitor_hash TEXT NOT NULL`, `first_path TEXT`, `last_path TEXT`, `hits INTEGER NOT NULL DEFAULT 1`, `created_at TEXT NOT NULL`, `PRIMARY KEY (date_bdt, visitor_hash)`
3. **`site_page_daily_stats`** (`0001_site_analytics.sql`, runtime `analytics-api.ts`)
   - `date_bdt TEXT NOT NULL`, `path TEXT NOT NULL`, `views INTEGER NOT NULL DEFAULT 0`, `PRIMARY KEY (date_bdt, path)`
4. **`university_deadlines`** (`0002_university_deadlines.sql`, runtime `deadlines-store.ts`)
   - `id TEXT PRIMARY KEY`, `university_slug TEXT NOT NULL`, `university_name TEXT NOT NULL`, `call_label TEXT NOT NULL`, `degree_level TEXT`, `open_date TEXT`, `close_date TEXT`, `raw_date_text TEXT NOT NULL`, `application_fee TEXT`, `english_requirement TEXT`, `moi_accepted INTEGER NOT NULL DEFAULT 0`, `status TEXT NOT NULL`, `source_url TEXT NOT NULL`, `portal_url TEXT`, `updated_at TEXT NOT NULL`
   - Indexes: `idx_university_deadlines_status (status)`, `idx_university_deadlines_updated (updated_at)`
5. **`deadline_sync_logs`** (`0002_university_deadlines.sql`, runtime `deadlines-store.ts`)
   - `id INTEGER PRIMARY KEY AUTOINCREMENT`, `synced_at TEXT NOT NULL`, `universities_count INTEGER NOT NULL`, `calls_count INTEGER NOT NULL`, `status TEXT NOT NULL`, `error_message TEXT`
6. **`seat_alert_subscribers`** (`0003_seat_alerts_notified_sessions.sql` + runtime `seat-alerts-api.ts` `ensureSeatAlertColumns`)
   - `phone TEXT PRIMARY KEY`, `full_name TEXT`, `email TEXT`, `active INTEGER NOT NULL DEFAULT 1`, `created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)`, `notified_sessions TEXT NOT NULL DEFAULT '[]'`, `preferred_lang TEXT NOT NULL DEFAULT 'bn'`

### B. Runtime-Only Tables (NOT in `d1/migrations/`)

7. **`portal_staff`** (`src/lib/portal-api.ts` `ensureBootstrapped`)
   - `id TEXT PRIMARY KEY`, `name TEXT`, `email TEXT UNIQUE`, `password_hash TEXT`, `role TEXT`, `phone TEXT`, `active INTEGER DEFAULT 1`, `created_at TEXT`
8. **`portal_students`** (`src/lib/portal-api.ts` `ensureBootstrapped`)
   - `id TEXT PRIMARY KEY`, `full_name TEXT`, `email TEXT UNIQUE`, `password_hash TEXT`, `phone TEXT`, `active INTEGER DEFAULT 1`, `created_at TEXT`, `updated_at TEXT`, `data JSON`
9. **`portal_rate_limits`** (`src/lib/portal-api.ts` `ensureBootstrapped`)
   - `ip TEXT PRIMARY KEY`, `attempts INTEGER DEFAULT 0`, `locked_until TEXT`, `last_attempt TEXT`
10. **`portal_cms`** (`src/lib/portal-api.ts` `ensureBootstrapped`)
    - `key TEXT PRIMARY KEY`, `value_json TEXT NOT NULL`, `updated_at TEXT`
11. **`site_settings`** (`src/lib/admin-cms.ts` `ensureAdminCmsTables`)
    - `key TEXT PRIMARY KEY`, `value_json TEXT NOT NULL`, `updated_at INTEGER NOT NULL`
12. **`page_configs`** (`src/lib/admin-cms.ts` `ensureAdminCmsTables`)
    - `route_path TEXT PRIMARY KEY`, `eyebrow`, `title`, `subtitle`, `cta_label`, `cta_href`, `video_url`, `poster_url`, `video_enabled INTEGER DEFAULT 1`, `custom_notice`, `is_published INTEGER DEFAULT 1`, `updated_at INTEGER NOT NULL`
13. **`university_overrides`** (`src/lib/admin-cms.ts` `ensureAdminCmsTables`)
    - `slug TEXT PRIMARY KEY`, `fee`, `english`, `cgpa`, `portal_url`, `dsu_agency`, `featured INTEGER DEFAULT 0`, `custom_description`, `campus_image`, `updated_at INTEGER NOT NULL`
14. **`deadline_overrides`** (`src/lib/admin-cms.ts` `ensureAdminCmsTables`)
    - `id TEXT PRIMARY KEY`, `university_slug TEXT NOT NULL`, `call_name TEXT NOT NULL`, `level`, `open_date`, `close_date`, `fee`, `portal_url`, `status DEFAULT 'Open'`, `notes`, `hidden INTEGER DEFAULT 0`, `updated_at INTEGER NOT NULL`
15. **`blog_posts`** (`src/lib/admin-cms.ts` `ensureAdminCmsTables`)
    - `slug TEXT PRIMARY KEY`, `title TEXT NOT NULL`, `category DEFAULT 'Admissions 2026/27'`, `summary`, `body_markdown`, `cover_image`, `reading_time_min DEFAULT 5`, `is_published INTEGER DEFAULT 1`, `updated_at INTEGER NOT NULL`
16. **`seat_alert_attempts`** (`src/lib/seat-alert-delivery.ts` `ensureSeatAlertAttempts`)
    - `phone TEXT NOT NULL`, `session_id TEXT NOT NULL`, `status TEXT NOT NULL`, `attempts INTEGER NOT NULL DEFAULT 1`, `updated_at INTEGER NOT NULL`, `PRIMARY KEY (phone, session_id)`
17. **`cents_sessions_cache`** (`src/lib/seat-alerts-api.ts` `syncCisiaSeatsAndNotify`)
    - `id TEXT PRIMARY KEY`, `university TEXT NOT NULL`, `test_date TEXT NOT NULL`, `seats INTEGER`, `status TEXT NOT NULL`, `last_seen INTEGER NOT NULL DEFAULT (unixepoch() * 1000)`

---

## 4. Schema Relationship Diagram

```mermaid
erDiagram
  portal_students {
    TEXT id PK
    TEXT email UK
    TEXT password_hash
    INTEGER active
    JSON data
  }
  portal_staff {
    TEXT id PK
    TEXT email UK
    TEXT role
    INTEGER active
  }
  portal_rate_limits {
    TEXT ip PK
    INTEGER attempts
    TEXT locked_until
  }
  portal_cms {
    TEXT key PK
    TEXT value_json
  }
  seat_alert_subscribers {
    TEXT phone PK
    INTEGER active
    TEXT notified_sessions
    TEXT preferred_lang
  }
  seat_alert_attempts {
    TEXT phone PK
    TEXT session_id PK
    TEXT status
    INTEGER attempts
  }
  cents_sessions_cache {
    TEXT id PK
    TEXT university
    TEXT status
  }
  university_deadlines {
    TEXT id PK
    TEXT university_slug
    TEXT status
  }
  deadline_overrides {
    TEXT id PK
    TEXT university_slug
    INTEGER hidden
  }
  deadline_sync_logs {
    INTEGER id PK
    TEXT synced_at
    TEXT status
  }

  portal_staff ||--o{ portal_students : "assigned_counselor (logical in data JSON)"
  seat_alert_subscribers ||--o{ seat_alert_attempts : "phone"
  cents_sessions_cache ||--o{ seat_alert_attempts : "session_id"
  university_deadlines ||--o{ deadline_overrides : "university_slug (logical)"
```

---

## 5. Runtime Bootstrap vs Wrangler Migrations Analysis

- **Partial migration coverage:** Only 6 of 17 D1 tables appear in `d1/migrations/` (`0001`–`0003`). The remaining 11 tables (`portal_*`, `site_settings`, `page_configs`, `university_overrides`, `deadline_overrides`, `blog_posts`, `seat_alert_attempts`, `cents_sessions_cache`) are created **only** via runtime DDL.
- **Idempotency & race conditions:**
  - `deadlines-store.ts` (`ensureDeadlinesSchema`) caches a `WeakMap<DeadlinesD1, Promise<void>>` so concurrent requests share one initialization promise.
  - `portal-api.ts` (`ensureBootstrapped`) sets `d1Bootstrapped = true` **before** `await db.batch(...)`. Concurrent cold-start requests in the same Worker isolate can bypass `await db.batch(...)` before tables finish creating, and if `db.batch(...)` fails, `d1Bootstrapped` remains `true` for the isolate's lifetime.
  - `analytics-api.ts` (`schemaReady = true` set after `batch`) has a small cold-start race window where two concurrent requests both run `CREATE TABLE IF NOT EXISTS`.
  - `admin-cms.ts` (`ensureAdminCmsTables`) runs 5 `CREATE TABLE IF NOT EXISTS` statements sequentially on every snapshot read/write.
- **DDL in request paths:** Application requests perform runtime `CREATE TABLE IF NOT EXISTS` and `ALTER TABLE` (`seat_alert_subscribers`). An older Worker deployment lacking newer columns would not drop columns, but could fail if it expects a different schema or if `d1_migrations` is out of sync.

---

## 6. Wrangler Migration History & Existing Database Baselining Strategy

Because production `whatsapp-bot-db` already exists and has been populated via runtime bootstrap (and possibly partial manual/Wrangler migrations), **you must NOT run `wrangler d1 migrations apply` with raw `CREATE TABLE` / `ALTER TABLE` statements against production without baselining first**:
- `0003_seat_alerts_notified_sessions.sql` contains bare `ALTER TABLE seat_alert_subscribers ADD COLUMN notified_sessions ...` and `ADD COLUMN preferred_lang ...`, which **fail with `duplicate column name`** in SQLite if those columns were already added by `ensureSeatAlertColumns()` at runtime.

### Safe Baselining Strategy
1. **Configure `migrations_dir`:** Add `migrations_dir: "d1/migrations"` to `scripts/prepare-deploy.mjs` (or a dedicated Wrangler config) only when ready to adopt Wrangler-managed migrations in Task 12E.
2. **Create a consolidated baseline migration (`0004_portal_and_cms_baseline.sql`)** using `CREATE TABLE IF NOT EXISTS` for all 11 runtime-only tables (`portal_staff`, `portal_students`, `portal_rate_limits`, `portal_cms`, `site_settings`, `page_configs`, `university_overrides`, `deadline_overrides`, `blog_posts`, `seat_alert_attempts`, `cents_sessions_cache`).
3. **Inspect remote `d1_migrations` table (owner-approved step in Task 12E):** Check which migrations (`0001`–`0003`) are already recorded in `d1_migrations` and whether `notified_sessions` / `preferred_lang` already exist on `seat_alert_subscribers`.
4. **Baseline without re-running destructive/duplicate DDL:** If `0001`–`0003` were already applied via runtime DDL, record them in `d1_migrations` (or mark applied after verifying schema parity) rather than re-running duplicate `ALTER TABLE` statements.
5. **Future changes:** Record all new `CREATE TABLE` / `ALTER TABLE` / `CREATE INDEX` changes strictly as numbered SQL files in `d1/migrations/`, test locally against `wrangler d1 migrations apply --local`, and eventually phase out runtime DDL once all environments are baselined.

---

## 7. Student Portal Encryption & Key Management Readiness

Inspected `src/lib/portal-credentials-crypto.ts`, `src/lib/portal-api.ts`, `src/lib/portal-credentials-migration.ts`, and `scripts/migrate-portal-credentials.mjs`:

- **Algorithm & IV:** `AES-256-GCM` with 12-byte `crypto.getRandomValues` IV and 128-bit auth tag.
- **Envelope:** `{ v: 1, alg: "AES-256-GCM", iv: "<base64url>", ct: "<base64url>" }` stored in `universityCredentials[i].passwordEncrypted`. Plaintext `password` is deleted on write and `passwordConfigured: true` is set.
- **AAD binding:** `eb-portal-cred-v1:${studentId}:${credId}` prevents ciphertext relocation across students or credential entries.
- **Key format (`PORTAL_CREDENTIALS_ENCRYPTION_KEY`):** 32-byte key decoded from 64 hex characters or 32-byte Base64/Base64URL.
- **Fail-closed behavior:** If `PORTAL_CREDENTIALS_ENCRYPTION_KEY` is missing or invalid, `encryptCredentialsForStorage` refuses to store plaintext and returns an error (`503` on write); `decryptCredentialsForOwner` returns `""` without leaking ciphertext.
- **Owner-only decryption & admin masking:** `decryptCredentialsForOwner` runs only on `/api/portal/me` for the authenticated owner; `maskCredentialsForList` strips `passwordEncrypted` and masks `password` to `""` on list/admin overview responses.
- **Key separation:** `PORTAL_AUTH_SECRET` (HMAC-SHA256 session signing) and `PORTAL_CREDENTIALS_ENCRYPTION_KEY` (AES-256-GCM credential encryption) are strictly separate env vars and must never share the same secret value.
- **Key loss & rotation:** Current `v: 1` envelopes do not carry a `kid` (key ID). Losing `PORTAL_CREDENTIALS_ENCRYPTION_KEY` permanently renders encrypted university passwords unrecoverable. Key rotation requires an offline/scripted decrypt-with-old-key + re-encrypt-with-new-key pass before swapping the Worker secret.
- **Storage:** Generate via `openssl rand -hex 32`; store in Cloudflare Workers Secrets (`wrangler secret put PORTAL_CREDENTIALS_ENCRYPTION_KEY`); never store in D1, git, or client bundles.

---

## 8. Legacy Credential Migration Production Runbook (Hypothetical — All Remote Steps NOT EXECUTED)

1. **Pre-migration approval:** Obtain explicit owner sign-off and schedule a low-traffic window. *(NOT EXECUTED)*
2. **D1 backup:** Export production `whatsapp-bot-db` via `npx wrangler d1 export whatsapp-bot-db --remote --output <external-backup.sql>` (and verify local SQLite conversion if using the CLI offline). *(NOT EXECUTED)*
3. **Backup verification:** Verify non-zero size, `portal_students` row count, and schema integrity. *(NOT EXECUTED)*
4. **Key provisioning prerequisite:** Confirm `PORTAL_CREDENTIALS_ENCRYPTION_KEY` is provisioned in Cloudflare Workers Secrets. *(NOT EXECUTED)*
5. **Dry-run on authorized copy:** Run `npm run portal:credentials:migrate -- --local --db <authorized-copy.sqlite> --dry-run` with the production key in env (never on CLI). *(NOT EXECUTED)*
6. **Record-count reconciliation:** Confirm `sum(countsByState) === credentialEntriesScanned + rowLevelFailures` and inspect any `INVALID_RECORD` / `MISSING_CREDENTIAL_ID` issues. *(NOT EXECUTED)*
7. **Controlled migration window & write coordination:** Pause/minimize concurrent student portal credential edits during the window to avoid overwriting newly migrated rows with stale client payloads. *(NOT EXECUTED)*
8. **Migration apply:** Execute migration against the authorized target and verify `migratedCount` and `DECRYPTION_FAILED === 0`. *(NOT EXECUTED)*
9. **Post-migration storage inspection:** Verify zero non-empty `password` plaintext fields remain in `portal_students.data` without printing secret values. *(NOT EXECUTED)*
10. **API decryption & access validation:** Test `/api/portal/login`, `/api/portal/me` (owner decryption), and admin student list (masked `password: ""`). *(NOT EXECUTED)*
11. **Monitoring & Rollback:** Monitor Worker logs for `503`/decryption errors; if systemic decryption failure occurs, restore the D1 backup and coordinate Worker rollback (code rollback alone does NOT restore plaintext credentials). *(NOT EXECUTED)*

---

## 9. Student Portal Data Protection Findings

- **Fail-closed D1:** `portal-api.ts` returns HTTP `503` when `env.DB` is missing in production/runtime (no silent `memStudents` fallback).
- **Browser storage hygiene:** `student-store.ts` actively removes legacy `localStorage` keys (`STORAGE_KEY_STUDENTS`, `STORAGE_KEY_COADMINS`, `STORAGE_KEY_STUDENT_SESSION`, `STORAGE_KEY_STAFF_SESSION`) and keeps student records in-memory only for the active session.
- **Other `localStorage` usage:** Limited to non-sensitive UI preferences (`useBookmarkedUniversities.ts`, `CookieConsent.tsx`) and CEnT-S tracker display state (`eb_cents_subscriber`, `eb_cents_seen_sessions`).
- **Demo seeding:** `isDemoSeedingAllowed(env)` restricts `EB-2026-001` / `admin@eurobangla.com` seeding to explicit local/test environments with configured demo passwords.

---

## 10. Production Environment Readiness Matrix

| Requirement | Local Evidence | Production Status |
|---|---|---|
| D1 binding (`DB` -> `whatsapp-bot-db`) | `scripts/prepare-deploy.mjs` configures binding | `PASS — Repository configuration verified` |
| Portal schema (`portal_students`, etc.) | Runtime bootstrap verified locally | `NOT VERIFIED — Production evidence unavailable` |
| `PORTAL_AUTH_SECRET` | Fail-closed in `portal-api.ts` | `NOT VERIFIED — Production evidence unavailable` |
| `PORTAL_CREDENTIALS_ENCRYPTION_KEY` | Fail-closed 32-byte AES-GCM key in `portal-credentials-crypto.ts` | `NOT VERIFIED — Production evidence unavailable` |
| Legacy credential migration | Fresh isolated D1 rehearsal passed (Task 12C.1) | `NOT EXECUTED — Production operation prohibited in this task` |
| D1 backup and restore | Local SQLite backup/rollback passed | `NOT VERIFIED — Production evidence unavailable` |
| Wrangler migration history | `0001`–`0003` exist; `migrations_dir` unset; 11 tables runtime-only | `FAIL — Requirement not met` |
| Student login | Local Wrangler D1 test passed (`200`) | `NOT VERIFIED — Production evidence unavailable` |
| Credential decryption | Local Wrangler D1 test + restart passed (`200`) | `NOT VERIFIED — Production evidence unavailable` |
| Demo seed disabled | `isDemoSeedingAllowed` blocks prod | `PASS — Repository configuration verified` |
| Monitoring/recovery | `deadline_sync_logs` + console error capture | `NOT VERIFIED — Production evidence unavailable` |

---

## 11. Recommended Deployment & Rollback Sequence (Future Owner-Approved Work)

1. Provision `PORTAL_AUTH_SECRET` and `PORTAL_CREDENTIALS_ENCRYPTION_KEY` (separate 32-byte secrets) in Cloudflare Workers Secrets **before** deploying Task 12B/12C code.
2. Verify `DB` binding (`whatsapp-bot-db`) and export a verified production D1 backup.
3. Baseline `d1_migrations` and `d1/migrations/` (including `0004_portal_and_cms_baseline.sql`) without re-running duplicate `ALTER TABLE` statements.
4. Execute legacy credential migration during a controlled window and verify `0` plaintext credentials remain.
5. Deploy Worker build (`npm run build` -> deploy `.output/server/wrangler.json`).
6. Run post-deployment smoke tests: login (`200`), `/api/portal/me` decryption, and admin list masking.
7. **Rollback rule:** Code rollback alone will NOT decrypt or revert migrated `passwordEncrypted` envelopes if the key is removed or incompatible. Always keep the pre-migration D1 backup and `PORTAL_CREDENTIALS_ENCRYPTION_KEY` available if rolling back.

---

## 12. Automated Local Verification Results (Sequential)

1. `npx tsc --noEmit` — **PASS** (`exit 0`)
2. `npm run lint` — **PASS** (`exit 0`, `0` errors, `7` pre-existing warnings)
3. `npm test` — **PASS** (`exit 0`, `37` test files, `355/355` tests passed)
4. `npm run build` — **PASS** (`exit 0`)

---

## 13. Findings by Severity

- **Critical:** None in local code; **Production Blocker:** `PORTAL_CREDENTIALS_ENCRYPTION_KEY` must be provisioned in Cloudflare Workers Secrets before deploying Task 12B+ code, otherwise credential writes will fail closed (`503`) and new encrypted credentials cannot be written.
- **High:**
  1. `migrations_dir` is not configured in `scripts/prepare-deploy.mjs`, and 11 of 17 D1 tables are runtime-only without tracked Wrangler SQL migrations.
  2. `0003_seat_alerts_notified_sessions.sql` uses non-idempotent `ALTER TABLE ... ADD COLUMN`, which will fail against a runtime-bootstrapped database unless baselined.
- **Medium:**
  1. `portal-api.ts` `ensureBootstrapped` sets `d1Bootstrapped = true` before `await db.batch(...)` (cold-start race window and no reset on transient failure).
  2. `v: 1` encryption envelopes have no `kid` field, requiring full re-encryption on key rotation.
- **Low:**
  1. `admin-cms.ts` `ensureAdminCmsTables` executes 5 `CREATE TABLE IF NOT EXISTS` statements on every read/write without a per-isolate promise cache.

---

## 14. Recommended Task 12E Implementation Scope

1. Add `d1/migrations/0004_portal_and_cms_baseline.sql` (`CREATE TABLE IF NOT EXISTS` for all 11 runtime-only tables) and configure `migrations_dir: "d1/migrations"` in `scripts/prepare-deploy.mjs`.
2. Replace `d1Bootstrapped` boolean in `portal-api.ts` (and `schemaReady` in `analytics-api.ts`) with a `WeakMap<D1, Promise<void>>` pattern matching `deadlines-store.ts`.
3. Add a safe, owner-approved production baselining & migration execution checklist for `whatsapp-bot-db`.
