# Tasks: WACRM Outbox Reliability, Privacy & Delivery Guarantees
All implementation tasks unstarted. Execute sequentially only after owner review. No parallel examples: deliberate sequential ownership of shared SQL/dispatcher.

## Phase 1 — Evidence and gates
- [ ] T001 Reconcile student_documents/portal_staff constraints, all ACLs/default privileges/sequences and applied migration statements in design-redesign/ supplemental evidence. Acceptance: exact definitions and drift report, no row PII; supports FR-007/FR-010.
- [ ] T002 Resolve rotation confirmation, audit retention policy, alias provisioning and legacy uncertainty in specs/001-wacrm-outbox-remediation/research.md. Acceptance: owner decisions recorded without values, no write until rotation/target validation; FR-005/FR-009.
- [ ] T003 Verify intended Worker source/binding identity from scripts/prepare-deploy.mjs and actual target source. Acceptance: supported endpoint/payload/idempotency evidence or release remains BLOCKED; FR-008.

## Phase 2 — Foundational migration review
- [ ] T004 Author new forward-only supabase/migrations/<new-version>_outbox_reliability.sql against T001, never edit applied SQL. Acceptance: Outbox lease/cycle/payload/snapshot constraints, Recipient alias/state and Audit append-only constraints from data-model.md implemented, safe grants and collision/duplicate aborts; FR-001..007/010.
- [ ] T005 Add supabase/tests/004_outbox_reliability.test.sql with atomicity, old-overload removal and two-session concurrency harness. Acceptance: test fixtures exercise all contracts and migration review passes before application; FR-001..007.

## Phase 3 — US1 private idempotent registration
- [ ] T006 [US1] Implement registration private digest mapping and deterministic locking in new migration plus caller compatibility in src/lib/student-documents-api.ts. Acceptance: RegistrationMapping.digest binding from data-model.md, conflicting reuse denied, concurrent duplicate returns one document/event; generic JSON/opaque key, document status unchanged; FR-006/010.

## Phase 4 — US2 bounded fenced recovery
- [ ] T007 [US2] Implement strict safe claim projection and fenced mutations in src/lib/wacrm-notifications.ts. Acceptance: Outbox.lease_token/lease_expires_at and cycle counters per data-model.md, stale worker cannot mutate newer lease; fifth crash exhausts, failed persistence stops sends; FR-001/002.

## Phase 5 — US3 persistent recipients
- [ ] T008 [US3] Implement trusted HMAC aliases, immutable snapshots and immediate outcome recording in src/lib/wacrm-notifications.ts. Acceptance: Recipient.alias/state constraints per data-model.md, A accepted/B failed -> retry B only, parent derived from all required recipients; key/config changes fail closed; FR-003/004.
- [ ] T009 [US3] Extend src/lib/wacrm-notifications.test.ts with partial outcomes, malformed config/provider responses, lease loss and exact outbound privacy assertions. Acceptance: mock adapter only, no live network, acceptance-before-recording duplicate model documented; FR-001..004/006/008.

## Phase 6 — US4 attributed manual recovery
- [ ] T010 [US4] Update retry guard and safe status projection in src/lib/wacrm-notifications.ts and existing admin consumer if required. Acceptance: active admin actor/reason in Audit per data-model.md, lifetime/history and accepted recipients preserved, full role matrix rejects unauthorized mutation, no private identifiers exposed; FR-005/007.

## Phase 7 — Staging execution and final acceptance
- [ ] T011 Revalidate target and rotation, review exact migration/execution plan, quiesce staging and apply only approved migration. Acceptance: transaction result/history/source equivalence, old unfenced signatures absent, RLS/effective grants correct; FR-007/009. Blocked on T001..T010 and separate migration review.
- [ ] T012 Run quickstart.md full synthetic scenarios and final TypeScript/lint/focused/full tests/build/privacy scans. Acceptance: all 16 task scenarios pass, final exit results recorded, no residual real data or live sends; SC-001..005. Write new report without overwriting historical reports.

Dependencies: T001 -> T002 -> T003 -> T004 -> T005 -> T006 -> T007 -> T008 -> T009 -> T010 -> T011 -> T012.
Planning approval does not authorize deployment, production access or secret changes. Binding/rotation/retention blockers must not be bypassed for speed.

## Per-task execution and verification details
| Task | Prerequisites | Expected result / verification command |
|---|---|---|
| T001 | Plan review | Read-only catalog harness with BEGIN READ ONLY; exact related constraints/ACL/history captured without secrets. |
| T002 | T001 | Owner decisions in clarifications.md; documentary confirmation of rotation, no secret output. |
| T003 | T002 | rg source/config identity evidence; unsupported identity remains BLOCKED. |
| T004 | T003 | New reviewed SQL implements data-model.md plus versioned cutover; git diff --check and SQL review before application. |
| T005 | T004 | Staging test harness using two independent postgres sessions; test SQL under supabase/tests/004_outbox_reliability.test.sql; run only after T011 applies reviewed schema. |
| T006 | T005 test definitions | Mock registration concurrency/ownership tests; npx vitest run src/lib/student-documents.test.ts plus future SQL harness. |
| T007 | T006 | npx vitest run src/lib/wacrm-notifications.test.ts; all token mutation cases and exhausted crash model pass. |
| T008 | T007 and alias decision | Same focused command; A/B persisted state, immutable set and parent aggregate cases pass. |
| T009 | T008 | Same focused command; timeout, malformed response, failed persistence, privacy fixtures pass. |
| T010 | T009 | Same focused command; full role matrix/actor spoofing/status privacy pass. |
| T011 | T010 + rotation + exact migration review | Explicit staging migration tool invocation chosen after review, never default linked target. Run SQL harness, catalog comparison and history equivalence after application. |
| T012 | T011 | npx tsc --noEmit; npm run lint; focused tests; npm test; npm run build; secret/privacy scans; final exit results and acceptance report. |

T005 authors tests before implementation; it does not run unapplied v2 RPC tests. T004/T006 share the same new un-applied migration until final review; no applied SQL edited. Versioned RPC details and staged revocations in plan.md supersede one-step drop wording in earlier contracts. T002 resolves recipient alias vs registry decision before constrained target schema is finalized. Tests requiring database changes remain BLOCKED until T011.
