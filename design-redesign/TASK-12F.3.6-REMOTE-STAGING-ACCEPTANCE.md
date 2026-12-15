# Task 12F.3.6 — WACRM remote staging acceptance and deployment readiness

Date: 2026-12-12, Asia/Dhaka. Overall: **BLOCKED for remote acceptance and deployment readiness**. All authorized local evidence/verification is complete. An isolated WACRM staging database and Render service were not positively identified; no WACRM remote SQL or migration was executed. No billable resources were created. T036/T037 remain open.

## Baselines and preservation

| Repository | Verified starting HEAD | Remote | Acceptance branch |
|---|---|---|---|
| Study in Italy | a05096c7257f5ac57e8e7568e2dbf95760d0a357 | https://github.com/nurha2u8/study-in-italy-edu.git | codex/task-12f36-remote-staging-acceptance |
| WACRM | 493518620620be30336c35fdd946a1b8a88a0452 | https://github.com/nurha2u8/euro-bangla-wacrm.git | codex/task-12f36-remote-staging-acceptance |

Study accepted staging baseline c960a2caefd431377a9000fe20e60b7bde744e00 is an ancestor of the implementation. Read-only remote heads identify WACRM main at 3181c7a0482fa36fc2e651fe9a540a4e20f36c9a; implementation 4935186 is local and was not pushed. A Git branch/remote SHA is not Render deployment evidence.

Preservation manifest captured 5,439 existing files across reports/artifacts, .agents/.claude skills and both repositories' existing .temp state. Final byte-hash comparison: 0 mismatches. Includes all 12 original untracked reports, the two prior reconciliation evidence files, existing checklist/adoption edits, WACRM ZIP and existing temp files. They were neither modified nor staged. Report filename was checked absent before creation and created exclusively. No reset, clean, stash, force, published-history rewrite or push. Evidence is committed separately per repository; see exact commits below.

## Environment discovery and identity gate

| Resource | Observed identity | Result |
|---|---|---|
| Production WACRM | Owner identifies Render Docker Web Service euro-bangla-wacrm, https://wp.alii.uk, repo nurha2u8/euro-bangla-wacrm/main | Production boundary confirmed by owner; no live HTTP request made |
| Current Render metadata | Service ID/current deployed SHA/health/secret isolation unavailable; no Render connector/CLI or usable existing dashboard session | NOT VERIFIED |
| Existing WACRM database | Local .env.local and preserved project-ref identify gwazbigafcwvulorfgnm; management inventory: wp-auto, ACTIVE_HEALTHY, PostgreSQL17, ap-southeast-2, db.gwazbigafcwvulorfgnm.supabase.co | Protected existing infrastructure; **not approved staging**. 0 SQL connections |
| Study staging | ajzjvsdeqhzbrjmlzexm, study-in-italy-staging, ACTIVE_HEALTHY, ap-northeast-2, db.ajzjvsdeqhzbrjmlzexm.supabase.co | PASS read-only revalidation; not a substitute WACRM database |
| Isolated WACRM staging | No separate project identified among five accessible projects (two active, three unrelated inactive); no verified Render staging service/API origin/revision/configuration | BLOCKED / NOT VERIFIED |

Inventory only covers the CLI account's visible organizations; it cannot establish no staging exists elsewhere. No arbitrary host/credential probe or use of production credentials occurred. No raw secret values were requested, printed or committed. Previously confirmed Study rotation remains accepted; CLI-managed read-only access did not use previously exposed DB passwords/keys. Render access could not be established through available interfaces; no sign-in/secret collection requested.

**Required owner handoff:** identify an existing isolated pair with non-secret Render service ID/environment/repository/branch/SHA/API origin and WACRM-only Supabase project reference, or approve cost and provision a separate pair. Proposed names euro-bangla-wacrm-staging and wacrm-notification-staging are proposals, not existing identities. Keep auto-deploy disabled, synthetic-only database, independent credentials/encryption/API key, no production environment groups/WABA/staff phone/webhook/Drive data, and block Meta egress. Full exact guide: WACRM docs/STAGING-NOTIFICATION-ACCEPTANCE.md. Do not send secret values in chat.

## Migration 063/064 review

No existing migration file was edited. Source hashes:

| File | SHA256 | Remote application in this task |
|---|---|---|
| 063_staff_notification_reservations.sql | 1015c185c7615e7f04215e5fbb20e1644fc551c655c4563752190dcb77a03501 | None; remote history NOT VERIFIED |
| 064_staff_notification_account_guard.sql | 5f6610bc320a0f62a17bd45bac2b2f8011ed53100996563882f7380592bb603c | None; remote history NOT VERIFIED |

