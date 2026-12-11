# TASK 12E — Complete Cloudflare D1 to Supabase PostgreSQL Migration Audit

**Date:** 2026-12-11  
**Branch:** `recovery/task-12-supabase-migration-audit` (branched from `57cfb7a`)  
**Scope:** READ-ONLY architecture and data migration audit for migrating all application-owned Cloudflare D1 databases to Supabase PostgreSQL (`https://it.alii.uk`). No remote DB access, no schema changes, no deployments.

---

## 1. Git Preflight

- **Repository root:** `C:\Users\Asus\Music\study-in-italy-edu`
- **Base branch & commit:** `recovery/task-12-d1-production-readiness-audit` at `57cfb7a`
- **Audit branch:** `recovery/task-12-supabase-migration-audit`
- **Ancestry verified:** `57cfb7a` (Task 12D), `d33f946` (Task 12C.1), `bff702d` (Task 12C), `5b3bdf1` (Task 12B), `737f9ed` (Task 12A)
- **Preserved files:** All existing untracked audit reports in `design-redesign/` remain untouched.

---

## 2. Complete D1 Database Binding Inventory

| Binding | Type | Target Name / Reference | Purpose |
|---|---|---|---|
| `DB` | Cloudflare D1 Database | `whatsapp-bot-db` (`ccc0016a-...-6866d690454b`, configured in `scripts/prepare-deploy.mjs`) | Primary application SQLite database (only D1 binding in the app) |
| `WACRM` | Cloudflare Service Binding (NOT D1) | `whatsapp-automations-bot` | Worker-to-Worker RPC/HTTP binding for WhatsApp CRM messaging (`seat-alerts-api.ts`, `readiness-api.ts`) |

- **No other D1 bindings exist** in `src/`, `scripts/`, `d1/`, `public/`, or `.output/server/wrangler.json`.
- `src/lib/d1-runtime.ts` exposes `setRuntimeDb(env)` / `getRuntimeDb()` exclusively for `env.DB`, called on every `fetch` and `scheduled` invocation in `src/server.ts`.

---

## 3. All 17 D1 Tables and Their Application Consumers

Recalculated across `d1/migrations/` and all runtime DDL in `src/lib/`:

| # | D1 Table | Source | Feature Area | Consumers / API Paths |
|---|---|---|---|---|
| 1 | `portal_staff` | Runtime (`portal-api.ts`) | Student Portal / Admin | `portal-api.ts` (staff auth, `/api/admin/users`, co-admin CRUD) |
| 2 | `portal_students` | Runtime (`portal-api.ts`) | Student Portal | `portal-api.ts` (`/api/portal/login`, `/api/portal/me`, `/api/portal/student/update`, `/api/portal/admin/students`, `/api/admin/users`) |
| 3 | `portal_rate_limits` | Runtime (`portal-api.ts`) | Student Portal Auth | `portal-api.ts` (IP login brute-force lockouts) |
| 4 | `portal_cms` | Runtime (`portal-api.ts`) | Admin / CMS | `portal-api.ts` (public/admin CMS JSON key-value store) |
| 5 | `site_settings` | Runtime (`admin-cms.ts`) | Admin / CMS | `admin-api.ts`, `admin-cms.ts` |
| 6 | `page_configs` | Runtime (`admin-cms.ts`) | Admin / CMS | `admin-api.ts`, `admin-cms.ts` |
| 7 | `university_overrides` | Runtime (`admin-cms.ts`) | Admin / CMS | `admin-api.ts`, `admin-cms.ts` |
| 8 | `deadline_overrides` | Runtime (`admin-cms.ts`) | Admin / Deadlines | `admin-api.ts`, `admin-cms.ts` |
| 9 | `blog_posts` | Runtime (`admin-cms.ts`) | Admin / CMS | `admin-api.ts`, `admin-cms.ts` |
| 10 | `university_deadlines` | `0002_university_deadlines.sql` + runtime | Deadlines | `deadlines-store.ts`, `deadlines-api.ts`, `calls.ts`, `server.ts` (`0 */6 * * *` cron) |
| 11 | `deadline_sync_logs` | `0002_university_deadlines.sql` + runtime | Deadlines | `deadlines-store.ts`, `deadlines-api.ts`, `calls.ts` |
| 12 | `seat_alert_subscribers` | `0003_seat_alerts_notified_sessions.sql` + runtime | CEnT-S & WhatsApp | `seat-alerts-api.ts` (`/api/seat-alerts/register`, `*/15 * * * *` cron) |
| 13 | `seat_alert_attempts` | Runtime (`seat-alert-delivery.ts`) | CEnT-S & WhatsApp | `seat-alert-delivery.ts`, `seat-alerts-api.ts` (delivery deduplication) |
| 14 | `cents_sessions_cache` | Runtime (`seat-alerts-api.ts`) | CEnT-S & WhatsApp | `seat-alerts-api.ts` (`syncCisiaSeatsAndNotify`) |
| 15 | `site_daily_stats` | `0001_site_analytics.sql` + runtime | Analytics | `analytics-api.ts` (`/api/analytics/*`) |
| 16 | `site_daily_visitors` | `0001_site_analytics.sql` + runtime | Analytics | `analytics-api.ts` |
| 17 | `site_page_daily_stats` | `0001_site_analytics.sql` + runtime | Analytics | `analytics-api.ts` |

