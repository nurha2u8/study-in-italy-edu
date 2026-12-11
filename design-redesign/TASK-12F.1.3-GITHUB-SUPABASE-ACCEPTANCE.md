# TASK 12F.1.3 — GitHub Actions Supabase PostgreSQL Migration & Security Acceptance

**Date:** 2026-12-11  
**Branch:** `recovery/task-12-supabase-ci-acceptance` (branched from `11281b6`)  
**Production Status:** `PRODUCTION NOT MODIFIED`

---

## 1. Git Preflight & GitHub Remote Status

- **Repository root:** `C:\Users\Asus\Music\study-in-italy-edu`
- **Starting branch & commit:** `recovery/task-12-local-supabase-acceptance` at `11281b6`
- **Target branch:** `recovery/task-12-supabase-ci-acceptance`
- **GitHub remote (`git remote -v`):** None configured in this local clone (empty output).
- **Workflow execution status:** `NOT VERIFIED — Workflow not executed` (pending owner pushing the branch to GitHub and triggering/opening a PR or `workflow_dispatch`).
- **Workflow Run URL / ID:** Not available yet (no remote push authorized or performed).

---

## 2. Windows Limitations & Runner Specification

- **Local host:** Windows 10 Pro build `18363` (unsupported for Docker Desktop; no Docker/WSL changes made).
- **CI runner:** `ubuntu-latest` (GitHub-hosted ephemeral Ubuntu runner), Node.js `22`, pinned `supabase` CLI `3.6.0` (verified via `npx supabase --version` === `3.6.0`), `timeout-minutes: 20`.
- **Workflow permissions:** `permissions: { contents: read }`.
- **Triggers:** `pull_request` (filtered to `supabase/**`, `package*.json`, `src/integrations/supabase/**`, `src/lib/supabase-server.ts`, and `.github/workflows/supabase-postgres-acceptance.yml`) + `workflow_dispatch`.

---

## 3. Local-Only Database Isolation in CI Workflow

`.github/workflows/supabase-postgres-acceptance.yml` enforces strict isolation:
- Rejects `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_URL`, `SUPABASE_PROJECT_REF`, and `supabase/.temp/project-ref` (fails immediately if any exist).
- Never runs `supabase link`, `--linked`, `--remote`, or `--db-url`.
- Starts minimal local stack (`npx supabase start -x realtime,storage-api,imgproxy,mailpit,postgres-meta,studio,edge-runtime,logflare,vector,supavisor`), keeping PostgreSQL, `gotrue`, `postgrest`, and `kong`.
- Runs `npx supabase db reset --local`, `npx supabase test db`, PostgREST REST/RPC role checks (without printing ephemeral local keys to logs), a second `npx supabase db reset --local` + `npx supabase test db` reproducibility pass, and `if: always()` cleanup (`npx supabase stop --no-backup || true`).

---

## 4. pgTAP Test Suites (`supabase/tests/`)

1. **`supabase/tests/001_schema_and_26_tables.test.sql`** (33 assertions):
   - Verifies all **26** `public` tables exist (`has_table`), foreign keys (`fk_ok` on `student_documents.student_id`, `notification_outbox.document_id`, `seat_alert_attempts.phone`), unique/due indexes, and zero `bytea` or OAuth token columns on `student_documents`.
2. **`supabase/tests/002_rls_and_grants.test.sql`** (10 assertions):
   - Verifies `relrowsecurity = true` on all 26 tables, denies `anon` and `authenticated` reads on private tables (`portal_students`, `portal_staff`, `student_documents`, `notification_outbox`, `seat_alert_subscribers`), and allows `anon` read on `university_deadlines`.
3. **`supabase/tests/003_rpc_security_and_execution.test.sql`** (19 assertions):
   - Verifies all 6 RPCs are `SECURITY DEFINER` with `search_path=` (empty), revokes `anon`/`authenticated` `EXECUTE` while granting `service_role`, and exercises valid inputs, invalid-category/unknown-student rejection, atomic `register_student_document_with_outbox` + deduplication, `claim_notification_outbox` + `settle_notification_outbox`, `record_site_visit`, `claim_seat_alert_attempt`, and `replace_university_deadlines` inside a rolled-back transaction.

---

## 5. Verification Statuses

| Check | Status |
|---|---|
| 26-table migration replay (`npx supabase db reset --local`) | `NOT VERIFIED — Workflow not executed` (pending owner GitHub push) |
| pgTAP schema, RLS & 6 RPC execution (`npx supabase test db`) | `NOT VERIFIED — Workflow not executed` (pending owner GitHub push) |
| Local PostgREST API role & RPC boundary check | `NOT VERIFIED — Workflow not executed` (pending owner GitHub push) |
| Vitest static SQL & server-client unit tests (`src/lib/supabase-foundation.test.ts`) | `MOCKED — Simulated behavior only` (6/6 passed) |
| `npx tsc --noEmit` | PASS (`TSC_EXIT=True` / `0`) |
| `npm run lint` | PASS (`LINT_EXIT=True` / `0`, 0 errors, 7 pre-existing warnings) |
| `npm test` | PASS (`TEST_EXIT=0`, 38 test files, 361/361 tests passed) |
| `npm run build` | PASS (`BUILD_EXIT=0`) |

---

## 6. Remaining Task 12F.2 Requirements

1. Owner pushes `recovery/task-12-supabase-ci-acceptance` to GitHub and triggers `Supabase PostgreSQL Acceptance` (`workflow_dispatch` or PR) to obtain `PASS — Real PostgreSQL verified on GitHub runner`.
2. Proceed to Task 12F.2 (Google Drive Personal OAuth 2.0 `drive.file` upload/access + `notification_outbox` WACRM staff dispatcher) once CI acceptance passes.