063 creates three private RLS tables. Reservations: PK(account_id,request_key), unique random reservation UUID, accounts FK ON DELETE RESTRICT; required 64 lowercase hex request key/recipient fingerprint/template version; uuid recipient/token; finite processing/accepted/unknown/rejected/retryable/expired state; attempts>=1; accepted iff bounded visible ASCII provider reference 1..512; retryable iff next_attempt_at. Database recipient is uuid, not a phone reference or student/document FK; HTTP requires random lowercase UUIDv4. Attempts: identity PK, reservation FK, ordinal>=1, finite processing/accepted/unknown/rejected/retryable outcome, timestamp. Cleanup audit: random UUID, timestamp, nonnegative aggregate count only. The permanent UUID/person/active registry remains in Study; WACRM phone projection exists only in private server configuration. HTTP active-set digest is distinct from persisted SHA256(individual recipient UUID).

Indexes: reservation PK and unique reservation UUID enforce serial identity; attempts(reservation_id) supports retained audit lookup/FK cleanup; attempts(occurred_at) supports history time inspection; reservations(created_at) partial recipient_id IS NOT NULL bounds 90-day cleanup; reservations(updated_at) partial processing supports stale detection. No current remote planner/schema/index result is claimed.

New RPC signatures: reserve_staff_notification(uuid,text,uuid,text,text)→jsonb; settle_staff_notification(uuid,text,uuid,text,text DEFAULT NULL)→boolean; cleanup_staff_notifications(integer DEFAULT 100)→integer. Three SECURITY DEFINER functions use empty search_path and qualified objects; 063 inherits migration owner, so execution must be verified postgres. PUBLIC/anon/authenticated EXECUTE revoked; service_role EXECUTE only. All direct PUBLIC/anon/authenticated/service_role private table/sequence privileges revoked; no browser policies. guard_staff_notification_history is an invoker trigger, no client execute, rejects update/delete except controlled retention deletion. Verify inherited/default/column grants and every overload remotely before accepting; local explicit grants cannot prove remote effective authority.

Reserve persists processing before provider submission and serializes(account,key). Same key cannot change recipient/fingerprint/template. Accepted replays persisted references. Safe explicit rejection permits a new token only after durable 60 seconds; stale processing > 30 seconds becomes unknown, never sendable. Settlement requires current processing/token and returns false for stale/unknown. Owner manual cycles remain bounded by Study; WACRM keeps lifetime history and does not invent a second five-attempt cap. No phone/student/document/Drive data is stored in these tables. No historical backfill: new tables start empty; no legacy assignment inferred from current registry.

064 reuses the exact 047 redeem_invitation body plus one reservation existence UNION; ownership postgres, authenticated execution and search_path=public are deliberately preserved. Source comparison and actual native execution verify: empty personal account switch succeeds; accepted/expired tombstone makes old account nonempty and prevents switching/deletion with no partial profile/invitation mutation; shared-account non-owner rejected. ON DELETE RESTRICT preserves tombstones even after recipient history purge. Check remote public CREATE privileges and current function drift before application; a different legitimate remote definition must not be overwritten blindly. Local harness uses minimal dependency fixtures and actual 063/064; full 60-file pre-063 Supabase baseline (historical numbering gaps) was not replayed by this task.

Cleanup: bounded 1..1000, row locks/SKIP LOCKED, repeated/concurrent safe, stale processing→unknown; at 90 days from WACRM reservation creation delete attempts, clear recipient/provider link, randomize recipient fingerprint and retain permanent expired opaque replay tombstone with aggregate audit. Permanent tombstone/account lifecycle policy and actual scheduler remain activation gates. This independent maximum 90 days does not extend Study's immediate deletion unlink/cancel and 90 days from first deletion retention. No cross-service student deletion mapping exists in WACRM; an in-flight provider request cannot be recalled. No exactly-once/handset delivery claim or legal-retention exception.

CodeRabbit committed migration review completed: 0 confirmed findings / 1 unverified late acceptance concern. The 6.5-second handler / 5-second provider abort signals are not a proof external work stops or DB settlement completes; after stale work becomes unknown, late accepted settlement is intentionally refused and needs evidence review. Existing native test verifies the hold. New lifecycle harness review completed: 0 confirmed findings / 1 unverified token-hash concern, refuted by actual 047/064 token_hash=p_token_hash comparison and passing runtime assertions. No blind reviewer edits made.

## Remote application procedure and rollback

WACRM docs/staff-notification-staging-catalog.sql is a read-only catalog query compiled/tested locally. It inspects dependency/reservation columns, constraints/FKs, indexes, RLS/policies, table/column/sequence/default/inherited/schema privileges, function owner/config/ACL/definitions and PUBLIC expanded ACL. It does not read application rows. Only use after exact isolated WACRM staging identity verification. Capture migration history/version/name/statements separately, sanitize any function constants, compare with source and stop on drift.

