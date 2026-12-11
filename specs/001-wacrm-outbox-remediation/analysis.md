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

## Actual staging convergence — 2026-12-12
A01/A02/A03/A04/A06/A08/A10 database gaps are now verified against staging, not merely local proposals. Owner confirmed rotations; management-session access used no exposed application credentials. Exactly six stored migration statement arrays match source, including reviewed/applied 20261212000001. Current catalog records all ten related tables, twenty original/v2 routines, constraints/indexes/triggers and expanded/effective privileges. RLS enabled, no public policies, private table/sequence access denied including service_role, only intended definer RPCs executable; v1 entrypoints revoked. Synthetic pre-v2 backfill, post-v2 behavior and real separate-session races PASS. See staging-acceptance.md.
A05/A07 remain NOT VERIFIED operational release gates: actual target binding/source contract, approved operational registry/secret mapping and admin identity parity. Automated retention invocation exists in local Worker code; no deployment and no pg_cron means actual periodic execution is NOT VERIFIED. Staging RPC expiry cleanup is proven, scheduled operational cleanup is not. Preserve provider acceptance/confirmed-delivery distinction and unavoidable provider-acceptance-before-durable-recording window. Local application tests cannot prove live provider delivery.

## Task12F.3.3 analyze/converge — 2026-12-12
Read-only analysis covered all 14 FRs, five SCs, four user stories, constrained fields and the seven constitution principles against source, plan and tasks. Prerequisite scripts succeed; no extension hooks; seven reviewer-owned quality checklists all checked and unchanged. All requirements map to tasks (100% coverage); no unmapped task or field-constraint mismatch found. Five architectural decisions checked: private identity/snapshot, fenced RPC-only storage, exact actor parity, generic binding-only transport and bounded independent scheduler. No new ambiguity/duplication or constitution principle conflict. Constitution's old unconfirmed-rotation statement is historical factual state superseded by the explicit owner confirmation and accepted staging evidence, not a weakened gate.

| Finding | Type | Severity | Evidence and disposition |
|---|---|---|---|
| O01 | partial | HIGH | FR-008/T026: scripts/prepare-deploy.mjs binds whatsapp-automations-bot; exact-name sibling Wrangler/source lacks messages-v1 and has no deployment revision provenance. Default dispatcher source-blocked; config marker cannot override. T032 remains external BLOCKED. |
| O02 | partial | MEDIUM | FR-003/007/011/012: local parser/reconciliation/admin/scheduler and synthetic SQL application workflow pass, but real UUID/phone secrets, deployed actor parity and periodic invocation not provisioned/verified. T033 owner action only; no activation authorized. |

Converge assessed present resulting behavior (not checkbox claims) and appended T032/T033 in Phase10 only; no prior tasks renumbered. Two partial findings, one HIGH/one MEDIUM, zero missing/contradicting/unrequested local build changes. Pending external tasks prevent a global converged/release-ready claim. T027/T028/T029/T031 local/staging addition verified; T030 final regression/report remains dependent on final exit capture. Earlier source-only/staging blockers are historical; accepted 12F.3.2 evidence remains untouched.

Registry read path is bounded service-only STABLE SECURITY DEFINER; exact active-set comparison precedes claims, rejects duplicate keys/normalized phones, never changes snapshots. Existing signed login reused but broad login label narrowed by current D1 exact-id role/active and matching Supabase actor. No body identity or memory fallback. Retention and seat/delivery promises independently registered, all settled; bounded p_limit100 cleanup unaffected by provider config or sync failure. Actual Worker scheduled wiring confirms existing six-hour behavior and */15 cleanup. Candidate generic adapter is binding-only with full deadline; transport injection exists solely in server-code tests, not HTTP/env.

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
