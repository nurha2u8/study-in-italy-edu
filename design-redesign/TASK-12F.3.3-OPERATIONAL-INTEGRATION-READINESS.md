# Task 12F.3.3 — Operational Integration Readiness

Date: 2026-12-12. Baseline: c960a2c, branch recovery/task-12-wacrm-notification-remediation. Accepted 12F.3.2 evidence and migration remain untouched. Application readiness work and additive staging projection completed; live integration remains BLOCKED.

## Status

| Area | Result | Evidence / boundary |
|---|---|---|
| Git preflight and preservation | PASS | HEAD c960a2c, accepted ancestry, known dirty/untracked state preserved. Hash manifest covers 37 protected reports/temp/checklists/accepted evidence files; no destructive cleanup/history rewrite. |
| Local configured Worker identity | PASS, source inspection only | scripts/prepare-deploy.mjs binds WACRM to whatsapp-automations-bot. ../whats-app-automations-bot/wrangler.toml names exactly that Worker with same D1 identity. Source file digests/routes captured in operational-source-evidence.json. |
| Actual deployed-source identity | NOT VERIFIED | Matching local folder has no Git metadata or authoritative account/service/environment/deployed-version-to-source mapping. No live Worker requests used. |
| Supported messaging contract | BLOCKED | Exact-name local index/admin routes lack /api/v1/messages. Existing admin session/send routes do not establish the candidate bearer/template API, auth scopes, response schema or provider idempotency. ../wacrm is not substituted. |
| Dispatch safety | PASS | Default source gate remains false; no environment marker can prove/override missing contract evidence. Candidate adapter is binding-only, no public-network fallback, eight-second fetch/body deadline even when binding ignores AbortSignal. Mock transport injection is trusted server test code only, never HTTP/env. |
| Recipient adapter | PASS | Strict secret parser: UUIDv4, 1–20 entries, duplicate JSON keys including escaped keys rejected, malformed values and duplicate normalized phones rejected. Exact active registry reconciliation occurs before claims consume budget. No history/snapshot edits or phone persistence. |
| Active registry read path | PASS, staging | Reviewed forward-only 20261212000002 adds service-only bounded STABLE definer RPC, UUID/active only, LIMIT21. Exact seven-version history/source equivalence, owner/search_path/grants/cap tested. Existing registry DDL/ACL unchanged. Synthetic rollback fixtures leave zero registry/event/history/recipient rows. |
| Admin adapter | PASS, local mocks | Reuses signed login, rechecks current exact-id active D1 canonical admin/co-admin and matching active Supabase actor. Legacy broad admin label alone insufficient. No body/email identity mapping, memory fallback, password copy or second login. All outbox status/dispatch/recovery routes gated; RPC guards retained. |
| Real deployed admin parity | NOT VERIFIED / OWNER ACTION REQUIRED | Existing operational accounts and deployed D1/Supabase mapping not provisioned or inspected as real-user data. Empty staging setup does not prove deployed identity parity. |
| Cleanup scheduling code | PASS, local | Existing */15 reused; independent retention promise retained under seat/dispatch synchronous or asynchronous failure; all jobs settled. Six-hour deadlines handler unaffected. Actual Worker scheduled wiring mocked/tested. p_limit100 once/invocation, no extra Cron Trigger or HTTP cleanup route. |
| Deployed cleanup schedule | NOT VERIFIED | No deployment/trigger change; actual periodic invocation not established. RPC expiry behavior is proven separately from scheduling. Monitor aggregate capacity/backlog after owner-approved activation. |
| Synthetic SQL/application workflow | PASS | Disposable SQL engine loads source migrations and actual dispatcher; mock WACRM only. A accepted/B failed; next dispatch sends B only, accepted A persists, parent derives sent. Unknown legacy stays quarantined. Student deletion immediately cancels/unlinks; expiry purges associated rows/history and preserves unrelated event. |
| Owner setup guide | PASS, preparation | specs/001-wacrm-outbox-remediation/owner-configuration.md covers secure UUID/phone provisioning, dedicated staging config, roles, provider/template contract, existing Cron activation, same-person phone updates and replacement lifecycle. No real secret values or configuration writes. |

## Exact database addition and recovery

Reviewed migration: supabase/migrations/20261212000002_outbox_registry_readiness.sql, SHA-256 875fcc57975e49157a558085ae8116eb7045b93ae2311f5c6620e87c857f05b8. Applied only to independently revalidated ajzjvsdeqhzbrjmlzexm (study-in-italy-staging). Owner credential rotation confirmation accepted; existing authenticated management CLI used, no old application credentials. Dry run selected exactly one new migration; explicit remote and skip-vault application succeeded. No accepted reliability migration replayed or edited.

