# TASK 12F.1.6 — Supabase 26-Table RLS and Permission Reconciliation

**Date:** 2026-12-11  
**Branch:** `recovery/task-12-supabase-rls-complete-acceptance` (branched from `5aaf505`)  
**Staging Target:** `ajzjvsdeqhzbrjmlzexm` (`https://ajzjvsdeqhzbrjmlzexm.supabase.co`)  
**Production Status:** `PRODUCTION NOT MODIFIED` (read-only permissions audit; zero mutations performed)

---

## 1. Git Preflight & Environment Isolation

- **Repository root:** `C:\Users\Asus\Music\study-in-italy-edu`
- **Starting branch & commit:** `recovery/task-12-supabase-staging-acceptance` at `5aaf505`
- **Target branch:** `recovery/task-12-supabase-rls-complete-acceptance`
- **Credentials:** Read strictly from gitignored `.dev.vars`; verified `stgRef` (`ajzjvsdeqhzbrjmlzexm`) !== `prodRef` (`khmmjhnwqgnvaqzngriy`). Zero secret values printed or committed.

---

## 2. Exact Names & 26-Table RLS / Grants Matrix

All **26 tables** from `20261211000001` (7), `20261211000002` (17), and `20261211000003` (2) are exposed to `service_role` in PostgREST (`svcExposedInOpenApi: true`) and have `ENABLE ROW LEVEL SECURITY` active:

| # | Table | Category | RLS Enabled | `anon` Grants / Policies | `authenticated` Grants / Policies | `anon` `SELECT` Result (`limit=0`) |
|---|---|---|---|---|---|---|
| 1 | `portal_staff` | Private | Yes | Revoked (`REVOKE ALL`) / None | Revoked / None | `HTTP 401` (`42501`) |
| 2 | `portal_students` | Private | Yes | Revoked (`REVOKE ALL`) / None | Revoked / None | `HTTP 401` (`42501`) |
| 3 | `portal_rate_limits` | Private | Yes | Revoked (`REVOKE ALL`) / None | Revoked / None | `HTTP 401` (`42501`) |
| 4 | `deadline_overrides` | Private | Yes | Revoked (`REVOKE ALL`) / None | Revoked / None | `HTTP 401` (`42501`) |
| 5 | `deadline_sync_logs` | Private | Yes | Revoked (`REVOKE ALL`) / None | Revoked / None | `HTTP 401` (`42501`) |
| 6 | `seat_alert_subscribers` | Private | Yes | Revoked (`REVOKE ALL`) / None | Revoked / None | `HTTP 401` (`42501`) |
| 7 | `seat_alert_attempts` | Private | Yes | Revoked (`REVOKE ALL`) / None | Revoked / None | `HTTP 401` (`42501`) |
| 8 | `cents_sessions_cache` | Private | Yes | Revoked (`REVOKE ALL`) / None | Revoked / None | `HTTP 401` (`42501`) |
| 9 | `site_daily_stats` | Private | Yes | Revoked (`REVOKE ALL`) / None | Revoked / None | `HTTP 401` (`42501`) |
| 10 | `site_daily_visitors` | Private | Yes | Revoked (`REVOKE ALL`) / None | Revoked / None | `HTTP 401` (`42501`) |
| 11 | `site_page_daily_stats` | Private | Yes | Revoked (`REVOKE ALL`) / None | Revoked / None | `HTTP 401` (`42501`) |
| 12 | `student_documents` | Private | Yes | Revoked (`REVOKE ALL`) / None | Revoked / None | `HTTP 401` (`42501`) |
| 13 | `notification_outbox` | Private | Yes | Revoked (`REVOKE ALL`) / None | Revoked / None | `HTTP 401` (`42501`) |
| 14 | `application_calls` | Public Read | Yes | `SELECT` only / `public read calls` | `SELECT` + admin `has_role` CRUD | `HTTP 200` (0 rows) |
| 15 | `regional_scholarships` | Public Read | Yes | `SELECT` only / `public read sch` | `SELECT` + admin `has_role` CRUD | `HTTP 200` (0 rows) |
| 16 | `reviews` | Public Read + Insert | Yes | `SELECT, INSERT` / `public read reviews`, `anyone can review` | `SELECT, INSERT` + admin `DELETE` | `HTTP 200` (0 rows) |
| 17 | `program_verifications` | Public Read | Yes | `SELECT` only / `public read pv` | `SELECT` + admin `has_role` CRUD | `HTTP 200` (0 rows) |
| 18 | `portal_cms` | Public Read | Yes | `SELECT` only (writes revoked) / `public_read_portal_cms` | `SELECT` only (writes revoked) | `HTTP 200` (0 rows) |
| 19 | `site_settings` | Public Read | Yes | `SELECT` only (writes revoked) / `public_read_site_settings` | `SELECT` only (writes revoked) | `HTTP 200` (0 rows) |
| 20 | `page_configs` | Public Read (`is_published`) | Yes | `SELECT` only (writes revoked) / `is_published = true` | `SELECT` only (writes revoked) | `HTTP 200` (0 rows) |
| 21 | `university_overrides` | Public Read | Yes | `SELECT` only (writes revoked) / `public_read_university_overrides` | `SELECT` only (writes revoked) | `HTTP 200` (0 rows) |
| 22 | `blog_posts` | Public Read (`is_published`) | Yes | `SELECT` only (writes revoked) / `is_published = true` | `SELECT` only (writes revoked) | `HTTP 200` (0 rows) |
| 23 | `university_deadlines` | Public Read | Yes | `SELECT` only (writes revoked) / `public_read_university_deadlines` | `SELECT` only (writes revoked) | `HTTP 200` (0 rows) |
| 24 | `user_roles` | Private-Read (Auth Self-Read) | Yes | No `SELECT` policy (`own roles` is `TO authenticated`) | `SELECT` (`user_id = auth.uid()`) | `HTTP 200` (0 rows — RLS blocks all rows) |
| 25 | `program_reports` | Private-Read (`anon` Insert-Only) | Yes | `INSERT` (`status='open'`, `admin_note IS NULL`), no `SELECT` policy | Admin `SELECT/UPDATE/DELETE` via `has_role` | `HTTP 200` (0 rows — RLS blocks all rows) |
| 26 | `consultation_requests` | Private-Read (`anon` Insert-Only) | Yes | `INSERT` (`status='new'`), no `SELECT` policy | Admin `SELECT/UPDATE/DELETE` via `has_role` | `HTTP 200` (0 rows — RLS blocks all rows) |

