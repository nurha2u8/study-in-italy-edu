# Task 12F.3.2 — Local v2 implementation and acceptance evidence

Date: 2026-12-12 (Asia/Dhaka). Branch: recovery/task-12-wacrm-notification-remediation.

**Overall: LOCAL IMPLEMENTATION VERIFIED WITH LIMITS; STAGING ACCEPTANCE BLOCKED.** The actual staging database has not received this migration. Lease fencing, bounded attempts and per-recipient persistence are NOT claimed fixed in actual staging. No staging connection, live WACRM/WhatsApp, Drive upload, production action, secret modification, cron deployment or Worker deployment occurred during this local execution.

## Commits and scope

- Specification, approved decisions and gated execution plan: `77325a390049b3328661a0e9176e27a14fe415f0`.
- Local implementation, new unapplied SQL and tests: `661ac43c0911a63765bf0b4b4d57650983336b2c`.
- This report and final task bookkeeping are committed separately; the enclosing report commit is available in Git history.
- Prior baseline 84a39da retained in history; no reset, clean, stash, force-push, rebase, amend or history rewrite.

The latest Autonomous Spec-Driven Execution Policy authorizes local implementation and migration authoring while credential rotation blocks staging access. AGENTS.md and the constitution remain unchanged. No Lovable integration was used.

## Implemented locally

1. New forward-only `supabase/migrations/20261212000001_outbox_reliability_v2.sql`: random lease tokens/expiry, current ownership checks for snapshot/read/start/outcome/settle, five claims per automatic cycle including abandoned workers, preserved lifetime attempts and append-only history. Recovery finalizes fully persisted acceptance after a fifth-claim crash without sixth attempt or resend. Partial lease/retention field pairs are rejected by constraints.
2. Private permanent random UUID registry, active/deactivated lifecycle, atomic event-time required-recipient snapshot and durable recipient outcomes. Phones exist only in server configuration `WACRM_STAFF_RECIPIENTS` mapped by UUID; no positional phone fallback, phone-derived ID, raw phone or provider ID in new history. Missing/duplicate mapping fails closed. Accepted outcomes survive all cycles and never resend.
3. Dispatcher uses v2 RPCs exclusively, strict generic payload/projection validation, individual fenced start authorization and immediate durable outcome recording. It stops further sends on uncertain persistence/ownership. Parent state comes from persisted required recipients. Permanent recipients are not silently reopened by ordinary requeue.
4. Registration retains original eight-argument/result contract, adds private SHA-256 canonical metadata binding and opaque random notification key, enforces ownership and deduplication under locks. No Drive ID in notification key. Empty registry intentionally blocks new registration until reviewed provisioning; do not deploy partially configured code.
5. Manual requeue requires signed-session actor, active Supabase admin check/row lock, database timestamp, finite non-sensitive reason, request UUID and expected cycle. One new five-attempt cycle, no lifetime reset. Replay/conflict controls preserve prior history/acceptance. Deleted/cancelled events are permanently ineligible.
6. Legacy unsent events quarantine without inferred memberships; known aggregate attempts seed one baseline, sent events remain terminal. Separate audited evidence-backed UUID assignment and retry authorization; assignment alone does not release quarantine. Proven acceptance cannot be removed. Unknown deletion times, active legacy processing or duplicate document events abort migration for reconciliation.
7. Soft/hard deletion immediately cancels/unlinks, invalidates lease and erases private mapping/administrative metadata. Student active=false is conservatively treated as soft deletion because source has no deleted_at. First deletion establishes 90-day expiry; bounded idempotent purge removes related history/outcomes and records aggregate-only counts. Retention code uses existing cron expression and runs independently of provider delivery; no live schedule changed.
8. Service-only safe status RPC exposes aggregate accepted/required progress and cycles, no recipient IDs/tokens/student/document/provider refs. Admin UI labels acceptance honestly; separate admin review/authorization endpoints support quarantine recovery. New private tables have RLS and no direct server writes; all direct service_role outbox privileges revoked. Unsafe v1 claim/settle/requeue execution revoked in same migration transaction as v2 availability; no compatibility fallback.

## Exact SQL and transition review

Migration SHA-256: `3462582834c674fec8b27327403270b28e37ed8eb008ca98e1d38cc4c6b5ddaf` (working-file bytes; repository newline conversion must be accounted for when reviewing an execution artifact).

Tables, fields, indexes, constraints, owners/grants and every RPC signature are documented in `specs/001-wacrm-outbox-remediation/data-model.md`, `contracts/rpcs.md`, and `plan.md`. Exact staging preflight, quiescence, v1-to-v2 transition and forward recovery are in `execution.md`. Before commit errors roll back transaction; after application keep dispatch disabled and use reviewed forward correction. Never restore unfenced grants or erase audit to recover compatibility. Applied migrations were not edited.

## Verification results