*(Confirmed `bot-api.ts` and `readiness-api.ts` do not read or write D1.)*

---

## 4. Existing Supabase Integration Audit

- **Package installed:** `@supabase/supabase-js` (`^2.119.0`).
- **Existing types & migrations:** `src/integrations/supabase/types.ts` and `drizzle/migrations/` (`0000`–`0006`) define 7 existing Postgres tables (`application_calls`, `consultation_requests`, `program_reports`, `program_verifications`, `regional_scholarships`, `reviews`, `user_roles`) and `has_role`.
- **Current runtime consumers:**
  1. `src/lib/scholarships.ts` — reads `regional_scholarships` via `SUPABASE_URL` + `SUPABASE_PUBLISHABLE_KEY`, falling back to `src/data/scholarships.json`.
  2. `src/lib/submissions.functions.ts` — inserts into `reviews`, `program_reports`, and `consultation_requests` using `SUPABASE_SERVICE_ROLE_KEY` (or publishable key fallback) and `SUPABASE_URL`.
  3. `src/lib/seat-alerts-api.ts` — uses PostgREST (`upsertSubscriberInSupabase` with `SEAT_ALERTS_SUPABASE_URL` + `SEAT_ALERTS_SUPABASE_SERVICE_KEY`) as a **fallback** when D1 fails.
- **Authentication:** Custom portal sessions (`eb_portal_session` HMAC-SHA256 cookie signed with `PORTAL_AUTH_SECRET`, PBKDF2-SHA256 password hashes in `portal_students`/`portal_staff`). Supabase Auth is **not** used for student portal login.

---

## 5. SQLite-to-PostgreSQL Compatibility Matrix

