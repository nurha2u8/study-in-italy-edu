# T050 — Free-tier local WACRM, Study integration and Drive acceptance

Date:2026-12-12, Asia/Dhaka. **LOCAL ACCEPTANCE PASS with explicit platform limitations. REMOTE STAGING ACCEPTANCE BLOCKED.** Owner decision: remain on Supabase Free; no Pro upgrade, paid Branching, paid staging service or additional recurring cost. Keep Study `ajzjvsdeqhzbrjmlzexm` and WACRM production `gwazbigafcwvulorfgnm` separate. WACRM063/064 stay exclusively in WACRM lineage; neither existing remote database was used for this task.

WACRM T050 commit: **`9dd155803c4f6ba7fc21b5c76824e0dc1a7d6bee`**. Study started at `5cd22084c01d305c3e70d2f28043da21b7790e71`; WACRM started at `b85794e6d031ad1b13d03a51613afa86cd21ca11`. The Study commit introducing this report is recoverable with `git log -1 --format=%H -- design-redesign/T050-LOCAL-ACCEPTANCE.md` and is reported in the final owner handoff. No push or history rewrite.

## Deliverables and reproducibility

- [Local setup instructions](../../wacrm/docs/T050-LOCAL-STAGING.md): native PostgreSQL17.12 fallback using existing tooling, isolated UTF-8 loopback clusters, synthetic fixtures, no application credentials, no new dependency installation. Docker/psql/pg_ctl were not on PATH; usable Docker was not established.
- [WACRM migration/API report](../../wacrm/docs/T050-LOCAL-ACCEPTANCE.md) and [native catalog evidence](../../wacrm/docs/t050-local-verification.json): exact063/064 application and source hashes, constraints/indexes/RLS/owners/ACLs, concurrency/fencing/replay/ambiguity/retention/account lifecycle and actual route compatibility.
- [Study verification summary](../specs/001-wacrm-outbox-remediation/t050-local-verification.json): final counts, build/lint/scan/preservation results and remaining blockers.
- [New mocked Drive tests](../src/lib/google-drive-workflow.test.ts), plus the existing student-document tests: private server OAuth, multipart and resumable upload, metadata-only registration and decoded response/log privacy checks.

Reproduce from WACRM with an existing trusted absolute `LOCAL_POSTGRES_RUNTIME` pointing to the pinned embedded-postgres entry, then `node scripts/run-tests.mjs run --config vitest.local-staging.config.ts`. The sibling repositories must be checked out side by side. No database URL or remote reference is accepted by the fixture. Evidence filenames must be absent before creation. The26test native suite runs separately from ordinary full suites and closes/removes only its own clusters. A test observation file alone is not acceptance: it is marked `OBSERVATIONS_ONLY`, requires final exit0 and is written after cluster teardown.

## Migration063/064 local acceptance

Exact source hashes remain unchanged:

| Migration | SHA256 |
|---|---|
|063_staff_notification_reservations.sql|1015c185c7615e7f04215e5fbb20e1644fc551c655c4563752190dcb77a03501|
|064_staff_notification_account_guard.sql|5f6610bc320a0f62a17bd45bac2b2f8011ed53100996563882f7380592bb603c|

The fallback replays exact001–029,047's invitation function and explicitly enumerated empty later account-owned dependency fixtures, followed by whole063/064. Auth/storage/publication support is synthetic; it deliberately challenges063 with broad local default table/sequence grants. RLS is enabled for all three private ledger tables. No PUBLIC/anon/authenticated/service_role direct table/column/sequence privilege survives, including truncate. Reserve/settle/cleanup are postgres-owned SECURITY DEFINER functions with empty search_path and service_role-only execute; history-guard execution is revoked and the invitation retains its existing authenticated boundary/search path.

Actual two-session tests verify one winner for duplicate reservations and due retries, immutable recipient/digest/template binding, wrong/old-token rejection, accepted replay, rejected/unknown holds, abandoned processing and late-settlement denial. Append-only history rejects ordinary mutation; concurrent cleanup removes expired accepted provider references/recipient history, preserves fresh state and leaves permanent opaque expired replay tombstones. Account deletion/invitation switching cannot erase the ledger.

Clean independent cluster application and recorded hashes reproduce.063 intentionally fails42P07 if blindly reapplied, rolling back its transaction;064 replacement remains definition-stable. Future migration runners apply pending versions once, never edit approved SQL or repair remote history to manufacture equivalence.

**NOT VERIFIED:** full030–062 history/platform replay. This native installation lacks pgvector, required by030; quick_replies/AI knowledge/usage dependencies are declared empty scaffolding for the invitation guard. They do not prove those features' complete later schema, default grants or Supabase managed Auth/Storage/PostgREST behavior. A local test ledger is not hosted Supabase migration history.

## Study ↔ WACRM local integration report

The actual Study notification adapter calls the actual WACRM route, authentication scope check, server-private configuration/template resolver and provider client. API-key record lookup and database HTTP transport are test seams; actual reserve/settle and Study dispatch RPCs execute using separate native `service_role` sessions. Mocked HTTPS envelopes are dispatched in process; no TLS, Render or PostgREST server is claimed.

