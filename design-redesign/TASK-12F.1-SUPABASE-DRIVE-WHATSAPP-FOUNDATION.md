# TASK 12F.1 — Supabase Foundation for Student Documents & WhatsApp Notifications

**Date:** 2026-12-11  
**Branch:** `recovery/task-12-supabase-foundation` (branched from `c6bcb8a`)  
**Scope:** Unified Supabase PostgreSQL foundation (17 D1 tables + `student_documents` + `notification_outbox`), RLS policies, atomic RPCs, server-only Supabase client, and generated TypeScript types. Existing D1 runtime features remain untouched and functional.

---

## 1. Git Preflight

- **Repository root:** `C:\Users\Asus\Music\study-in-italy-edu`
- **Starting branch & commit:** `recovery/task-12-supabase-migration-audit` at `c6bcb8a`
- **Target branch:** `recovery/task-12-supabase-foundation`
- **Preserved files:** All prior Task 12A–12E reports, Task 12B encryption, Task 12C migration tooling, and `d1/migrations/` remain intact.

---

## 2. PostgreSQL Table Inventory (`supabase/migrations/`)

- **Migration 1 (`supabase/migrations/202612110001_unified_d1_foundation.sql`):**
  1. `portal_staff`
  2. `portal_students`
  3. `portal_rate_limits`
  4. `portal_cms`
  5. `site_settings`
  6. `page_configs`
  7. `university_overrides`
  8. `deadline_overrides`
  9. `blog_posts`
  10. `university_deadlines`
  11. `deadline_sync_logs`
  12. `seat_alert_subscribers`
  13. `seat_alert_attempts` (FK -> `seat_alert_subscribers(phone) ON DELETE CASCADE`)
  14. `cents_sessions_cache`
  15. `site_daily_stats`
  16. `site_daily_visitors`
  17. `site_page_daily_stats`
- **Migration 2 (`supabase/migrations/202612110002_student_documents_and_outbox.sql`):**
  18. `student_documents`
  19. `notification_outbox`
- *(Existing 7 Supabase tables in `src/integrations/supabase/types.ts` — `application_calls`, `consultation_requests`, `program_reports`, `program_verifications`, `regional_scholarships`, `reviews`, `user_roles` — are preserved, bringing total typed `Database["public"]["Tables"]` to **26**.)*

---

## 3. `student_documents` Schema

Stores metadata only (never file bytes, base64 payloads, OAuth tokens, or public `anyoneWithLink` URLs):

- `id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text`
- `student_id TEXT NOT NULL REFERENCES public.portal_students(id) ON DELETE CASCADE`
- `document_category TEXT NOT NULL CHECK (document_category IN ('academic', 'identity', 'language', 'visa', 'financial', 'other'))`
- `drive_file_id TEXT NOT NULL UNIQUE` (private Google Drive File ID; never exposed in public endpoints)
- `original_filename TEXT NOT NULL`, `mime_type TEXT NOT NULL`, `file_size_bytes BIGINT NOT NULL CHECK (file_size_bytes > 0)`, `sha256_checksum TEXT`
- `upload_status TEXT NOT NULL DEFAULT 'uploaded' CHECK (upload_status IN ('pending', 'uploaded', 'failed', 'deleted'))`
- `review_status TEXT NOT NULL DEFAULT 'pending_review' CHECK (review_status IN ('pending_review', 'verified', 'rejected'))`
- `uploaded_at TIMESTAMPTZ`, `reviewed_at TIMESTAMPTZ`, `reviewed_by_staff_id TEXT REFERENCES public.portal_staff(id) ON DELETE SET NULL`, `review_note TEXT`, `deleted_at TIMESTAMPTZ`, `created_at TIMESTAMPTZ`, `updated_at TIMESTAMPTZ`
- Partial unique index `uq_student_documents_active_checksum` on `(student_id, document_category, sha256_checksum) WHERE deleted_at IS NULL AND sha256_checksum IS NOT NULL` prevents duplicate active uploads.

---

## 4. `notification_outbox` Schema

Reliable outbox for staff-only WhatsApp alerts (`student_document_uploaded`):

- `id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text`
- `event_type TEXT NOT NULL CHECK (event_type IN ('student_document_uploaded'))`
- `student_id TEXT NOT NULL REFERENCES public.portal_students(id) ON DELETE CASCADE`
- `document_id TEXT REFERENCES public.student_documents(id) ON DELETE CASCADE`
- `idempotency_key TEXT NOT NULL UNIQUE`
- `delivery_status TEXT NOT NULL DEFAULT 'pending' CHECK (delivery_status IN ('pending', 'processing', 'sent', 'failed', 'dead_letter'))`
- `attempt_count INTEGER NOT NULL DEFAULT 0`, `created_at TIMESTAMPTZ`, `next_retry_at TIMESTAMPTZ`, `last_attempt_at TIMESTAMPTZ`, `provider_message_id TEXT`, `delivered_at TIMESTAMPTZ`, `error_code TEXT`

---

## 5. RLS Policy Matrix

- **All 19 new tables** have `ALTER TABLE ... ENABLE ROW LEVEL SECURITY;` enabled.
- **Private tables (deny-all for `anon` and `authenticated`):** `portal_staff`, `portal_students`, `portal_rate_limits`, `deadline_overrides`, `deadline_sync_logs`, `seat_alert_subscribers`, `seat_alert_attempts`, `cents_sessions_cache`, `site_daily_stats`, `site_daily_visitors`, `site_page_daily_stats`, `student_documents`, `notification_outbox`.
- **Public read-only `SELECT` policies (`anon`, `authenticated`):** `portal_cms`, `site_settings`, `university_overrides`, `university_deadlines`, `page_configs` (`is_published = true`), `blog_posts` (`is_published = true`).
- **Worker ownership model:** Because the Student Portal uses custom `eb_portal_session` cookies (not Supabase Auth `auth.uid()`), Worker routes use `SUPABASE_SERVICE_ROLE_KEY` server-side and derive `student_id` exclusively from the verified session.