| SQLite Pattern | Occurrences | Classification | PostgreSQL Conversion |
|---|---|---|---|
| `CREATE TABLE IF NOT EXISTS` / `TEXT` / `INTEGER` | All 17 tables | Requires conversion | Standardize on `TIMESTAMPTZ` for timestamps, `BOOLEAN` for `active`/`hidden`/`featured`/`is_published`/`moi_accepted`, `JSONB` for JSON columns (`data`, `value_json`, `notified_sessions`) |
| `INSERT OR IGNORE INTO site_daily_visitors ...` | `analytics-api.ts:131` | Requires conversion | `INSERT INTO ... ON CONFLICT (date_bdt, visitor_hash) DO NOTHING` |
| `ON CONFLICT(...) DO UPDATE SET ... excluded.*` | `admin-api.ts`, `analytics-api.ts`, `deadlines-store.ts`, `portal-api.ts`, `seat-alert-delivery.ts`, `seat-alerts-api.ts` | Compatible (standard PG) | Supported natively in PostgreSQL (`ON CONFLICT (...) DO UPDATE SET ...`) |
| `PRAGMA table_info(...)` | `seat-alerts-api.ts:452` | Requires removal / app change | Remove runtime `PRAGMA` DDL; manage schema exclusively via Supabase SQL migrations |
| `INTEGER PRIMARY KEY AUTOINCREMENT` | `deadline_sync_logs` (`0002`) | Requires conversion | `BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY` |
| `unixepoch() * 1000` default | `seat_alert_subscribers`, `cents_sessions_cache` | Requires conversion | `(EXTRACT(EPOCH FROM now()) * 1000)::BIGINT` or `TIMESTAMPTZ DEFAULT now()` |
| `db.batch([...])` atomicity | `analytics-api.ts`, `deadlines-store.ts`, `portal-api.ts` | Requires application logic change | Replace with PostgreSQL RPC functions (`CREATE FUNCTION ...`) when using PostgREST (`@supabase/supabase-js`) so multi-statement writes execute in one atomic PG transaction |
| `LIKE '%...'` | `seat-alerts-api.ts:1182` | Needs special testing | Postgres `LIKE` is case-sensitive; use `ILIKE` where case-insensitive matching is intended |
| `?` / `?1` positional placeholders | All D1 prepared queries | Requires conversion | Replaced by `@supabase/supabase-js` query builder / `.rpc()` named parameters |

---

## 6. Proposed Unified Supabase PostgreSQL Schema

All 17 D1 tables map cleanly into the `public` schema alongside the existing 7 tables (`regional_scholarships`, `reviews`, `consultation_requests`, `program_reports`, `program_verifications`, `application_calls`, `user_roles`):

- **Portal:** `portal_staff` (`id TEXT PK`, `email TEXT UNIQUE`, `password_hash TEXT`, `role TEXT`, `active BOOLEAN`, `created_at TIMESTAMPTZ`), `portal_students` (`id TEXT PK`, `full_name TEXT`, `email TEXT UNIQUE`, `password_hash TEXT`, `phone TEXT`, `active BOOLEAN`, `created_at TIMESTAMPTZ`, `updated_at TIMESTAMPTZ`, `data JSONB`), `portal_rate_limits` (`ip TEXT PK`, `attempts INT`, `locked_until TIMESTAMPTZ`, `last_attempt TIMESTAMPTZ`), `portal_cms` (`key TEXT PK`, `value_json JSONB`, `updated_at TIMESTAMPTZ`).
- **Admin CMS:** `site_settings`, `page_configs`, `university_overrides`, `deadline_overrides`, `blog_posts` (using `BOOLEAN` for flags and `BIGINT` or `TIMESTAMPTZ` for `updated_at`).
- **Deadlines:** `university_deadlines` (indexed on `status`, `updated_at`, `university_slug`), `deadline_sync_logs` (`BIGINT GENERATED ALWAYS AS IDENTITY PK`).
- **CEnT-S & WhatsApp:** `seat_alert_subscribers` (`phone TEXT PK`, `notified_sessions JSONB DEFAULT '[]'::jsonb`, `preferred_lang TEXT DEFAULT 'bn'`), `seat_alert_attempts` (`PRIMARY KEY (phone, session_id)`, FK to `seat_alert_subscribers(phone) ON DELETE CASCADE`), `cents_sessions_cache` (`id TEXT PK`).
- **Analytics:** `site_daily_stats`, `site_daily_visitors`, `site_page_daily_stats` (with composite PKs preserved and retention pruning on `date_bdt`).

---

## 7. Supabase RLS and Ownership Strategy