Installed Supabase CLI 3.6.0 help was inspected. Review explicit-target migration list/catalog, then db push --remote=<verified-wacrm-staging-ref> --skip-vault --dry-run from a clean WACRM checkout. --skip-vault prevents the CLI's default Vault-secret update behavior. Require exactly 063 then 064 for an existing reconciled baseline; fresh initialization through 062 is separate reviewed prerequisite. Revalidate ref immediately before an authorized --yes push. Do not use linked defaults, password/URL arguments, reset, repair, include-all/seed/roles or raw db query as a history substitute. No dry-run/push/schema query was sent to WACRM's existing project.

Each file has its own BEGIN/COMMIT; the pair is not atomic. If 063 succeeds and 064 fails, keep delivery blocked, inspect history and correct forward. Before transaction commit failure rolls back that migration. After commit retain ledger/history, disable/leave disabled dispatch, review a forward correction. Never drop/recycle keys or edit applied migrations. A previous Render image might omit the route but must remain compatible with retained ledger/account guard. No rollback deployment performed.

## Study staging and mocked integration acceptance

Current read-only management query: exact project ajzjvsdeqhzbrjmlzexm, role supabase_read_only_user, transaction_read_only=on, PostgreSQL 17.12. Seven applied versions: 20261211000001..00005,20261212000001,20261212000002. First six statement-history hashes match accepted staging-after.json; seventh migration presence/name and projection definition match operational-staging-evidence.json (full seventh statements were not previously captured in that file, so no fabricated historical statement-hash comparison). All 18 current notification function definition hashes match prior accepted evidence. Four private notification tables have RLS and no direct anon/authenticated/service_role SELECT/INSERT/UPDATE/DELETE; expected current postgres ownership, empty paths and function execution metadata captured in remote-staging-readiness.json. No remote synthetic mutation was performed because WACRM target discovery blocked paired remote acceptance.

Local Study actual SQL/application + mock WACRM tests PASS: canonical 1..20 UUID mirror reconciles before claims; LF-sorted active UUID digest; WACRM-only private phone mapping/fixed template fingerprint; notifications:staff-document scope; SHA256('study-staff-notification/v1:'+eventUUID+':'+recipient UUID) stable across retries/cycles/phone changes; 201 first / 200 replay strict envelope; 409/network/timeouts and invalid acceptance hold; A accepted / B 429 retries B only; parent complete only when all required accepted; cancellation/deletion prevents dispatch/requeue and retention purges due records. Source tests do not establish deployed remote provider acceptance. No dedicated remote synthetic integration runner or mock-provider Render revision was deployed; current production route intentionally has no environment-controlled mock bypass.

## Deployment readiness inspection

| Area | Source-confirmed behavior | Remaining gate |
|---|---|---|
| Render Docker build/start | node:22-alpine; dependency npm install; builder npm run build; standalone/nonroot node server.js, default PORT 3000 / HOSTNAME 0.0.0.0 | Actual service ID/branch/deployed SHA/build overrides/port NOT VERIFIED; no Docker daemon/image or Render deploy |
| Database connection | Server Supabase HTTPS URL+service role; no route DATABASE_URL required | Independent staging project/credentials and effective grants |
| Startup migrations | Docker excludes supabase/; no migration startup; CI replay is local CI only | Apply reviewed migrations explicitly before route activation |
| Scope provisioning | api_keys.scopes text[] supports code-defined notifications:staff-document; messages:send alone denied | Staging authorized admin creates account-scoped least-privilege key; metadata only in evidence |
| Server secrets | SUPABASE_SERVICE_ROLE_KEY, ENCRYPTION_KEY, STAFF_NOTIFICATION_CONFIG; Study WACRM_API_KEY and UUID-only WACRM_STAFF_RECIPIENT_IDS | Separate staging values; never NEXT_PUBLIC/build args or shared production environment groups |
| Fixed template | Exact account/name/language/APPROVED/no variable/media/header/footer/buttons and SHA256(name/language/bodyJSON) | Owner exact generic content/WABA/approval/private registry mapping evidence; no real phone/provider token in synthetic tests |
| Health | Compose GET / accepts < 500; process-only probe, no notification health endpoint | Actual Render health path and database/RPC readiness NOT VERIFIED; no notification POST health test |
| Cleanup/admin operations | WACRM cleanup RPC exists, no deployed scheduler; Study retains independent 15-minute cleanup handler | Bounded staging scheduler/aggregate monitoring and deployed D1/Supabase actor parity |
| Study Worker | Generated shared study-in-italy-edu with D1 whatsapp-bot-db/ccc0016a-b04b-4de5-a5b5-6866d690454b; no WACRM service binding | Not a staging configuration; dedicated Worker/D1/session identity, explicit staging API URL and reviewed server settings |
| Activation | WACRM_DELIVERY_ACTIVATION_REVIEWED=false; contract marker cannot bypass | Leave flag disabled; separate owner activation review after all evidence |