---

## 6. Server-Only Supabase Client Design (`src/lib/supabase-server.ts`)

- Exports `createSupabaseServerClient(env)` and `resolveSupabaseServerConfig(env)`.
- Reads `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` via Worker `env` or `getServerEnv()`.
- Fails closed (`SupabaseConfigError`) if either variable is missing, non-HTTPS, or a `sb_publishable_*` key, or if called in a browser (`typeof window !== "undefined"`).
- Handles opaque `sb_secret_*` keys by stripping `Authorization: Bearer` and setting `apikey`.
- Strictly separate from `PORTAL_AUTH_SECRET`, `PORTAL_CREDENTIALS_ENCRYPTION_KEY`, and future Google OAuth secrets.

---

## 7. RPC Inventory (`SECURITY DEFINER`, `SET search_path = public`, `service_role`-only)

1. `record_site_visit(p_date_bdt, p_visitor_hash, p_path)` — atomic visitor + daily stats + page stats upsert.
2. `claim_seat_alert_attempt(p_phone, p_session_id, p_now, p_max_attempts, p_retry_delay_ms)` — atomic delivery claim.
3. `replace_university_deadlines(p_rows, p_universities_count, p_calls_count, p_status, p_error_message)` — atomic deadline snapshot + sync log insert.
4. `register_student_document_with_outbox(...)` — validates active student, deduplicates on `drive_file_id` or active checksum, and atomically inserts `student_documents` + `notification_outbox`.
5. `claim_notification_outbox(p_limit)` — claims due rows with `FOR UPDATE SKIP LOCKED` and increments `attempt_count`.
6. `settle_notification_outbox(p_outbox_id, p_status, p_provider_message_id, p_error_code, p_next_retry_at)` — transitions `processing` rows to `sent`, `failed`, or `dead_letter`.

---

## 8. Credential Encryption Compatibility

- `portal_students.data` (`JSONB`) preserves Task 12B `AES-256-GCM` envelopes (`{ v: 1, alg: "AES-256-GCM", iv, ct }`) and AAD `eb-portal-cred-v1:${studentId}:${credId}` verbatim.

---

## 9. Google Drive Personal OAuth Design & Scopes

- **Account & ownership:** Dedicated project-only Personal Google Account (`My Drive`, 15 GB shared quota across Drive/Gmail/Photos — requires quota monitoring and `507`/storage-exhaustion handling).
- **Auth & scope:** Server-side Google OAuth 2.0 (`access_type=offline`, CSRF `state`) with minimum scope `https://www.googleapis.com/auth/drive.file` (access only to app-created root folder and student subfolders).
- **Future Worker Secrets (not created in this task):** `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN`, `GOOGLE_DRIVE_ROOT_FOLDER_ID`.
- **OAuth lifecycle notes:** Handle testing-mode 7-day refresh token expiry vs production OAuth app verification, token refresh/revocation recovery, and zero token persistence in `student_documents`.

---

## 10. WACRM Notification Contract & Failure Handling

- **Existing WACRM infrastructure:** `seat-alerts-api.ts` and `readiness-api.ts` already call `wacrmFetch` (`env.WACRM` service binding or `WACRM_API_URL` + `WACRM_API_KEY` via `/api/v1/contacts` and `/api/v1/messages`).
- **Contract for `student_document_uploaded`:** Staff-only alert containing non-sensitive student ID/reference, generic document-uploaded event, and Admin Portal review link — **never** passport/bank details, filenames, document bytes, or Drive links.
- **Failure handling:**
  - Drive upload succeeds + metadata RPC fails -> compensate by deleting orphaned Drive file or retrying idempotently.
  - Metadata RPC succeeds + WACRM fails -> `notification_outbox` remains `failed` with `next_retry_at` and `error_code` for scheduled retry without invalidating the student's upload.
  - Duplicate retries -> deduplicated by `drive_file_id`, `uq_student_documents_active_checksum`, and `notification_outbox.idempotency_key`.

---

## 11. Local PostgreSQL Integration Status

- **Local `supabase` CLI / `psql`:** Not installed on this Windows host; real local PostgreSQL execution is **`NOT VERIFIED`**.
- **Static SQL & Mocked Verification:** Verified via `src/lib/supabase-foundation.test.ts` (all 19 tables, RLS on every table, all 6 RPC `SECURITY DEFINER` + `service_role` grants, fail-closed `createSupabaseServerClient`, and mocked typed RPC call).
- **Existing D1 Features Preserved:** Zero D1 runtime paths, bindings, or `d1/migrations/` were removed or switched.

---

## 12. Automated Verification Results (Sequential, After Final Edit)

1. `npx tsc --noEmit` — **PASS** (`TSC_EXIT=True` / `0`)
2. `npm run lint` — **PASS** (`LINT_EXIT=True` / `0`, `0` errors, `7` pre-existing warnings)
3. `npm test` — **PASS** (`TEST_EXIT=0`, `38` test files, `360/360` tests passed including 5 new tests in `src/lib/supabase-foundation.test.ts`)
4. `npm run build` — **PASS** (`BUILD_EXIT=0`)

---

## 13. Remaining Task 12F.2 Work

1. Implement server-side Google OAuth 2.0 + `drive.file` upload/stream client using `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN`, and `GOOGLE_DRIVE_ROOT_FOLDER_ID`.
2. Implement authenticated student upload endpoint and staff-only Admin Portal document preview/download & review endpoints.
3. Implement `notification_outbox` worker dispatcher calling `wacrmFetch` for staff alerts.
