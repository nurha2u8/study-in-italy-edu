# T055 — manual private-source local Supabase workflow specification

Date: 2026-12-12, Asia/Dhaka. **SPECIFICATION ONLY — no executable workflow or helper was created.** Read with the [security assessment](T055-GITHUB-ACTIONS-SECURITY-ASSESSMENT.md). T056 may implement only after its own authorization and gate verification.

## Identity, entry point and approval

| Item | Required value/behavior |
|---|---|
| Host repository | nurha2u8/study-in-italy-edu; verify public at dispatch |
| Future workflow path | .github/workflows/wacrm-local-supabase-replay.yml, separate from existing acceptance |
| Sole trigger | workflow_dispatch; no push, pull_request, pull_request_target, schedule, workflow_run, workflow_call, repository_dispatch or automatic trigger |
| Dispatch inputs | None controlling code, ref, command, URL, environment, runner, recipient or secret; immutable reviewed constants |
| Exact execution ref | refs/heads/recovery/local-sync-2026-12-12 only |
| Dispatcher/reviewer | nurha2u8; owner approval after exact workflow and source review |
| Job environment | wacrm-source-readonly; reviewer owner; exact branch rule, zero tag rules; admin bypass disabled |
| Self-review | false for sole-owner dispatch+approval; owner confirmation only, not independent two-person review |
| Token permissions | contents:read for GITHUB_TOKEN; all unspecified permissions none; no write, OIDC or deployment API commands |
| Runner | Standard public GitHub-hosted x64 ubuntu-24.04; no larger/custom runner |
| Scope limits | One sequential job, 60-minute timeout, no matrix, automatic retry or cache; concurrency group unique to this workflow, do not cancel another active database replay |
| Publication | Separately authorized, reviewed exact default-branch publication first, then approved recovery-branch workflow copy and exact-ref dispatch; never change default branch as a shortcut |

GitHub's dispatch trigger requires the workflow to exist on the default branch. Study's default is recovery/task-12-supabase-ci-acceptance and its existing workflow fires on every push there. T056 must explicitly review the publication commit and avoid that automatic run without editing/disabling the old workflow. A new workflow-only commit bearing GitHub's documented skip-actions marker can suppress push/pull_request runs while leaving manual dispatch available; do not amend/rewrite old commits or bypass required checks. If existing branch protections/checks prevent a safe publication, stop for separate owner action. No publication/merge/push is authorized by T055. See [dispatch behavior](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#workflow_dispatch) and [skip instructions and limitations](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/skip-workflow-runs).

## Reviewed source and Action pin candidates

| Component | Exact source |
|---|---|
| Study acceptance code | 35fb2de427bf2a6ce78b411871d6dd848cb03fd6 from recovery/local-sync-2026-12-12 |
| WACRM private acceptance code | d8ad4cc8851e91cfa79c756edf34aa5ed3af6b63 from recovery/local-sync-2026-12-12; never main |
| actions/checkout | 3d3c42e5aac5ba805825da76410c181273ba90b1, official release v7.0.1 |
| actions/setup-node | 8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce, official release v7.2.0 |
| WACRM Supabase CLI | 2.113.0; checksum-verified official binary |
| Study Supabase CLI | 3.6.0; unchanged lockfile/resolved version |
| Node/npm | Compatible pinned Node 22 release and npm 10.9.9 selected/checksummed in T056; no arbitrary dependency upgrade |

Action tags were resolved through the official repositories to exact commits; action.yml and README were inspected, digests recorded in the evidence JSON. These are pin candidates, not a complete supply-chain audit or executed compatibility certificate. Both actions use Node 24 internally and require a sufficiently current hosted runner; the application uses Node 22. Verify runner version at execution. setup-node must set package-manager-cache:false with no cache input; WACRM packageManager would otherwise enable caching. checkout must set persist-credentials:false AND clean:false (its default clean invokes prohibited destructive Git cleanup). Also depth 1, fetch-tags:false, lfs:false, submodules:false and show-progress:false. Every future uses entry must be a reviewed full 40-character hexadecimal SHA, including any additional action; there is no artifact/cache action.

A real-stack adapter and sanitizer are not present at these source revisions. Any T056 implementation requires a new reviewed immutable source manifest, updated exact SHAs and new owner approval. Never silently test mutable HEAD or substitute WACRM main. Source/config/migration hashes must be revalidated against the current manifest before replay.

## Private source acquisition