## Final verification

All commands ran after the final relevant source edit. Native harness was rerun after formatting; no implementation source/migration changes in this task. CLI-managed read-only discovery is separate from database write tests. Logs are represented by SHA256/bytes in the evidence JSON.

| Check | Study | WACRM |
|---|---|---|
| TypeScript | PASS exit 0 | PASS exit 0 |
| Full Vitest | PASS — 47 files / 482 tests, exit 0, no skips | PASS — 167 files / 1834 tests, exit 0, no skips |
| Focused | PASS — 3 files / 65 tests | PASS — 10 files / 116 tests |
| ESLint repository | PASS exit 0,7 existing warnings | **FAIL baseline** exit 1,1 existing error / 40 warnings |
| ESLint capability/new harness | Covered by repository lint | PASS exit 0 |
| Production build | PASS exit 0 | PASS exit 0, synthetic CI config |
| Native 063 durability/concurrency/permissions/retention | Existing PGlite SQL/application workflow PASS | PASS exit 0,2 independent connections, local only |
| Native 064 lifecycle/catalog | N/A | PASS exit 0,7 checks, local only |
| Browser scan | PASS — 81 JS files / 0 matches | PASS — 65 JS files / 0 matches |
| Remote WACRM history/schema/RLS/grants/migration | BLOCKED paired integration | NOT VERIFIED/BLOCKED |
| Remote WACRM concurrency/provider-mock acceptance | BLOCKED | BLOCKED |

Baseline lint file src/app/api/inbox/templates/route.ts:216 prefer-const matches3181c7a and is unchanged. No new task-related lint/test/build failure. Docker/full Supabase baseline replay and deployed HTTP mock-provider acceptance are NOT VERIFIED. No claim all-checks-green.

Reproducible checks: node node_modules/typescript/bin/tsc --noEmit; node node_modules/vitest/vitest.mjs run --maxWorkers=1; node node_modules/eslint/bin/eslint.js . (WACRM adds --ignore-pattern .open-next/** --ignore-pattern .wrangler/**); WACRM node node_modules/next/dist/bin/next build; Study npm run build. Study OUTBOX_PGLITE_RUNTIME was set to the trusted temporary @electric-sql/pglite/dist/index.js so SQL/application tests did not skip. Native WACRM scripts accept only the trusted embedded-postgres module path, never a remote database URL. Checks ran sequentially on the 4 GB host; WACRM build heap 1536 MB, other JS checks 768 MB; no checks disabled. See companion JSON for timestamps and log hashes.

## Spec Kit gate report

Seven reviewer-owned checklists: 28/28 checked, read-only; extensions.yml absent, no hooks. 15 FR / 5 SC / 4 stories / 7 principles assessed,20/20 FR-SC task coverage; implementing canonical fields remain T039. T044 completes local evidence. Convergence appended T045–T048 for isolated target/application, actual remote provider-mock integration, operational identity/configuration and baseline lint. Existing T036/T037/T041/T042 remain open; four partial gaps (two HIGH / two MEDIUM), no global convergence claim. plan.md/analysis.md record current findings; historic tasks/checklists/constitution preserved. No new RPC/column/enum fabricated.

## Owner next steps and boundaries

1. Identify existing isolated WACRM staging service/database through non-secret control-plane metadata; otherwise approve and provision the separate pair per WACRM guide. No automatic resource creation.
2. Reconcile exact current staging history/schema/permissions, review dry run 063/064 and revalidate ref; then perform authorized staging migration and two-session synthetic acceptance. Provider calls stay mocked and network-contained.
3. Complete runtime SHA/health, private scope/template/UUID mapping, retention/tombstone policy, cleanup/admin and dedicated Study Worker evidence. Resolve the baseline lint gate separately.
4. Review activation/deployment separately. Keep production/WhatsApp disabled throughout this acceptance phase.

Zero WACRM remote SQL connections, remote database writes, Render/Worker deployments, resource creations, live WACRM requests, WhatsApp sends, Drive uploads, secret changes, Cron changes or pushes. No Lovable interaction. Protected files remain byte-identical and excluded from both explicit staged lists. Stop for owner infrastructure review; no production deployment or live activation.

## Evidence commits

WACRM: b4baea89b1a98a98cce38c89e0a577f0a95a8ff1. Study: the commit containing this report (git log -- design-redesign/TASK-12F.3.6-REMOTE-STAGING-ACCEPTANCE.md). Both are additive local evidence commits; no push.