*Note: All 26 tables have `service_role` full access (`GRANT ALL ... TO service_role`) and bypass RLS by design when called from trusted Worker server code.*

---

## 3. Explanation of the Three Previously Unclassified Tables

Task 12F.1.5 tested 13 private tables + 10 public-read tables = 23 tables. The remaining 3 tables (`user_roles`, `program_reports`, `consultation_requests`) all come from `20261211000001_existing_supabase_tables.sql` (derived from `drizzle/migrations/0000`, `0004`, `0006`):

1. **`user_roles`:** Private-read (`authenticated` self-read only via `user_id = auth.uid()`). No `anon` policy exists; `anon` queries return 0 rows.
2. **`program_reports`:** Write-only for `anon` (`INSERT` with `CHECK (status = 'open' AND admin_note IS NULL AND resolved_at IS NULL)`); `SELECT` is restricted to `authenticated` admins via `public.has_role(auth.uid(), 'admin')`.
3. **`consultation_requests`:** Write-only for `anon` (`INSERT` with `CHECK (status = 'new')`); `SELECT` is restricted to `authenticated` admins via `public.has_role(auth.uid(), 'admin')`.

**Conclusion:** None of the 3 tables expose private data to `anon` (RLS is active on all 3 with zero `anon` `SELECT` policies). No SQL remediation migration is required.

---

## 4. Service-Role Boundary & Six RPC Privilege Results

- **Client bundle scan (`.output/public/assets/*.js`):** Confirmed zero occurrences of `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STAGING_SECRET_KEY`, or staging project credentials (`ajzjvsdeqhzbrjmlzexm`) in browser assets.
- **Worker ownership enforcement:** Student Portal APIs continue to enforce `eb_portal_session` ownership and staff roles server-side before invoking `service_role` queries.
- **Six RPCs tested as `anon` (`POST /rest/v1/rpc/<fn>`):**
  - `record_site_visit`: `HTTP 401` (`42501`), `exposedInAnonOpenApi: false`, `exposedInSvcOpenApi: true`
  - `claim_seat_alert_attempt`: `HTTP 401` (`42501`), `exposedInAnonOpenApi: false`, `exposedInSvcOpenApi: true`
  - `replace_university_deadlines`: `HTTP 401` (`42501`), `exposedInAnonOpenApi: false`, `exposedInSvcOpenApi: true`
  - `register_student_document_with_outbox`: `HTTP 401` (`42501`), `exposedInAnonOpenApi: false`, `exposedInSvcOpenApi: true`
  - `claim_notification_outbox`: `HTTP 401` (`42501`), `exposedInAnonOpenApi: false`, `exposedInSvcOpenApi: true`
  - `settle_notification_outbox`: `HTTP 401` (`42501`), `exposedInAnonOpenApi: false`, `exposedInSvcOpenApi: true`

---

## 5. Verification & Production Confirmation

- **Read-only audit:** No SQL migrations or application source files were modified in this task. Existing Task 12F.1.5 sequential checks (`tsc`, `lint`, `test` 38/38 files & 361/361 tests, `build`) remain valid.
- **Production status:** `PRODUCTION NOT MODIFIED`.