1. Validate canonical repository, workflow_dispatch, exact branch, owner actor, expected source hashes, public Study/private WACRM and reviewed environment policy. No untrusted ref, PR, fork or arbitrary dispatch text reaches code execution. Approval should verify the workflow commit SHA as well as both source SHAs.
2. The owner-only environment releases only WACRM_SOURCE_READ_TOKEN to the pinned WACRM checkout action. Its new fine-grained PAT has selected WACRM private repo only, Contents:Read-only, implicit metadata, no account/other repository permissions, short expiry. Local GCM credentials are not the workflow secret. Configure only in a later authorized task, never print it.
3. Checkout sibling directories study-in-italy-edu and wacrm to preserve the existing local integration alias. Source is private on disposable runner storage even though the host workflow is public. Authenticated checkout output must not include private file lists or contents; suppress unnecessary progress and diagnostics. No source artifacts, caches or PR diff posts.
4. Before any dependency/project script: compare checkout HEADs/hashes, reject unexpected submodules/symlinks/outside-root paths, verify credentials were not persisted, remove unneeded .git metadata inside verified owned directories, and ensure the checkout token is not exported to subsequent subprocesses. Log only constant success/failure IDs. Review the pinned checkout action's credential cleanup, including failure paths.
5. Install only unchanged reviewed lockfiles from preloaded/download-verified packages in a controlled setup phase. Review lifecycle hooks, capture raw output privately, and do not execute source while network+checkout credentials coexist. No app .env, hosted Supabase linkage, CI production secrets, Google refresh token or WhatsApp credential is supplied. Fixed synthetic fixture values are established only inside sanitized tests.

## Network, logs and disposable runtime

Setup permits only reviewed GitHub/package/container distribution traffic necessary to acquire pinned code/dependencies/images. Before project install hooks, builds, migrations or tests execute, switch to verified default-deny host/container egress; use preloaded dependencies or an offline install strategy. No test suite is allowed an external-network opt-in. Production WACRM/Meta/WhatsApp/Drive/remote Supabase and all arbitrary notification endpoints remain blocked. Allow only exact owned local DB/API origins/ports and synthetic mock-provider transport. Verify policy in both host Node subprocesses and Supabase containers, including direct http/https/TLS/socket/IPv6 paths, before starting notification scenarios. Container image pulls/build downloads cannot justify opening provider egress during acceptance.

Retain the existing test preload/environment sanitization. The current generic guard also blocks localhost HTTP; a narrowly reviewed test-only seam must admit the exact owned Supabase endpoints without enabling external fetch. Do not change production code behavior or use production env toggles. Regressions must demonstrate an accidental provider request fails before transmission. Mocks must assert every expected Meta/Drive invocation; an unexpected request is a failed test.

Capture all npm/TypeScript/ESLint/build/SQL/test/Docker raw subprocess output under RUNNER_TEMP with restrictive permissions. Do not tee it to GitHub logs, upload on failure or emit raw GitHub problem-matcher annotations. Disable debug flags, xtrace and automatic annotations. Preserve real exit codes; failure/timeout/cancellation yields failure, never an inferred pass. Sanitizer accepts a fixed schema of check IDs, counts, safe versions/hashes and PASS/FAIL/BLOCKED/NOT VERIFIED only; reject free-form errors/source/user data. Publish a short bounded job summary, no more than 32 KiB, then delete owned raw files. If safe sanitization cannot be proven, expose only a constant failure ID. No retained artifacts, reports, cache, Packages or image snapshots. Job logs inherit the observed 90 day repository policy; shorter retention would need separate authorized setting review, not invented YAML.

Create unique unlinked Supabase scratch workdirs, local project IDs, ports, Docker networks and volumes under RUNNER_TEMP. Keep source TOML bytes unchanged; any scratch port/project override must be explicit, local-only and reviewed. No Supabase login/link, --linked, db push, remote DB URL, source .temp/.env/seeds/dumps or production data. Verify ownership/loopback connection endpoints before any SQL. WACRM and Study have separate databases and lineages, never a shared schema substitute. Generated local keys are only ephemeral and never printed through supabase status output.

## Complete chronological replay through 064

