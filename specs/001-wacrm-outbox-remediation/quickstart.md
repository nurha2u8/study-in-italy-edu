# Validation runbook

Local checks: npx tsc --noEmit; npm run lint; focused Vitest wacrm-notifications.test.ts and student-documents.test.ts; npm test -- --maxWorkers=2; npm run build; client bundle pattern scan; git diff --check; report/temp byte preservation. These use no staging credentials or live provider calls. New source-backed PGlite runner loads actual portal_staff/portal_students table DDL from 00002, baseline 00003/00005 and new unapplied migration into disposable local PostgreSQL.

| Original Task 12F.3.2 scenario | Local evidence | Remaining actual-environment evidence |
|---|---|---|
| 1 Current lease settles | PGlite outcome/settle | Staging |
| 2 Old token cannot settle reclaimed event | PGlite stale-token rejection | Native two-session PASS; staging pending |
| 3 Crashes consume budget | PGlite five abandoned claims, multiple cycles | Native local PASS; staging pending |
| 4 Expired fifth dead-letters | PGlite no sixth claim in two cycles | Native local PASS; staging pending |
| 5 Requeue retains history | PGlite lifetime/history/acceptance and replay checks | Local race PASS; staging pending |
| 6 A succeeds/B fails | PGlite persisted outcomes, Vitest | Staging synthetic with mocks |
| 7 Retry sends B only | Vitest accepted skip and immediate records | Restart/staging synthetic |
| 8 Parent sent only after all accepted | PGlite derived settlement | Staging |
| 9 Duplicate registration one event | PGlite source-backed SQL duplicate, existing upload tests | Native duplicate registration PASS; staging pending |
| 10 Outbox payload excludes forbidden IDs | Exact generic JSON constraint and opaque rekey checks | Fresh actual catalog/data minimization checks |
| 11 WACRM body excludes Drive/student data | Exact mock request equality | Actual binding identity unverified; never live sends |
| 12 Untrusted request cannot override recipients | Dispatcher reads DB UUID snapshot, config validation; HTTP input ignored outside audited admin review | Staging roles |
| 13 Unauthorized requeue/dispatch denied | Vitest role matrix + PostgreSQL admin helper/ACL denials | D1/Supabase identity parity/staging |
| 14 Acceptance followed by recording failure honest | Vitest stops sends after failed persistence; documented duplicate window | No exactly-once claim |
| 15 Stale workers cannot mutate new claim | PGlite read/start/record/settle token rejection | Native two-session PASS; staging pending |
| 16 Document status unchanged on delivery failure | SQL upload/review checks and student-document tests | Staging |

Additional owner decisions: registry lifecycle and phone-map validation; unknown legacy membership; proven acceptance preservation; no auto quarantine dispatch; audited evidence-backed assignment; separate retry authorization; cancelled review/requeue denial; immediate unlinking; deletion redaction; 90-day expiry; repeated/concurrent cleanup. Local SQL tests cover serial behavior; native PostgreSQL 17 tests now pass for registration/claim/requeue/cancellation/purge races; actual staging behavior remains unverified.

Before any staging work follow execution.md: rotation confirmation, read-only exact schema/permission/history reconciliation, approved migration, target revalidation, quiescence and no live sends. Migration aborts unknown historical deletion times, active leases and duplicate document events. Cleanup only synthetic fixture IDs in an isolated database or rollback transaction. All seven existing checklists remain read-only requirements-quality snapshots, not implementation acceptance. Their historical retention-gate wording is superseded by final owner decision in clarifications.md.

## Actual staging results — 2026-12-12
Cases 1–6, 8–10, 12, 15–16 now PASS against actual staging SQL/catalog; case 7 passes durable staging eligibility plus the mock dispatcher retry test. Cases 11 and 14 pass local exact outbound-body/failed-persistence mocks only; actual provider contract remains NOT VERIFIED. Case 13 role/active-admin database guard and local HTTP authorization pass, but deployed D1/Supabase identity parity remains NOT VERIFIED. Hence full operational T024/T012 acceptance remains incomplete even though every requested synthetic database scenario passed. Native separate-session staging races also PASS for registration, locked claims, stale settlement, requeue, deletion and purge. Historical pending statuses above describe the earlier local milestone.

Reproduction: explicit exact staging opt-in OUTBOX_ALLOW_STAGING_ACCEPTANCE=ajzjvsdeqhzbrjmlzexm with node scripts/test-outbox-staging.mjs; see execution.md. Do not use the loopback-only harness for remote databases. Read-only catalog capture and effective-role SQL live beside staging-acceptance.md. Owner-confirmed rotations and source-equivalent six-version history recorded; migration already applied, never replay it. Automatic scheduled cleanup, actual recipient secret mapping and deployment remain unverified/unprovisioned.

## Task12F.3.3 reproducible operational tests
Set OUTBOX_PGLITE_RUNTIME to the absolute temporary @electric-sql/pglite/dist/index.js installation outside the repository. Focused command: npx vitest run src/lib/wacrm-notifications.test.ts src/lib/student-documents.test.ts src/lib/outbox-recipients.test.ts src/lib/outbox-admin.test.ts src/lib/outbox-schedule.test.ts src/lib/wacrm-operational.test.ts src/outbox-scheduled-handler.test.ts. Actual SQL/application test explicitly skips if the runtime is not set; final acceptance must run it, not count a skip as PASS. It creates a disposable database only and blocks all non-synthetic fetch targets. No application env/database credentials read.

The SQL/application test uses the real registration/snapshot/claim/start/outcome/settle/purge RPCs and application dispatcher with an explicit mock-only transport injection. A/B first attempt accepts A and fails B; process restart-style second dispatch reads persisted state, retries B only and derives sent. Uncertain event remains quarantine; deletion cancels/unlinks; expiry cleanup removes only expired associated rows and leaves an unrelated event. Registry projection ACL/cap tests run locally from operational-staging-verification.sql and also passed in actual staging rollback fixtures. No accepted database remediation is reapplied.

Current default dispatcher cannot be enabled by a config marker while WACRM_BOUND_CONTRACT_VERIFIED is false; exact-name local service lacks messages-v1. Actual Worker handler test verifies */15 retention survives failed seat sync and six-hour sync remains unaffected. See owner-configuration.md for bounded cleanup capacity, secure provisioning, actual source/version proof and explicit activation gates.