- **Custom auth model:** Students authenticate via `eb_portal_session` (verified in Cloudflare Worker using `PORTAL_AUTH_SECRET`), **not** Supabase Auth JWTs.
- **RLS posture:** Enable RLS (`ALTER TABLE ... ENABLE ROW LEVEL SECURITY`) on **all 17 tables** with **deny-all default** for `anon` and `authenticated` roles on sensitive tables (`portal_students`, `portal_staff`, `portal_rate_limits`, `seat_alert_subscribers`, `seat_alert_attempts`, `site_daily_visitors`).
- **Public read-only tables (optional `anon` SELECT):** `university_deadlines`, `blog_posts` (where `is_published = true`), `page_configs`, `university_overrides`, `site_settings`, `portal_cms`.
- **Trusted server enforcement:** All Worker APIs use `SUPABASE_SERVICE_ROLE_KEY` exclusively server-side (never exposed to browser bundles) and enforce student ownership (`session.studentId === targetId`), staff role checks, and `maskCredentialsForList` / `decryptCredentialsForOwner` in Worker TypeScript before returning JSON.

---

## 8. Recommended Worker Connectivity Architecture

**Recommendation: Option A — `@supabase/supabase-js` (server-side PostgREST + PostgreSQL RPC functions) as the single primary data access layer.**

| Criterion | Option A: `@supabase/supabase-js` | Option B: Cloudflare Hyperdrive + `postgres.js` |
|---|---|---|
| Worker compatibility | Native `fetch`; zero TCP/socket config; already bundled in `package.json` | Requires Hyperdrive config + DB password + `postgres` driver |
| Existing repo alignment | Already used in `scholarships.ts`, `submissions.functions.ts`, and `seat-alerts-api.ts` | Introduces a second access pattern alongside `@supabase/supabase-js` |
| Multi-statement transactions | Handled via PostgreSQL `SECURITY DEFINER` RPC functions (`.rpc()`) | Native `BEGIN`/`COMMIT` SQL transactions |
| RLS integration | Works natively with PostgREST & service-role separation | Bypasses PostgREST RLS (executes as static DB role) |

Using **Option A** exclusively avoids split-brain client stacks, eliminates connection-pool exhaustion across Cloudflare Worker isolates, and keeps `src/integrations/supabase/types.ts` as the single typed contract.

---

## 9. Credential Encryption Compatibility

- **Zero re-encryption needed:** Existing `universityCredentials[i].passwordEncrypted` objects (`{ v: 1, alg: "AES-256-GCM", iv, ct }`) stored inside `portal_students.data` (migrated from SQLite `JSON` text to Postgres `JSONB`) preserve exact key/field structure.
- **AAD preserved verbatim:** `eb-portal-cred-v1:${studentId}:${credId}` remains unchanged because `portal_students.id` and `cred.id` are preserved 1:1.
- **Key requirement:** `PORTAL_CREDENTIALS_ENCRYPTION_KEY` remains a Worker-only secret; the key is never stored in Supabase.

---

## 10. Source-to-Target Mapping & Data Export / Import Strategy

1. **Export & backup:** Export production D1 (`whatsapp-bot-db`) to an external backup file; run Task 12C legacy credential encryption on the export/staging copy so zero plaintext passwords enter Postgres.
2. **Schema creation:** Apply Supabase SQL migrations (tables, indexes, FKs, RLS policies, and atomic RPCs for `record_site_visit`, `replace_university_deadlines`, `claim_seat_alert_attempt`).
3. **Import order:**
   - Independent tables first: `portal_staff`, `portal_students`, `portal_rate_limits`, `portal_cms`, `site_settings`, `page_configs`, `university_overrides`, `deadline_overrides`, `blog_posts`, `university_deadlines`, `deadline_sync_logs`, `cents_sessions_cache`, `site_daily_stats`, `site_daily_visitors`, `site_page_daily_stats`, `seat_alert_subscribers`.
   - Dependent table last: `seat_alert_attempts` (after `seat_alert_subscribers` due to FK).
4. **Validation:** Compare per-table row counts, primary-key sets, and sample `AES-256-GCM` decryption checks via `/api/portal/me` against a staging Worker before cutover.

---

## 11. Zero-Loss Migration & Cutover Plan