1. Verify the 62 WACRM migration source files, ordered 001..064 with source 050/056 absent, exactly against the sanitized SHA256 manifest. No migration is edited, synthesized or skipped to obtain a pass. Migration 063 hash 1015c185c7615e7f04215e5fbb20e1644fc551c655c4563752190dcb77a03501; 064 hash 8c07a8cd03f2257460b9e86055268ee963e87a644ae676c466f6031fbf8a268d.
2. Start a fresh owned local Supabase stack using CLI 2.113.0 and PostgreSQL 17. Verify Docker/image/CLI/platform compatibility. Understand cold-start migration behavior before invoking it: it may apply migrations itself. Inspect history, do not blindly reapply 063 or perform a destructive repeat on the same state.
3. Compare the actual migration ledger to all 62 source versions/names/checksums where supported; record per-source applied evidence and require each version exactly once. Migration-up after completion must be a no-op. Ledger existence alone does not prove matching source bytes; retain runner/source-hash provenance.
4. Verify real uuid-ossp and pgvector extension versions/namespaces, vector(1536), HNSW/cosine operators/indexes and migration 032 retrieval permissions. Do not fake vector or bootstrap reduced auth/storage fixtures. Record catalog constraints/index validity/FKs/functions/triggers/RLS/owners/search_paths/PUBLIC+anon+authenticated+service_role/table/column/sequence/default/inherited effective permissions.
5. Stop/restart only the owned project, checking a synthetic persistence marker, unchanged schema fingerprint/history. Reproducibility uses a second entirely new scratch volume/project with another once-per-version replay, not manual reapplication of 063. Insufficient disk/time is BLOCKED/failed, not a paid alternative.
6. Start a separate owned Study lineage using its CLI 3.6.0 and exact 7 source migrations. Credentials are distinct; no WACRM tables/data are copied into Study. No remote Study staging substitution.

## Acceptance adapter and scenarios

T050's scripts/local-notification-staging.mjs creates a reduced native fixture. vitest.local-staging.config.ts imports tests that invoke that bootstrap. Re-running it unmodified is not full-Supabase acceptance. T056 must implement/review a test-only owned-loopback adapter which uses the already replayed databases/APIs and never rebootstrap/replaces platform schemas. Keep the useful old fixture tests separately labeled. Existing tests/local-staging/acceptance.test.ts, reservation/lifecycle scripts and Study test suites are scenario sources, not proof that this new adapter exists.

| Group | Required observed results |
|---|---|
| Full history/platform |62 versions once, source provenance, no-op, second fresh replay, restart persistence, real extensions/schema/triggers/indexes |
| Security/RPC | Actual owners/search paths/RLS/effective grants and denied anon/authenticated/direct private table access; intended service-role reservation RPC success |
| Concurrency/idempotency | Two genuine concurrent DB sessions; same event+recipient reservation unique; immutable template/recipient-set digest; accepted replay emits no extra mocked provider call; stale lease token cannot settle |
| Provider outcomes | Accepted/rejected/429/timeout/malformed/ambiguous/crash-after-submit durably distinguished; unknown submission held, no automatic duplicate; acceptance never handset-delivery proof |
| Study reliability | Stable random UUID mapping/private synthetic E.164 resolution; opaque event key only, fixed approved template/narrow notifications:staff-document scope; recipient digest; A accepted/B failed retries B only; parent accepted only when all required accepted; bounded attempts/manual cycles |
| Lifecycle/privacy | Deletion immediately unlinks/cancels; no dispatch/requeue after deletion; approved 90 day pseudonymous retention and idempotent/concurrent due cleanup; WACRM tombstones/account deletion guards; no phone/student/Drive identifiers in retained delivery history |
| Drive/documents | Mocked multipart/resumable/refresh only; file bytes go to mocked private Drive; Supabase stores metadata/workflow only; refresh tokens server-only (Cloudflare secrets in real runtime, synthetic fixture in tests); no student documents/links/attachments through WhatsApp |
| Regressions | Both full suites, TypeScript, authored-source lint and production builds offline; exact exit codes/counts/skips; browser/secret scan and network denial regression; unresolved baseline findings remain reported |

Parent outbox/per-recipient persistence assertions must inspect the actual original row after retries; mocks alone cannot certify it. Inventory/counter-only tests cannot replace real migration/security/RPC behavior. Sanitized failure IDs must preserve failure outcomes without publishing private source details.

## Outputs, cleanup and exit gate

Only the fixed safe summary reaches public GitHub logs/job summary. Output statuses must separate ephemeral GitHub-hosted LOCAL acceptance from REMOTE STAGING and production. No artifact upload by default; adding one later reopens privacy/storage/budget review. A free public runner does not authorize private-source disclosure or use of private WACRM runners.

Always cleanup verified owned Supabase projects/containers/networks/volumes and private raw logs within their checked absolute roots. Never global Docker prune, remote DB operation, secret deletion/rotation, git clean/reset or history rewrite. Cleanup errors fail the run and identify only constant safe check IDs. Timeout/cancellation requires explicit non-pass status and disposable-VM teardown evidence; no unobserved success claim.

T056 cannot dispatch until environment enforcement/token/immutable source/pins, first publication, runtime adapter, public-output sanitization, offline network containment and public standard-runner eligibility are independently verified. T055 implements none of them. No remote resource, production database, deployment, real WhatsApp/Drive operation or paid infrastructure is authorized.