Study sends exactly `category`, stable recipient UUID and opaque idempotency key plus registry digest. WACRM privately resolves synthetic E.164 destinations and the fixed approved generic template. Dedicated `notifications:staff-document` scope is enforced before any reservation; `messages:send` alone fails. Wrong recipient/digest, unapproved/changed template, variables and media fail closed. Duplicate accepted requests replay durable acceptance without another provider request; explicit provider rejection and500/thrown-fetch uncertainty persist the correct terminal state without automatic duplicate sending. Provider acceptance is not handset delivery and exactly-once provider delivery is not claimed.

Two separate native databases are used: WACRM's local `postgres` and Study's `study_local`. No application cross-database query or CRM transfer is introduced. Actual Study SQL plus both adapters proves Aaccepted/Bretry-only, stable key across retries, no parent sent status before all required acceptance, and immediate cancel/unlink plus no subsequent claim/provider call after soft deletion or the portal's hard-DELETE SQL. Existing full SQL suites also verify five-attempt cycles/crash budgets, quarantine, attributed manual requeue, deletion retention and role boundaries.

## Google Drive document workflow report

Three new tests exercise mocked token refresh/multipart upload, chunked resumable upload and the actual authenticated student upload handler. Eight existing student-document tests additionally cover validation, revoked/missing OAuth, ownership, compensation, streaming authorization and single-use OAuth state without returning tokens. Focused result:2files/11tests PASS.

File bytes go to mocked Google Drive endpoints through the server helper. Supabase registration is restricted to its exact eight metadata arguments; no bytes/access token/client secret/refresh token enters that payload. The client response and captured logs are inspected recursively as decoded string values so newline/JSON escaping cannot hide a disclosure. Notification/outbox checks separately reject filenames, student/document/Drive identifiers, raw phones, attachments and credentials in notification payload/history. Drive IDs remain permitted only as restricted document metadata; refresh tokens remain server-only configuration intended for Cloudflare Worker secrets, never Supabase rows.

Real Google Drive account ownership, actual deployed OAuth/Worker secret placement and live uploads are **NOT VERIFIED**. No refresh token was changed, no OAuth consent occurred and no real file was uploaded. Existing runtime behavior was not modified.

## Final checks and preservation

| Check | Exit/result |
|---|---|
|WACRM dedicated native SQL/API suite|0;1file,26/26tests, no skips|
|WACRM ordinary full suite|0;168files,1842/1842tests, no skips|
|Study final full suite, PGlite runtime enabled|0;51files,496/496tests, no skips|
|Study Drive/document focused suite|0;2files,11/11tests|
|Study native SQL/concurrency harness|0; actual two-session synthetic verification|
|Both TypeScript checks|0|
|WACRM whole authored-source ESLint|0;40existingwarnings; generated .open-next/.wrangler excluded|
|Study ESLint|0;7existingwarnings|
|Final modified test/tooling file lint|0|
|Both offline production builds|0;synthetic configuration; Study local prepare-deploy artifact0; no deployment|
|Client secret scans|WACRM65JS/Study81JS;0credential/server-setting/synthetic-secret matches|
|Preservation|6764protected baseline files checked;0unexpected differences;6770total baseline includes6authorized append-only Study files|

All51 original task declarations remain identical; one separately scoped local task T052 was appended. Existing unchecked T050 still requires remote acceptance and remains unchecked with T045–T047/T049–T051. Six Spec Kit files have append-only updates; pre-existing adoption/seven checklist changes,14untracked reports,skills,temp data and WACRM ZIP remain untouched and unstaged.

CodeRabbit reviews used free CLI allowance. Study's final test review completed with0findings. Confirmed WACRM findings were corrected and final native/type/lint checks passed; the last two minor findings were locally corrected without claiming a later external zero-finding review. Unverified reviewer questions were reconciled against source/config and passing actual SQL. No CodeRabbit-provided commands were executed.

Preliminary fixture encoding/dependency/deletion-assumption errors and cold-rebuild timeout failures are preserved in machine evidence; final sequential26test execution passes. The initial offline build wrapper failed before compilation due to a Windows preload path, then the corrected file-URL invocation passed. Failed observations are not passing certificates.

Prior incident details remain: an earlier real Meta request reached the provider and returned401; no successful provider acceptance was observed; inherited synthetic environment leakage caused it; corrective isolation and the offline rerun passed. T050 made zero real provider/WhatsApp/Drive/remote database requests. CodeRabbit source-review traffic is separate from notification/network testing.

## Status and remaining blockers

PASS: current scoped local migration/contract/privacy acceptance and reproducible evidence. BLOCKED: remote WACRM staging identity, hosted schema/history/permissions/application, Render runtime/configuration/scheduler/admin parity and Study activation. NOT VERIFIED: full managed Supabase stack/030–062 replay, deployed TLS/PostgREST behavior, live delivery, actual private Drive ownership and deployed secret state. Free local tests neither create remote staging nor authorize production migration.

No remote resource, SQL, migration, production setting, deployment, cron, secret, OAuth, real message or real Drive upload was changed. No billable resource was created. Both repository commits contain only explicitly reviewed task files. Stop after T050.
