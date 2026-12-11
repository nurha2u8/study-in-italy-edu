# Spec Kit analyze / convergence — 2026-12-12

Scope: constitution, spec FR-001..014, four user stories, 16 original acceptance cases, plan, data model, exact RPC contracts, tasks and current source/new unapplied SQL. Seven read-only quality checklists: requirements 10/10 and six domain checklists 3/3 each. No extension hooks registered. Latest explicit owner execution policy supersedes planning-only authorization gates for LOCAL work, never for production or unreviewed live schema application.

| ID | Severity | Finding / source evidence | Disposition |
|---|---|---|---|
| A01 | HIGH | v1 has no fencing/durable recipient state and old role grants allow unsafe entry points | Local v2 migration/caller cutover authored and SQL tested; staged deployment/application unverified. |
| A02 | HIGH | Unknown legacy recipient membership cannot be reconstructed from current config | Owner quarantine decision implemented in local SQL; separate evidence-backed assignment/retry, accepted terminal; no inferred backfill. |
| A03 | HIGH | Append-only history must permit narrow deletion/privacy lifecycle | Local controlled immediate unlink/redaction/cancel and 90-day purge tested, including repeated cleanup. No general server delete/update grants. |
| A04 | HIGH | Credential rotation, actual current related schema/default/column/sequence ACL/history equivalence not confirmed | BLOCKED T022. No staging connection, old credential use or migration application. |
| A05 | HIGH | Configured whatsapp-automations-bot source does not prove sibling wacrm messages API identity | NOT VERIFIED T023; dispatch requires reviewed contract marker and actual binding; no live calls or flag provisioning. |
| A06 | HIGH | PGlite serial execution cannot prove simultaneous registration/requeue/deletion/purge races | Native PostgreSQL 17 disposable loopback tests now PASS for concurrent registration/claim/requeue/cancellation/purge; actual staging checks remain BLOCKED T024. |
| A07 | MEDIUM | D1 session identity/role and current Supabase portal_staff parity not verified | Local signed-session attribution plus active admin RPC guard and row lock; operational parity gate T023. |
| A08 | MEDIUM | Legacy deletion time can be unknown | Migration now aborts linked inactive students or deleted documents lacking reliable timestamps; no silently restarted retention period. T022 reconciliation. |
| A09 | LOW | Historical reviewer-owned CHK007 calls retention an unresolved gate | Final owner decision in clarifications.md and specification supersedes wording; checklist kept read-only per skill. Requirement-quality checks do not establish implemented staging behavior. |
| A10 | HIGH, resolved locally | Final acceptance recorded then fifth-claim crash could incorrectly exhaust parent | Claim recovery derives complete acceptance and finalizes without another attempt/send. Local regression test added. |

## Coverage and consistency
All 14 FRs have source/task/test mappings; original 16 cases are itemized in quickstart.md. Registry UUID/configuration, event-time snapshot, cycle budgets, quarantine lifecycle, retention, exact v2 signatures, safe status aggregates, cutover revocation and forward recovery align across artifacts. No remaining routine owner design question. Permanent recipient failures remain closed under ordinary requeue. Current pending-event snapshots are immutable; no unaudited membership amendment exposed. Provider acceptance is not confirmed delivery and acceptance-before-persistence duplicate window remains documented.

Converge appended T022/T023/T024 for unmet external requirements after implementation assessment. Original tasks with whole-environment acceptance stay unchecked; T017..T020 record local milestones. No production operations or deployment implied. T021 records final checks and preservation/report review.

## Verification evidence
TypeScript PASS (exit 0); lint PASS (exit 0, seven warnings in unchanged files); focused tests PASS (2 files/37 tests, exit 0). Local source-backed PGlite migration/backfill/behavior/RLS/effective roles/PUBLIC grants PASS. Native PostgreSQL 17 source-backed behavioral harness plus two independent connections PASS: duplicate registration, SKIP LOCKED, stale lease, competing requeue, cancellation-before-settlement and concurrent/repeated purge. Registry replacement/identity and deleted-review rejection tests PASS in both engines. Production build PASS; generated output only, no deployment. Final complete suite: 40 files/398 tests PASS (exit 0). Client bundle pattern scan: 82 files, zero private-key/opaque-secret/JWT/credential-URL matches; Final build scan repeated successfully. Preservation manifest: 63 pre-existing report/temp files unchanged. CodeRabbit CLI availability NOT VERIFIED after PATH discovery failed; no external review invoked.

Overall: LOCAL IMPLEMENTATION REVIEWABLE, LIVE STAGING ACCEPTANCE BLOCKED. Do not claim lease fencing/budgets/recipient persistence exists in actual staging until reviewed migration is applied and actual RPC/permission/behavior evidence confirms it. See execution.md for owner-only prerequisites and exact rollback boundaries.
