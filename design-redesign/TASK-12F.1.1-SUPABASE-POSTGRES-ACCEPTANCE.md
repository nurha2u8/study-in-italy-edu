# TASK 12F.1.1 — Supabase PostgreSQL Migration, RLS & RPC Security Acceptance

**Date:** 2026-12-11  
**Branch:** `recovery/task-12-supabase-foundation-acceptance` (branched from `5561eae`)  
**Production Status:** `PRODUCTION NOT MODIFIED`

---

## 1. Git Preflight

- **Repository root:** `C:\Users\Asus\Music\study-in-italy-edu`
- **Starting branch & commit:** `recovery/task-12-supabase-foundation` at `5561eae`
- **Acceptance branch:** `recovery/task-12-supabase-foundation-acceptance`
- **Preserved files:** All earlier Task 12A–12F.1 commits and audit reports remain intact.

---

## 2. Supabase CLI / Container / Local PostgreSQL Availability

| Tool / Runtime | Status | Evidence |
|---|---|---|
| Docker Engine / Docker Desktop | Unavailable | `docker` command not found |
| Supabase CLI (`supabase`) | Unavailable | Not installed globally or in `node_modules` |
| PostgreSQL client (`psql`) | Unavailable | Not installed on host |
| `supabase/config.toml` | Present | Verified at `supabase/config.toml` |

**Blocker:** Because neither Docker nor a local PostgreSQL runtime is installed on this Windows host (and system-level Docker Desktop installation requires owner approval), real local PostgreSQL execution is **`NOT VERIFIED — Local PostgreSQL unavailable`**. Static SQL validation and mocked unit tests are reported separately below and never substituted for real PostgreSQL execution.

---

## 3. All 26 Typed Tables Reconciliation

- **19 new tables** (`supabase/migrations/202612110001_unified_d1_foundation.sql` and `202612110002_student_documents_and_outbox.sql`):
  - `portal_staff`, `portal_students`, `portal_rate_limits`, `portal_cms`, `site_settings`, `page_configs`, `university_overrides`, `deadline_overrides`, `blog_posts`, `university_deadlines`, `deadline_sync_logs`, `seat_alert_subscribers`, `seat_alert_attempts`, `cents_sessions_cache`, `site_daily_stats`, `site_daily_visitors`, `site_page_daily_stats`, `student_documents`, `notification_outbox`.
  - All 19 match `src/integrations/supabase/types.ts` Row/Insert/Update/Relationships definitions.
- **7 pre-existing tables** (`drizzle/migrations/0000`–`0006`):
  - `user_roles` (`0000`), `application_calls` (`0000`), `regional_scholarships` (`0002`), `reviews` (`0002`), `program_verifications` (`0003`), `program_reports` (`0004`), `consultation_requests` (`0006`).
  - All 7 exist in `drizzle/migrations/` with `ENABLE ROW LEVEL SECURITY` and explicit RLS policies (`public read` where intended, `public.has_role(auth.uid(), 'admin')` for admin mutations).
  - Status: `PASS — Security behavior verified` (schema & code reconciliation); live DB parity `NOT VERIFIED — Local PostgreSQL unavailable`.

---

## 4. Empty-Database Migration, Restart & Reset Results

- **Empty-database migration replay (`202612110001` -> `202612110002`):** `NOT VERIFIED — Local PostgreSQL unavailable`
- **Local Supabase restart & persistence check:** `NOT VERIFIED — Local PostgreSQL unavailable`
- **Local Supabase reset & reapply check:** `NOT VERIFIED — Local PostgreSQL unavailable`
- **Static SQL structural checks (`src/lib/supabase-foundation.test.ts`):** `PASS — Security behavior verified` (all 19 `CREATE TABLE IF NOT EXISTS public.*`, all 19 `ENABLE ROW LEVEL SECURITY`, indexes, constraints, and FKs verified in SQL source).

---

## 5. `SECURITY DEFINER` Function Hardening

Hardened all 6 RPC functions in `202612110001_unified_d1_foundation.sql` and `202612110002_student_documents_and_outbox.sql`:

- Changed `SET search_path = public` -> **`SET search_path = ''`** on all 6 functions (`record_site_visit`, `claim_seat_alert_attempt`, `replace_university_deadlines`, `register_student_document_with_outbox`, `claim_notification_outbox`, `settle_notification_outbox`).
- Fully qualified all table references (`public.*`) and catalog function calls (`pg_catalog.now()`, `pg_catalog.btrim()`, `pg_catalog.jsonb_typeof()`, `pg_catalog.jsonb_array_length()`, `pg_catalog.jsonb_array_elements()`).
- Explicitly revoked execute privileges from `PUBLIC, anon, authenticated` (`REVOKE ALL ON FUNCTION ... FROM PUBLIC, anon, authenticated;`) and granted `EXECUTE` strictly to `service_role`.
- Added `ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC, anon, authenticated;`.
- Added explicit input validation guards (`p_date_bdt`, `p_visitor_hash`, `p_path`, `p_phone`, `p_session_id`, `p_max_attempts >= 1`, `p_status`, `p_document_category`, `p_original_filename`, `p_mime_type`, `p_file_size_bytes > 0`, `p_outbox_id`).
- Status: `PASS — Security behavior verified` (static SQL & hardening); live Postgres execution `NOT VERIFIED — Local PostgreSQL unavailable`.

---

## 6. RLS, Grants & Service-Role Boundary

- **RLS Matrix:** All 19 new tables + 7 existing tables have `ENABLE ROW LEVEL SECURITY`. Private tables (`portal_students`, `portal_staff`, `portal_rate_limits`, `student_documents`, `notification_outbox`, `seat_alert_*`, `site_daily_*`, `deadline_overrides`, `deadline_sync_logs`, `cents_sessions_cache`) have zero `anon`/`authenticated` `SELECT`/`INSERT`/`UPDATE`/`DELETE` policies (deny-all default).
- **Server-only client (`src/lib/supabase-server.ts`):**
  - Blocks browser execution (`typeof window !== "undefined"` -> `SupabaseConfigError`, tested in `supabase-foundation.test.ts`).
  - Fails closed when `SUPABASE_URL` or `SUPABASE_SERVICE_ROLE_KEY` is missing, non-HTTPS, or `sb_publishable_*`.
  - Strips `Authorization: Bearer` on opaque `sb_secret_*` keys and sets `apikey`.
  - Status: `PASS — Security behavior verified` (client boundary); live Postgres role-enforcement tests `NOT VERIFIED — Local PostgreSQL unavailable`.

---

## 7. RPC, `student_documents` & `notification_outbox` Verification

- **Mocked RPC contract & header tests (`src/lib/supabase-foundation.test.ts`):** `MOCKED — Simulated behavior only` (6/6 tests passed).
- **Live PostgreSQL atomicity, rollback, `FOR UPDATE SKIP LOCKED`, and duplicate checksum constraint tests:** `NOT VERIFIED — Local PostgreSQL unavailable`.
- **Schema constraints verified statically:**
  - `student_documents`: no `BYTEA`, no `access_token`/`refresh_token`, no `anyoneWithLink`, unique `drive_file_id`, partial unique active checksum index `uq_student_documents_active_checksum`, `review_status` defaults to `'pending_review'`.
  - `notification_outbox`: `event_type IN ('student_document_uploaded')`, `idempotency_key TEXT NOT NULL UNIQUE`, retry tracking (`attempt_count`, `next_retry_at`, `provider_message_id`, `error_code`).

---

## 8. Existing D1 Features Preserved

- Confirmed zero D1 runtime paths, `d1/migrations/`, or `scripts/prepare-deploy.mjs` bindings were altered or removed.

---

## 9. Sequential Final Verification (After Final Edit)

1. `npx tsc --noEmit` — **PASS** (`TSC_EXIT=True` / `0`)
2. `npm run lint` — **PASS** (`LINT_EXIT=True` / `0`, `0` errors, `7` pre-existing warnings)
3. `npm test` — **PASS** (`TEST_EXIT=0`, `38` test files, `361/361` tests passed; includes 6 tests in `src/lib/supabase-foundation.test.ts`)
4. `npm run build` — **PASS** (`BUILD_EXIT=0`)

---

## 10. Remaining Limitations & Task 12F.2 Prerequisites

1. **Docker / Local PostgreSQL missing on host:** To execute real empty-DB migration replay, RLS role-isolation tests, and live RPC transaction tests locally, install Docker Desktop (owner-approved) + `supabase` CLI (`npm install --save-dev supabase`) and run `supabase start` / `supabase db reset`, OR run against an isolated staging Supabase project.
2. **Task 12F.2 prerequisites:** Provision `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN`, and `GOOGLE_DRIVE_ROOT_FOLDER_ID` in Cloudflare Workers Secrets before enabling Drive uploads and `notification_outbox` staff WhatsApp alerts.