- **Avoid permanent dual-write:** Permanent dual-write introduces split-brain failure modes. Use a **brief controlled maintenance/write-freeze window**:
  1. Freeze admin/student portal mutations & pause D1 cron writes (deploy maintenance guard or brief read-only window).
  2. Export final D1 snapshot, validate row counts & credential encryption, import into Supabase PostgreSQL, and verify counts + FK integrity.
  3. Deploy Worker build configured with `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` (reading/writing Supabase).
  4. Run post-cutover verification: student login, credential decryption, admin CMS, deadlines sync, CEnT-S alert registration, analytics tracking.
  5. **Rollback:** Keep `whatsapp-bot-db` D1 intact (read-only/frozen) during the initial post-cutover monitoring window so Worker rollback + delta reconciliation remains possible without data loss.

---

## 12. Backup, Disaster Recovery, Capacity & Cost Assessment

- **Supabase Plan Capabilities (from official Supabase docs):**
  - **Free Plan:** 500 MB database size, Nano compute (shared CPU, 0.5 GB RAM), auto-pauses after 7 days of inactivity, **no automated backups** (manual `supabase db dump` only).
  - **Pro Plan ($25/mo+):** 8 GB disk included, Micro+ compute (1 GB RAM+), **7-day automated daily backups** (14 days Team, 30 days Enterprise), no auto-pause.
  - **Point-in-Time Recovery (PITR):** Paid add-on on Pro+ (requires Small+ compute; ~\$100/mo for 7-day retention).
- **Assessment for this workload:**
  - The Free Plan's **7-day inactivity auto-pause** and **lack of automated backups** make it unsuitable for a production platform handling student portal accounts, deadlines crons, and WhatsApp alerts.
  - **Minimum production baseline:** Supabase **Pro Plan** (automated daily backups, no auto-pause, 8 GB disk) — owner must confirm current Supabase plan tier before production cutover.

---

## 13. Required Server-Side Configuration Names

*(Names only; never commit values to `.env` or client bundles)*:
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SUPABASE_PUBLISHABLE_KEY` (existing public read key for non-sensitive public tables)
- `PORTAL_AUTH_SECRET` (existing Worker secret)
- `PORTAL_CREDENTIALS_ENCRYPTION_KEY` (existing 32-byte Worker secret)
- *Note:* Consolidate `SEAT_ALERTS_SUPABASE_URL` / `SEAT_ALERTS_SUPABASE_SERVICE_KEY` onto `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` during Phase 3.

---

## 14. Feature Migration Sequence & Criteria for Complete D1 Retirement

1. **Phase 1 (Foundation):** Supabase SQL migrations, RLS policies, atomic RPC functions, regenerated `types.ts`, shared server-only `supabase-server.ts` client.
2. **Phase 2 (Data Access Layer):** Typed repository adapters replacing `D1DatabaseLike` interfaces.
3. **Phase 3 (Feature Migration — in order):** Analytics (`analytics-api.ts`) -> Deadlines (`deadlines-store.ts`, `calls.ts`) -> Admin CMS (`admin-cms.ts`, `admin-api.ts`) -> CEnT-S & WhatsApp (`seat-alerts-api.ts`, `seat-alert-delivery.ts`) -> Student Portal (`portal-api.ts`).
4. **Phase 4 (Data Transfer):** Synthetic rehearsal -> production export -> import & verification.
5. **Phase 5 (Cutover):** Worker deployment -> cron & API validation -> monitoring window.
6. **Phase 6 (D1 Retirement Criteria):** Zero references to `env.DB`, `getRuntimeDb()`, `setRuntimeDb()`, or `d1_databases` in `src/` and `scripts/prepare-deploy.mjs`; all 355+ tests passing against Supabase repository mocks/local Supabase; verified production monitoring period complete.

---

## 15. Automated Local Verification Results (Sequential)

1. `npx tsc --noEmit` — **PASS** (`TSC_EXIT=0`)
2. `npm run lint` — **PASS** (`LINT_EXIT=0`, `0` errors, `7` pre-existing warnings)
3. `npm test` — **PASS** (`TEST_EXIT=0`, `37` test files, `355/355` tests passed)
4. `npm run build` — **PASS** (`BUILD_EXIT=0`)
