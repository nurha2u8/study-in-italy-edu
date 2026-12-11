# TASK 12F.1.5 — Isolated Supabase Staging Migration & Real PostgreSQL Acceptance

**Date:** 2026-12-11  
**Branch:** `recovery/task-12-supabase-staging-acceptance` (branched from `5357b66`)  
**Production Status:** `PRODUCTION NOT MODIFIED`

---

## 1. Staging Project Isolation & Credential Availability

- **Staging Project Reference:** `ajzjvsdeqhzbrjmlzexm` (`db.ajzjvsdeqhzbrjmlzexm.supabase.co:5432`)
- **Existing Non-Staging Project Reference (`.env`):** `khmmjhnwqgnvaqzngriy` (`distinctProjects: true`)
- **Credential Storage:** Ephemeral gitignored `.dev.vars` (verified ignored via `.gitignore:27:.dev.vars`); zero secrets committed to Git or printed in logs/reports.
  - `SUPABASE_STAGING_URL`: Present
  - `SUPABASE_STAGING_PUBLISHABLE_KEY`: Present
  - `SUPABASE_STAGING_ANON_KEY`: Present
  - `SUPABASE_STAGING_SECRET_KEY`: Present
  - `SUPABASE_STAGING_DB_URL`: Present
- **Supabase CLI Version:** `3.6.0` (repository remains unlinked from any remote project).

---

## 2. Migration Dry-Run & Application Results

- **Dry-run (`npx supabase db push --db-url [REDACTED] --dry-run`):** `PASS — Migration application verified`
  - Confirmed blank staging database with 3 pending migrations:
    1. `20261211000001_existing_supabase_tables.sql`
    2. `20261211000002_unified_d1_foundation.sql`
    3. `20261211000003_student_documents_and_outbox.sql`
- **Apply (`npx supabase db push --db-url [REDACTED] --yes`):** `PASS — Migration application verified`
  - All 3 migrations applied cleanly with zero errors.

---

## 3. Real Hosted Staging PostgreSQL Verification (`ajzjvsdeqhzbrjmlzexm`)

Executed live against `https://ajzjvsdeqhzbrjmlzexm.supabase.co` via PostgREST + `@supabase/supabase-js`:

1. **26-Table Verification:** `PASS — Staging PostgreSQL verified` (`26/26` tables verified queryable: 7 Drizzle-derived tables + 17 D1-backed tables + `student_documents` + `notification_outbox`).
2. **RLS & Grants Behavior (Non-Privileged `anon` / Publishable Key):** `PASS — RLS behavior verified`
   - **13/13** private tables (`portal_staff`, `portal_students`, `portal_rate_limits`, `deadline_overrides`, `deadline_sync_logs`, `seat_alert_subscribers`, `seat_alert_attempts`, `cents_sessions_cache`, `site_daily_stats`, `site_daily_visitors`, `site_page_daily_stats`, `student_documents`, `notification_outbox`) denied `anon` reads (`HTTP 401`, SQLSTATE `42501`).
   - **10/10** intended public-read tables (`university_deadlines`, `regional_scholarships`, `reviews`, `application_calls`, `program_verifications`, `portal_cms`, `site_settings`, `page_configs`, `university_overrides`, `blog_posts`) confirmed readable by `anon`.
   - **6/6** `SECURITY DEFINER` RPCs denied to `anon`.
3. **Six RPC Execution Results (`service_role` with Synthetic Data):** `PASS — RPC execution verified`
   - `register_student_document_with_outbox`: Rejected invalid `document_category` (`invalid_cat`), created `student_documents` + `notification_outbox` atomically (`deduplicated: false`), and deduplicated repeat registration (`deduplicated: true`) without duplicate outbox rows.
   - `claim_notification_outbox` & `settle_notification_outbox`: Verified `attempt_count: 1` -> `failed` (`SYNTHETIC_RETRY`) -> `attempt_count: 2` -> `sent` (`wamid.stg.1`).
   - `record_site_visit`: Executed cleanly for synthetic date `2026-12-11` and visitor hash.
   - `claim_seat_alert_attempt`: Claimed first attempt (`true`) and blocked duplicate pending claim (`false`).
   - `replace_university_deadlines`: Upserted synthetic deadline and recorded `deadline_sync_logs` entry.
4. **Synthetic Data Cleanup:** `COMPLETE` — Deleted `EB-STG-TEST-1`, `+8801700000888`, `dl-stg-1`, synthetic `deadline_sync_logs` row, and `2026-12-11` analytics test rows; schema and migrations preserved intact.

---

## 4. Sequential Local Verification (After Final Checks)

1. `npx tsc --noEmit` — **PASS** (`TSC_EXIT=True` / `0`)
2. `npm run lint` — **PASS** (`LINT_EXIT=True` / `0`, `0` errors, `7` pre-existing warnings)
3. `npm test` — **PASS** (`TEST_EXIT=0`, `38` test files, `361/361` tests passed; note `src/lib/supabase-foundation.test.ts` uses `MOCKED — Simulated behavior only` for unit tests while live staging PostgreSQL is verified above)
4. `npm run build` — **PASS** (`BUILD_EXIT=0`)
