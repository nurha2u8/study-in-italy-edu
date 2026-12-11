# TASK 12F.1.2 — Docker Desktop & Real Local Supabase PostgreSQL Acceptance

**Date:** 2026-12-11  
**Branch:** `recovery/task-12-local-supabase-acceptance` (branched from `d572e30`)  
**Production Status:** `PRODUCTION NOT MODIFIED`

---

## 1. Git Preflight

- **Repository root:** `C:\Users\Asus\Music\study-in-italy-edu`
- **Starting branch & commit:** `recovery/task-12-supabase-foundation-acceptance` at `d572e30`
- **Target branch:** `recovery/task-12-local-supabase-acceptance`
- **Preserved files:** All prior Task 12A–12F.1.1 commits, reports, `d1/migrations/`, and `drizzle/migrations/` remain intact.

---

## 2. Windows Build, WSL & Docker Desktop Compatibility Assessment

- **OS Edition & Version:** `Microsoft Windows 10 Pro`, `Version 10.0.18363`, `BuildNumber: 18363` (Windows 10 version 1909), `64-bit`.
- **System RAM:** `4,074,992` KB (~3.89 GB).
- **HypervisorPresent:** `True`.
- **WSL Status:** Legacy inbox `wsl.exe` (does not support `--version` or `--status`), zero Linux distributions installed.
- **Docker Desktop Compatibility (`docs.docker.com/desktop/setup/install/windows-install/`):**
  - Official Docker Desktop for Windows requires **Windows 10 64-bit version 22H2 (build 19045)** or higher (with earlier minimum baselines at build 19043/19044, WSL `2.1.5+`, and 8 GB RAM recommended).
  - **Status:** `BLOCKED — Windows prerequisite not met`
  - **Action taken:** Per policy, Docker Desktop installation was **halted** without bypassing installer checks, installing outdated Docker versions, or upgrading Windows automatically.
  - **Minimum required owner upgrade:** Upgrade Windows 10 Pro from build `18363` (1909) to **Windows 10 22H2 (build 19045+)** or Windows 11, update WSL 2 (`wsl --update` after OS upgrade), and ensure adequate RAM (8 GB recommended) before installing Docker Desktop.

---

## 3. Supabase CLI & Local Service Status

- **Supabase CLI installed:** `supabase` (`3.6.0`) added to `devDependencies` via `npm install --save-dev supabase`, verified with `npx supabase --version` -> `3.6.0`.
- **`supabase/config.toml`:** Preserved untouched; project remains **unlinked** from any remote Supabase project.
- **Local Supabase stack (`npx supabase start` / `status`):** `NOT VERIFIED — Environment unavailable` (blocked by missing Docker Engine on Windows build `18363`).

---

## 4. Migration Filename Corrections & 26-Table Reconciliation

1. **Filename Corrections (12-digit -> 14-digit `YYYYMMDDHHmmss`):**
   - `202612110001_unified_d1_foundation.sql` -> `supabase/migrations/20261211000002_unified_d1_foundation.sql`
   - `202612110002_student_documents_and_outbox.sql` -> `supabase/migrations/20261211000003_student_documents_and_outbox.sql`
2. **Added 7 Pre-Existing Tables Baseline (`supabase/migrations/20261211000001_existing_supabase_tables.sql`):**
   - Derived directly from `drizzle/migrations/0000`–`0006` without deleting or modifying `drizzle/migrations/`:
     - `user_roles` (with `public.app_role` enum, `public.has_role`, `public.first_user_admin`, and `auth.users` trigger)
     - `application_calls` (including `verified`, `source_url`, `checked_on` from `0005`)
     - `regional_scholarships`
     - `reviews`
     - `program_verifications`
     - `program_reports`
     - `consultation_requests`
   - Updated `has_role` and `first_user_admin` to `SET search_path = ''` with `public.user_roles` qualification.
3. **Complete 26-Table Migration Sequence:**
   - `20261211000001_existing_supabase_tables.sql` (7 tables)
   - `20261211000002_unified_d1_foundation.sql` (17 tables)
   - `20261211000003_student_documents_and_outbox.sql` (2 tables: `student_documents`, `notification_outbox`)
   - All 26 tables, RLS enablement, and 6 `SECURITY DEFINER` RPCs are validated statically in `src/lib/supabase-foundation.test.ts` (`6/6` tests passed).

---

## 5. Real PostgreSQL Execution Status

- **Empty-database migration replay (`supabase db reset`):** `NOT VERIFIED — Environment unavailable`
- **Six RPC live PostgreSQL execution tests:** `NOT VERIFIED — Environment unavailable` (Vitest RPC test in `supabase-foundation.test.ts` uses mocked `fetch`)
- **Live PostgreSQL RLS & role grant tests (`anon`, `authenticated`, `service_role`):** `NOT VERIFIED — Environment unavailable`
- **Live `student_documents` & `notification_outbox` PostgreSQL constraint tests:** `NOT VERIFIED — Environment unavailable`
- **Supabase CLI `gen types` against live PostgreSQL:** `NOT VERIFIED — Environment unavailable` (manual `src/integrations/supabase/types.ts` reconciled against SQL migrations)
- **Local Supabase restart & reset persistence:** `NOT VERIFIED — Environment unavailable`

---

## 6. Sequential Automated Verification (After Final Edit)

1. `npx tsc --noEmit` — **PASS** (`TSC_EXIT=True` / `0`)
2. `npm run lint` — **PASS** (`LINT_EXIT=True` / `0`, `0` errors, `7` pre-existing warnings)
3. `npm test` — **PASS** (`TEST_EXIT=0`, `38` test files, `361/361` tests passed; includes 6 static SQL / mocked-fetch tests in `src/lib/supabase-foundation.test.ts`)
4. `npm run build` — **PASS** (`BUILD_EXIT=0`)

---

## 7. Remaining Blockers & Task 12F.2 Prerequisites

1. **Primary Blocker:** Windows 10 build `18363` (1909) does not meet Docker Desktop's minimum Windows 10 22H2 (build `19045+`) requirement. Once the OS is upgraded and Docker Desktop + WSL 2 are running, execute `npx supabase start`, `npx supabase db reset`, and `npx supabase gen types typescript --local` to complete live PostgreSQL verification.
2. **Task 12F.2 Prerequisites:** Owner approval, verified PostgreSQL replay (either on an upgraded Windows/Docker host or an isolated staging Supabase project), and Worker secrets (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN`, `GOOGLE_DRIVE_ROOT_FOLDER_ID`).
