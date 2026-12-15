# Task 12F.3.2 staging database acceptance — 2026-12-12

Staging database remediation PASS. Operational release remains BLOCKED by the unverified integration/configuration items below. No production access, deployment, secret change, real WACRM request or WhatsApp message was performed.

## Target and migration

Owner explicitly confirmed rotation of both exposed credentials. Used the existing authenticated official Supabase management CLI session, not the old or replacement application DB password/service-role key. Independent project inventory verified reference `ajzjvsdeqhzbrjmlzexm`, name `study-in-italy-staging`, exact database host and healthy status. Immediately revalidated inventory and reviewed migration digest before application. CLI's `production` label denotes the main branch within this staging project; no other project was queried or modified.

Before application, captured exact current columns, constraints, indexes, foreign keys, policies, owners, effective table/column/sequence/function grants, PUBLIC ACLs, default privileges, function bodies and migration statements. Five applied versions matched local source after comment/whitespace normalization and restored SQL statement separators. Related application tables were empty. See `staging-before.json` and `staging-migration-review.md`.

Dry run reported exactly `20261212000001_outbox_reliability_v2.sql`. Explicit-target `db push --skip-vault --yes` applied that transaction successfully. No roles, seeds or vault writes requested. Reviewed migration SHA-256: `3462582834c674fec8b27327403270b28e37ed8eb008ca98e1d38cc4c6b5ddaf`. It is now applied history: never edit or replay it. Post-change catalog contains six source-equivalent applied statement arrays, ten related tables and twenty original/v2 functions. See `staging-after.json`.

## Verification results

| Area | Result | Evidence |
|---|---|---|
| Migration reconciliation | PASS | All six history versions match source; exact catalog retained before/after. |
| RLS, owners and privileges | PASS | RLS on private tables, no public policies, postgres ownership; direct private table/sequence privileges denied to anon/authenticated/service_role. Only intended service entrypoints executable. PUBLIC function EXECUTE revoked. |
| Actual role execution | PASS | SET LOCAL ROLE anon/authenticated/service_role: direct SELECT/DELETE and v1 claim/internal helper calls rejected; browser v2 claim/registration rejected; service safe status projection succeeds. Other privileges enumerated by catalog. |
| v1-to-v2 compatibility | PASS | Registration retains eight-argument signature/return contract. Original unfenced claim/settle/requeue signatures retained but service execution revoked; no fallback. Matching v2 callers implemented locally, not deployed. |
| Legacy backfill | PASS | Two task-created terminal fixtures: dead_letter lifetime 9 becomes quarantined with cycle counter 5; sent lifetime 2 stays sent. Opaque keys, cleared provider IDs, baseline audit only, no invented recipient membership or automatic claim. |
| Ownership and attempts | PASS | Actual staging rollback suite: stale read/start/outcome/settlement rejected; abandoned claims consume five-attempt budget; durable all-accepted fifth-claim recovery finalizes without sixth claim. |
| Recipient durability | PASS | Event-time UUID snapshots; replacement cannot rewrite membership; immutable registry identity; accepted outcomes preserved, retry only eligible recipients, parent sent only when all required recipients accepted. SQL-only synthetic provider outcomes. |
| Requeue and quarantine | PASS | Multiple five-attempt cycles preserve lifetime/history/accepted recipients; replay/expected-cycle checks; active admin and finite reason; quarantine requires reliable audited assignment plus separate retry authorization. Deleted review/retry/requeue rejected. |
| Deletion and retention | PASS | Soft/hard deletion immediate cancellation/unlink/redaction; later deletion cannot extend first deadline; no early purge; expiry removes history/outcomes; repeat cleanup safe; append-only ordinary history mutation rejected. |
| Separate-session concurrency | PASS | Concurrent registration produces one document/event; held claim skipped; stale token fenced; competing requeue advances one cycle; settlement after deletion commit rejected; concurrent purge totals exactly one then zero. |
| Synthetic cleanup | PASS | Final counts zero for students, staff, documents, outbox, recipient registry/outcomes, history, registration keys and requeue requests. Six migrations remain; nonidentifying cleanup batch audit intentionally retained. |

The rollback suite is `supabase/tests/004_outbox_reliability.test.sql`, wrapped with task-created synthetic parent/admin fixtures and rolled back in the same transaction. Concurrent tests are reproducible through `scripts/test-outbox-staging.mjs`, which requires explicit exact-ref opt-in, independently checks inventory, requires empty fixture state and uses separate CLI management sessions. Advisory lock markers confirm the held row-lock phase before competing work. Backfill fixtures were removed via deletion cancellation and the retention RPC, not direct history deletion. `staging-backfill-verification.sql` is the exact single-run assertion/cleanup record; do not replay it as a generic seed. Machine-readable results are in `staging-verification-results.json`.

## Remaining release gates and limits

- **NOT VERIFIED:** authoritative configured target Worker source/deployment identity and exact messages contract. Local sibling source is insufficient. Release marker not provisioned; no live provider test.
- **BLOCKED operational setup:** permanent staff UUID registry and server secret phone mapping remain intentionally unprovisioned. Registry is empty, so registration fails closed until reviewed setup and matching application cutover. This is a material compatibility boundary, not a completed deployment.
- **NOT VERIFIED:** trusted D1 session identity and Supabase active-admin parity in the deployed environment.
- **NOT VERIFIED:** automatic retention scheduling in the deployed environment. The RPC and concurrency behavior pass; scheduler invocation is implemented in local Worker code, but that code was not deployed and staging has no pg_cron. Do not claim periodic cleanup is active.
- `sent` means provider acceptance, not confirmed WhatsApp delivery. A provider acceptance followed by crash before durable recording can duplicate an external request unless the verified provider contract supplies idempotency. In-flight requests cannot be recalled by deletion. No stronger guarantee is claimed.

After-commit recovery must use a newly reviewed forward-only correction with delivery kept disabled. Never restore unsafe v1 grants, edit applied migrations, reset lifetime attempts or erase audit history to recover compatibility. Production work and deployment remain separately authorized actions.

## Local verification and preservation

TypeScript PASS; lint PASS with seven existing warnings in unchanged application files; build PASS without deployment. Fresh client scan covers 81 JavaScript files with zero private-key, secret-key, JWT or credential-URL pattern matches. Full suite PASS: 40 files, 398 tests, exit 0. Existing provider-message log lines are mocked test fixtures, not live requests. Standalone staging harness passes execution and Node syntax validation; scripts are excluded by repository ESLint configuration, so a targeted ESLint invocation is not claimed as substantive coverage.

Preservation manifest checked all 23 pre-existing dirty/untracked protected files, including the twelve reports, additional historical evidence, existing adoption/checklist edits and `supabase/.temp/cli-latest`. All remain byte-identical. Only explicit task files may be staged; no protected report or temp content is included.

CodeRabbit executable was discovered on PATH during final review, but trusted installation provenance/authentication and external review were not established in this run. External automated review is NOT VERIFIED; catalog, source and staged changes were reviewed directly.

Detailed catalog and machine-readable evidence: specs/001-wacrm-outbox-remediation/staging-before.json, staging-after.json and staging-verification-results.json.