| Check | Status | Evidence / limits |
|---|---|---|
| TypeScript `npx tsc --noEmit` | PASS | Final exit 0. Generated schema file preserved; explicit v2 transport types used. |
| ESLint `npm run lint` | PASS | Final exit 0; zero errors, seven warnings in unchanged files. |
| Focused notification/document tests | PASS | 2 files, 37 tests, exit 0; mock transport only. |
| Full Vitest `npm test -- --maxWorkers=2` | PASS | 40 files, 398 tests, exit 0. |
| Production build `npm run build` | PASS | Exit 0; generated local build/deploy configuration only, no deployment. Existing tooling/chunk warnings retained. |
| Offline PostgreSQL migration/backfill/behavior | PASS | PGlite loads actual source DDL for portal_staff/portal_students plus 00003/00005/new migration. Tests stale read/start/record/settle, multiple exhausted cycles, replay, durable acceptance, accepted-crash recovery, registry replacement/immutable identity, quarantine/evidence/assignment/separate retry/deleted-review rejection, unchanged document status, cancellation/unlink/redaction, expiry and repeated purge. |
| Local RLS/grants/effective roles | PASS | PUBLIC execute absent; anon/authenticated calls/private access denied; service_role private direct access/mutations and helper execution denied, selected v2 calls permitted; unsafe v1 execution denied. Local source-backed database only. |
| Client bundle pattern scan | PASS | 82 files; zero private-key, opaque-secret, JWT or credential-bearing database-URL pattern matches. Pattern scan is not a general proof that every possible secret is absent. No secret values printed. |
| Git whitespace/staged scope/preservation | PASS | diff --check and cached checks exit 0; explicit path staging only; preservation manifest of 63 pre-existing report/temp files unchanged, including all original untracked reports and schema evidence. |
| Native PostgreSQL 17 multi-session races | PASS | Initial standalone harness refused without opt-in. Subsequently installed temporary embedded-postgres 17.12.0-beta.19 outside repository, bootstrapped source-backed disposable loopback DB and passed duplicate registration, SKIP LOCKED, stale-token rejection, competing requeues, cancellation-before-settlement and concurrent/repeated purge. Server stopped cleanly; no staging credential used. scripts/test-outbox-native.mjs reproduces setup/tests/shutdown. |
| Actual staging catalog/RLS/default/column/sequence grants/history | BLOCKED | Credential rotation unconfirmed; no fresh database access. Historical captured evidence remains read-only and is not a fresh validation. |
| Staging migration application | BLOCKED | Safe rotation confirmation, exact SQL review, fresh reconciliation and independent target revalidation still required. |
| Deployed WACRM binding identity | NOT VERIFIED | Configured target whatsapp-automations-bot source does not establish sibling wacrm API deployment linkage. Dispatch is gated on actual binding and reviewed contract marker, neither provisioned here. No live send tests. |
| D1/Supabase active-admin parity; registry provisioning | NOT VERIFIED | Required before operational cutover. Empty registry/config intentionally fails closed. No secret changes. |
| CodeRabbit external review | NOT VERIFIED | CLI not discoverable on PATH; no login or external review invoked. Local source review performed. |

No outstanding automated check is recorded as FAIL; blocked/unverified checks prevent full task acceptance. All 16 original acceptance scenarios are mapped in quickstart.md, with actual-environment evidence explicitly outstanding. Seven requirements-quality checklists are complete snapshots, not claims of staging acceptance; their historical retention-gate wording is superseded by the owner decision.

## Security and operational limits

Provider acceptance is not confirmed WhatsApp delivery. Acceptance before durable recording remains an ambiguous crash window and can duplicate on a later retry; provider idempotency is not independently verified, so exactly-once is not claimed. Already authorized/in-flight external work cannot be atomically recalled by a database cancellation; no further worker send proceeds once cancellation/ownership loss is observed. Permanent failures remain closed under ordinary requeue. No legal-retention exception was approved.

## Remaining owner/external prerequisites

1. Safely confirm rotation of both exposed staging credentials, without sending values. Do not reuse previous credentials. All staging access remains blocked until confirmation.
2. Complete read-only exact current related-schema, owner/RLS/all-grant/effective-privilege and migration-history reconciliation, independently confirm staging `ajzjvsdeqhzbrjmlzexm`, reconcile legacy deletion/duplicate/lease evidence and review the exact migration before application.
3. Provide authoritative service-binding deployment/source identity, reviewed registry/secret mapping and admin identity parity. Do not enable sends or deploy as part of this task.
4. Run the actual staging concurrent registration/claims/requeue/deletion/purge matrix and approved synthetic validation after permitted schema application. Local native PostgreSQL checks passed; they do not prove deployed staging behavior. No real provider calls.

Spec Kit converge appended T022/T023/T024 for these external gaps. No routine design questions remain. The work stops at credential, migration-review and external identity/verification boundaries. Local native concurrency was completed after the initial report commit; the subsequent verification commit records the updated harness and evidence without rewriting history.