No new tables/columns/indexes, data backfill or mutation-RPC changes. New notification_active_recipient_registry_v2() returns active UUID/status only, ordered/capped21 so app rejects oversize instead of hiding recipients. Postgres owner, SECURITY DEFINER, empty search_path, fully qualified table, no PUBLIC/anon/authenticated execute, only service_role execute; direct private registry access remains revoked. Active/inactive/cap and effective-role tests run locally and in staging rollback transactions. Full post-history statement arrays match source; accepted table definition/permissions unchanged. Evidence: operational-staging-evidence.json, operational-reconciliation.sql, operational-staging-verification.sql and operational-readiness-plan.md.

Precommit SQL errors would roll back. After application, never edit/replay the migration; correction is a newly reviewed forward migration with dispatch blocked. Retirement of the projection requires dependent caller review before forward revocation/drop. Never restore direct table grants or unsafe v1 entrypoints. Real registry remains empty and registration fails closed pending reviewed setup/cutover.

## Regression results

Final source commands and exit statuses are recorded in the verification addendum below. Tests use mocks for provider, D1 and Supabase HTTP; the SQL/application workflow uses a disposable local PGlite runtime outside repository dependencies. Staging tests validate the additive projection only and do not repeat accepted database remediation. Existing mocked provider-message logs are not real sends. An early fixture order assertion assumed UUID sort order; corrected to assert A/B membership in first round and B-only second round. An early handler mock lacked a shared export; corrected with a partial mock. Lint-only quote escapes corrected. All reported final results must come from the final source state.

WACRM payload review allows only to, type=template, template.name and template.language; no student/document/Drive identifiers, filenames, links, attachments or template parameters. E2E asserts exact request shape and no phones/provider IDs in persisted history/RPC outcome bodies. Client scan includes credential/private-key/JWT patterns and server-only configuration names. No real staff numbers requested or invented; new E2E fixtures use fictional UK test-range numbers.

## Spec Kit analysis and remaining work

Fourteen FRs/five SCs/seven constitution principles reviewed, 100% requirement-to-task coverage, no field-constraint mismatch or unmapped local task. Read-only analyze identifies two partial gaps: actual provider contract/source linkage HIGH, operational provisioning/activation MEDIUM. Converge appends T032/T033 without changing prior convergence tasks. No global release-ready/converged claim. Seven reviewer-owned requirement checklists remain byte-identical. No extension hooks configured.

OWNER ACTION REQUIRED: provide non-secret authoritative actual deployed Worker/source evidence and supported messaging contract; securely provision permanent UUID registry/phone mapping and existing admin parity; review isolated staging Worker/D1/service configuration before any separate activation. Follow owner-configuration.md. Do not paste real secrets/phones into chat. Production activation/live WhatsApp testing remains outside this task.

No production database/Worker/cron/secret changes, deployments, live WACRM/WhatsApp, real Google Drive upload, OAuth changes or external Worker edits occurred. Exactly-once and confirmed handset delivery remain unverified; provider acceptance before persistence and in-flight cancellation limitations remain documented.

## Final verification addendum

| Check | Final exit | Result |
|---|---|---|
| npx tsc --noEmit | 0 | PASS |
| npm run lint | 0 | PASS, zero errors/seven existing warnings |
| Focused notification/operational tests | 0 | PASS, seven files/74 tests including actual SQL/application case |
| npm test -- --maxWorkers=2 --reporter=dot | 0 | PASS, 45 files/435 tests, no skipped SQL workflow |
| npm run build | 0 | PASS, generated artifacts only |
| Client secret/server-setting scan | 0 | PASS, 81 JS files/zero matches |
| WACRM payload allowlist/privacy scan | 0 | PASS, four allowed fields/zero forbidden matches |
| Spec Kit analyze/converge | 0 | PASS assessment; T032/T033 external gaps retained |
| Staging additive role/projection/history verification | 0 | PASS, seven source-equivalent migrations, rollback fixtures empty |

Machine-readable results: specs/001-wacrm-outbox-remediation/operational-verification-results.json. All reported commands completed after final application source changes. Final test fixture escape correction was followed by TypeScript/lint/focused/full reruns; build output was generated from unchanged application source. Protected files remain byte-identical and excluded from explicit staging. No external automated code-review service invoked; direct diff/catalog/security review performed.
