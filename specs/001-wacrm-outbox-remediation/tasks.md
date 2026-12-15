# Tasks: WACRM Outbox Reliability, Privacy & Delivery Guarantees

Local execution authorized by the latest owner policy; staging application remains gated. No parallel examples: deliberate sequential ownership of shared SQL/dispatcher.



## Phase 1 — Evidence and gates

- [x] T001 Reconcile student_documents/portal_staff constraints, all ACLs/default privileges/sequences and applied migration statements in design-redesign/ supplemental evidence. Acceptance: exact definitions and drift report, no row PII; supports FR-007/FR-010.

- [ ] T002 Resolve rotation confirmation, audit retention policy, recipient configuration mapping and legacy uncertainty in specs/001-wacrm-outbox-remediation/research.md. Acceptance: owner decisions recorded without values, no write until rotation/target validation; FR-005/FR-009.

- [ ] T003 Verify intended Worker source/binding identity from scripts/prepare-deploy.mjs and actual target source. Acceptance: supported endpoint/payload/idempotency evidence or release remains BLOCKED; FR-008.



## Phase 2 — Foundational migration review

- [x] T004 Author new forward-only supabase/migrations/<new-version>_outbox_reliability.sql against T001, never edit applied SQL. Acceptance: Outbox lease/cycle/payload/snapshot constraints, Recipient UUID/state and Audit append-only constraints from data-model.md implemented, safe grants and collision/duplicate aborts; FR-001..007/010.

- [x] T005 Add supabase/tests/004_outbox_reliability.test.sql with atomicity, old-overload removal and two-session concurrency harness. Acceptance: test fixtures exercise all contracts and migration review passes before application; FR-001..007.



## Phase 3 — US1 private idempotent registration

- [x] T006 [US1] Implement registration private digest mapping and deterministic locking in new migration plus caller compatibility in src/lib/student-documents-api.ts. Acceptance: RegistrationMapping.digest binding from data-model.md, conflicting reuse denied, concurrent duplicate returns one document/event; generic JSON/opaque key, document status unchanged; FR-006/010.



## Phase 4 — US2 bounded fenced recovery

- [x] T007 [US2] Implement strict safe claim projection and fenced mutations in src/lib/wacrm-notifications.ts. Acceptance: Outbox.lease_token/lease_expires_at and cycle counters per data-model.md, stale worker cannot mutate newer lease; fifth crash exhausts, failed persistence stops sends; FR-001/002.



## Phase 5 — US3 persistent recipients

- [x] T008 [US3] Implement trusted registry UUIDs, immutable snapshots and immediate outcome recording in src/lib/wacrm-notifications.ts. Acceptance: Recipient.recipient_id/state constraints per data-model.md, A accepted/B failed -> retry B only, parent derived from all required recipients; key/config changes fail closed; FR-003/004.

- [x] T009 [US3] Extend src/lib/wacrm-notifications.test.ts with partial outcomes, malformed config/provider responses, lease loss and exact outbound privacy assertions. Acceptance: mock adapter only, no live network, acceptance-before-recording duplicate model documented; FR-001..004/006/008.



## Phase 6 — US4 attributed manual recovery

- [x] T010 [US4] Update retry guard and safe status projection in src/lib/wacrm-notifications.ts and existing admin consumer if required. Acceptance: active admin actor/reason in Audit per data-model.md, lifetime/history and accepted recipients preserved, full role matrix rejects unauthorized mutation, no private identifiers exposed; FR-005/007.



## Phase 7 — Staging execution and final acceptance

- [x] T011 Revalidate target and rotation, review exact migration/execution plan, quiesce staging and apply only approved migration. Acceptance: transaction result/history/source equivalence, old unfenced signatures absent, RLS/effective grants correct; FR-007/009. Blocked on T001..T010 and separate migration review.

- [ ] T012 Run quickstart.md full synthetic scenarios and final TypeScript/lint/focused/full tests/build/privacy scans. Acceptance: all 16 task scenarios pass, final exit results recorded, no residual real data or live sends; SC-001..005. Write new report without overwriting historical reports.



Live dependency chain remains T001..T011. Latest owner policy authorizes local authoring/implementation/tests in dependency order using source evidence even while credential/binding gates remain blocked; no gate is bypassed for staging application.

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

| T008 | T007 and registry configuration | Same focused command; A/B persisted state, immutable set and parent aggregate cases pass. |

| T009 | T008 | Same focused command; timeout, malformed response, failed persistence, privacy fixtures pass. |

| T010 | T009 | Same focused command; full role matrix/actor spoofing/status privacy pass. |

| T011 | T010 + rotation + exact migration review | Explicit staging migration tool invocation chosen after review, never default linked target. Run SQL harness, catalog comparison and history equivalence after application. |

| T012 | T011 | npx tsc --noEmit; npm run lint; focused tests; npm test; npm run build; secret/privacy scans; final exit results and acceptance report. |



T005 authors tests before implementation; it does not run v2 RPCs against staging before application. Latest policy permits isolated local source-backed SQL tests. T004/T006 share the same new un-applied migration until final review; no applied SQL edited. Versioned RPC details and staged revocations in plan.md supersede one-step drop wording in earlier contracts. Recipient registry, retention, cycles and legacy quarantine are owner-selected; T002 still requires safe credential rotation confirmation. Staging tests requiring database changes remain BLOCKED until T011.



- [x] T013 [US3] Add registry lifecycle and atomic event snapshot cases in src/lib/wacrm-notifications.test.ts and future synthetic staging harness. Prerequisites T004/T006/T008; verify permanent random RecipientRegistry.id, private active state, no phones in history, same-person phone updates retain UUID, replacement/deactivation preserves original snapshots, explicit audited amendments preserve accepted outcomes (FR-011). Run focused Vitest; database harness only after T011. Must pass before T012.


## Owner retention decision — 2026-12-12
Retain minimal pseudonymous history for 90 days from the FIRST associated student OR document deletion, including soft or hard deletion. Immediately remove direct references and sensitive metadata, cancel delivery, invalidate lease and block dispatch/retry/manual requeue/snapshot amendment. Later deletions cannot extend the deadline. Keep only stable recipient UUID, attempt timestamps, attempt number/retry cycle, outcome and sanitized error code. Opaque grouping and expiry controls must have no surviving student/document mapping. No phones, student/document identifiers, filenames, Drive IDs/URLs/content, provider IDs, actor references or arbitrary metadata in retained history.
Automatically purge attempt history and recipient outcomes at expiry through bounded locked batches; repeated/concurrent cleanup is idempotent and cannot reset expiry. Cleanup audit uses nonidentifying aggregate batch counts, never event/recipient IDs. Preserve unrelated aggregate metrics only if they identify neither student nor recipient. No legal exception approved; any exception must be explicitly documented and separately reviewed, never silently extend retention.
Cancellation and outcome operations serialize on the same event lock. Already in-flight provider requests cannot be recalled; no new send or retry may begin after cancellation is observed. Synthetic tests must cover immediate unlink, cancellation, stale calls, 90-day boundaries, repeated/concurrent purge and post-deletion dispatch/requeue denial. Implementation authorization is governed by the later execution policy below.

- [x] T014 [US1] Add cancellation/unlink/retention design and future tests in new reviewed migration, src/lib/wacrm-notifications.ts and supabase/tests/004_outbox_reliability.test.sql. Prerequisites T001/T004/T006. Verify data-model.md cancelled_at/retention_expires_at, immediate redaction, earliest deadline and stale-call rejection; focused Vitest and SQL harness only after T011. FR-012.
- [ ] T015 Add reviewed automatic purge routine/scheduling and boundary/concurrency tests. Prerequisites T014 and scheduler review; no production cron change. Acceptance: 90-day expiry removes history/outcomes, repeated cleanup safe, aggregate-only audit. Run synthetic SQL after T011 and before T012 final acceptance. FR-012.

## Owner-selected manual retry cycles — 2026-12-12
Each new notification has at most five automatic claims. Each explicitly authorized manual requeue starts a new cycle with five fresh automatic attempts; abandoned/crashed claims consume budget. Preserve all previous cycles and lifetime attempts, and never resend accepted recipients in any cycle. Retry only eligible unaccepted recipients. Requeue requires authenticated authorized active admin, trusted server-supplied actor, database-recorded timestamp and mandatory non-sensitive reason. Deleted/cancelled events are permanently ineligible. PostgreSQL atomically enforces cycle/budget/state transitions under the same event lock used by claim/cancellation, so concurrent requests cannot create duplicate cycles or lose attempts. Complete operational history remains subject to immediate deletion redaction and the approved 90-day pseudonymous purge policy, not indefinite retention.

- [x] T016 [US4] Plan then implement manual-cycle replay/race tests in src/lib/wacrm-notifications.test.ts and future supabase/tests/004_outbox_reliability.test.sql, with new reviewed migration and retry caller changes. Prerequisites T004/T007/T010/T014. Verify data-model.md ManualCycle/RequeueRequest constraints, contracts/rpcs.md expected-cycle/replay behavior, multiple exhausted cycles, retained lifetime and acceptance, mandatory actor/time/reason and deletion denial (FR-013). Focused Vitest; synthetic concurrency SQL only after T011; pass before T012. Local implementation authorized; live application remains gated.

## Approved legacy quarantine and execution policy — 2026-12-12
Uncertain legacy events enter dedicated `quarantined` state. Never infer historical membership from today's registry, never automatically claim/retry/requeue quarantine, and never assume unknown delivery succeeded or failed. Proven accepted UUID outcomes remain terminal across assignments and cycles. Active authorized admin must review reliable evidence and explicitly assign eligible UUIDs with actor, database timestamp, non-sensitive evidence reference and before/after assignment audit. A SEPARATE explicit retry authorization with reason and expected revision is required; assignment alone cannot release quarantine. Without reliable complete assignment the event stays quarantined. Deleted/cancelled events reject assignment, retry and requeue permanently. All audit metadata is immediately redacted on deletion and pseudonymous history expires after 90 days. Test unknown membership, accepted preservation, automatic denial, audited assignment, separate authorization and deletion rejection.
The later Autonomous Spec-Driven Execution Policy authorizes local code, migration authoring and tests, superseding earlier planning-only statements. No staging access until safe rotation confirmation; no staging migration application before exact SQL review and target revalidation. No production, live WACRM, WhatsApp or Drive actions. Remaining routine decisions are agent-owned and documented. Permanent recipient failures stay closed under ordinary requeue; explicit evidence-backed eligibility review is required to reopen them. `sent` means provider acceptance only; delivery confirmation and provider idempotency remain unverified.

## Local execution milestone — 2026-12-12
- [x] T017 Record final owner quarantine and autonomous-execution decisions across spec/design/contracts/research; preserve earlier decisions and production restrictions (FR-001..014).
- [x] T018 Author new unapplied v2 migration, SQL behavioral/permission harness and offline PostgreSQL runner; locally validate fencing, crash cap, snapshots, cycle replay, quarantine, deletion and purge. This does not complete T011 or fresh T001 evidence.
- [x] T019 Implement exclusive v2 dispatcher and private UUID mapping, immediate outcome persistence/fail-closed behavior, hashed private registration key, admin cycle metadata and separate quarantine review/authorization handlers (T006..T010 local portions).
- [x] T020 Add provider-independent bounded retention invocation to existing cron code without changing cron expressions or deploying; add native loopback-only concurrency harness. Native execution subsequently passed through a temporary isolated runtime; staging remains blocked.
- [x] T021 Finish final commands, bundle scan, preservation checks, exact staged review and acceptance report. Source portions of T013..T016 implemented; local native checks passed; staging acceptance remains unverified.

T001 fresh catalog, T002 credentials, T003 deployed binding proof, T011 staging application and the actual DB portions of T005/T012..T016 remain BLOCKED/NOT VERIFIED. Original checkboxes remain unchecked where full acceptance includes these gates; local implementation is not a claim of applied database support.

## Phase 8: Convergence

- [x] T022 Close external staging evidence/application gap per FR-007/FR-009 and T001/T002/T011 (resolved; staging PASS). Acceptance: safe rotation confirmation, exact related catalog/default/column/sequence ACL/history reconciliation, migration review, independently revalidated ajzjvsdeqhzbrjmlzexm; actual synthetic post-application checks. No previously exposed credential use.
- [ ] T023 Close real binding identity and operational configuration gap per FR-008/FR-011 (partial; NOT VERIFIED). Acceptance: authoritative configured Worker deployment/source linkage and messages contract, reviewed UUID registry/secret mapping and D1/Supabase admin parity, no live sends. Do not set release marker or deploy under this task.
- [ ] T024 Execute native two-session and staging recovery matrix per FR-001..005/FR-010/FR-012..014 and SC-001..005 (database PASS; operational parity/binding NOT VERIFIED). Acceptance: exclusive claims, concurrent registrations, requeue races, deletion races and concurrent purge with no fabricated historical membership, plus all original 16 cases. PGlite serial execution is insufficient alone; local native PostgreSQL 17 now verifies registration/claim/requeue/cancellation/purge races, while the full actual staging matrix remains blocked.

- [x] T025 Resolve the local concurrency blocker with a temporary native PostgreSQL 17 runtime outside the repository. Add reproducible scripts/test-outbox-native.mjs, run full SQL fixtures and two independent connection tests for duplicate registration, SKIP LOCKED, stale fencing, requeue/cancellation races and concurrent purge. No staging credentials/network target used; server stopped cleanly. Extend registry identity/replacement and deleted-review rejection tests in SQL, verify both PGlite and native PostgreSQL. Actual staging T024 remains blocked.

## Actual staging acceptance — 2026-12-12
Owner confirmed both credential rotations and authorized autonomous exact-target review/application. T001/T004/T011/T022 now PASS: independently verified project ajzjvsdeqhzbrjmlzexm, actual catalog/permissions and all six history statement arrays source-equivalent; applied only reviewed 20261212000001. See staging-migration-review.md, staging-before.json, staging-after.json and staging-acceptance.md. Earlier BLOCKED statements above describe the prior local-only milestone and are superseded by this dated evidence.

T005..T010/T013/T014/T016 and the database/local-code portion of T024 now PASS: actual staging rollback SQL suite plus independent-session registration/claim/fencing/requeue/deletion/purge races and effective role denials. No live provider requests. Existing v1 signatures are retained with execution revoked, per the reviewed compatibility plan; earlier wording requiring their absence means absence of accessible unfenced entrypoints.

T002 remains partial: credential rotation and owner decisions resolved, operational UUID/phone mapping unprovisioned. T003/T023 remain NOT VERIFIED: actual configured target Worker contract/source identity and D1/Supabase admin parity. T015 automatic scheduling is locally implemented in existing Worker cron code, but deployed scheduling remains NOT VERIFIED because deployments are forbidden; staging has no pg_cron. T012 overall operational acceptance remains incomplete for these explicit gates even when synthetic database tests and local checks pass. Empty operational registry intentionally fails closed; real dispatch and release marker remain unprovisioned. No broader completion or deployment claim.

## Phase 9 — Task 12F.3.3 operational readiness

- [ ] T026 Verify exact configured whatsapp-automations-bot source, route/auth/template/response/idempotency and deployed-source linkage (FR-008). Evidence must prove the intended service, never ../wacrm inference; otherwise hard-block real transport and record exact missing evidence.
- [x] T027 Implement strict private UUID/phone secret parser plus bounded service-only registry projection and exact active-set reconciliation before claims in src/lib/outbox-recipients.ts and new reviewed 20261212000002 migration (FR-003/007/011). Acceptance: duplicate keys/phones/malformed/oversize rejected, missing RPC or drift fails closed without claims, snapshots and accepted outcomes unchanged; no phone persistence.
- [x] T028 Recheck exact signed actor against current D1 and Supabase active canonical admin roles for all outbox routes in src/lib/outbox-admin.ts (FR-005/007). Acceptance: no email/body override, no memory fallback/second login, revoked/demoted/student/consultant denied; actual deployed identity parity remains separate owner verification.
- [x] T029 Harden existing scheduled handler with independently retained cleanup and isolated failures in src/lib/outbox-schedule.ts (FR-012). Acceptance: */15 reused, no new cron, cleanup despite disabled/misconfigured/crashed delivery or seat job; six-hour task unaffected; actual Worker wiring tests.
- [x] T030 Execute isolated SQL/application/mock-provider E2E in src/lib/wacrm-operational.test.ts plus full final checks, request/client privacy scans, secure owner guide and new Task12F.3.3 report (SC-001/003/005). Acceptance: A accepted/B failed -> only B retry; derived parent; uncertain quarantine; immediate deletion; expired purge preserves unrelated event; final exit statuses documented.
- [x] T031 Revalidate staging baseline and review/apply only additive registry-readiness migration, then verify history/definition/ACL/roles/projection/cap with rollback fixtures (FR-007/009). No accepted SQL/evidence edits, no production/provider/secret/deployment actions.

## Phase 10: Convergence

- [ ] T032 Close the actual configured-service contract/source gap per FR-008 and T026 (partial, HIGH, external BLOCKED). Acceptance: authoritative account/service/environment/deployed-version-to-source digest, supported route/auth scopes/template/request/response/error/timeout/idempotency evidence, then a separately reviewed adapter/source-gate change with mocks. Current matching local Worker lacks messages-v1; never infer ../wacrm support or use a config flag/live request as verification. Do not edit the external Worker or activate delivery under this task.
- [ ] T033 Complete owner-controlled recipient provisioning, exact deployed D1/Supabase actor parity and existing Cron/handler activation evidence per FR-003/007/011/012 and SC-005 (partial, MEDIUM, OWNER ACTION REQUIRED/NOT VERIFIED). Acceptance: restricted UUID/person record, reviewed active registry/secret map, aligned existing actor IDs/roles/status, dedicated staging Worker/service/D1 identity and aggregate periodic cleanup proof; preserve snapshots/acceptance. Follow owner-configuration.md. No production/secret/deployment/cron activation is authorized by this task.

Task12F.3.3 final verification: TypeScript/lint/focused/full/build all exit0; seven focused files/74 tests, full45 files/435 tests, no skips with explicit local SQL runtime. Client81 JS scan and outbound payload allowlist PASS; staging projection roles/history/cap PASS. T026 evidence gathering complete but contract acceptance BLOCKED; T032/T033 remain explicit external handoffs.


## Phase 11 — Task12F.3.4 Render API source alignment

- [x] T034 Align FR-008/015 transport and privacy with owner-identified Render source: verify remote/main/3181c7a, compare ZIP/critical files, HTTPS messages-v1 + bearer + fixed generic template, strict201/two references, auth/config/Retry-After/uncertainty holds, preserve accepted outcomes, no live calls. Implement src/lib/wacrm-message-contract.ts and src/lib/wacrm-notifications.ts; mock tests and final commands required. Canonical data-model.md notification_recipients.state and existing SQL error-code constraints preserved.
- [x] T035 Prepare separately reviewable WACRM notification-only capability core/source patch and mock tests per FR-006/008/011/015, without changing its public API or applying schema. Acceptance: scope, exact UUID-only body, approved fixed template, registry-derived phone, reservation/duplicate/uncertainty model and no CRM writes. This does not claim an installed endpoint, durable store or verified provider idempotency.

Historical T026/T032 source-absence finding is superseded by the explicit owner Render identification and commit/ZIP evidence in contract-source-evidence.json. Source contract now PASS; current runtime identity/owner activation gates remain distinct. T034/T035 completion refers to local source deliverables only.


## Phase 12: Convergence

- [ ] T036 Resolve FR-003/004/008/015 uncertainty and narrow-capability gap (partial, HIGH; follows T032/T034/T035). Implement/review WACRM new scope/endpoint wrapper, account-scoped durable reservation store and direct template transport plus local durable per-event-recipient request UUID. Review explicit ambiguous/send_started crash disposition and long Retry-After not-before scheduling; preserve current data-model.md notification_recipients.state constraints until a reviewed forward migration extends them, retain accepted outcomes and cancellation/90-day retention. Test real isolated-store uniqueness/replay/worker-crash/fencing, tenant/RLS/grants/deletion/retention; never claim mocked reservation proves durability. No automatic resend of uncertain in_flight reservations. Separate review/application authorization needed; not implemented by the prepared core patch.
- [ ] T037 Finish FR-007/008/011/012/015 owner activation evidence (partial, MEDIUM; follows T023/T033/T034/T036). Confirm current Render runtime revision/domain with owner-accessible metadata, least-privilege server secret, exact approved generic template/name/language, registry map, operational admin parity/scheduler, and approve or eliminate staff contact/conversation/webhook side effects. Only then separately review changing the hard activation gate; no deployment/env/secret/live request authorized here.

## Phase 13 — Task12F.3.4 reviewed contract hardening

- [x] T038 Implement/verify review corrections per FR-003/008/015 in src/lib/wacrm-message-contract.ts, proposed staff-notification-capability.ts, corresponding tests and synchronized patch: accepted replay before current template validation; selected immutable version passed to reserve; three HTTP-date formats with calendar validation; actual isolated SQL denies resend of uncertainty holds across ordinary requeue. Canonical constraints: data-model.md WacrmAcceptance.internalMessageId / WacrmAcceptance.messageId, StaffNotificationRequest.recipient_id / StaffNotificationRequest.request_id, StaffNotificationTemplate.version and NotificationReservation.state. Wire-only/proposed fields do not imply applied DB columns or durable reservation support; T036 remains open. Acceptance: focused/full/type/lint/build final checks and reviewed diff, no live I/O or schema change.


## Phase 14 — Task12F.3.5 notification capability

- [x] T039 Implement T036 source portions per FR-003/004/008/015 in WACRM private migrations063/064, src/lib/notifications and dedicated route; preserve generic API; Study stable event-recipient SHA256 key and UUID-only adapter. Validate native PostgreSQL uniqueness/fencing/crash/retention and mocked provider/privacy/retry. Implement canonical data-model.md StaffNotificationRequest.category / StaffNotificationRequest.recipient_id / StaffNotificationRequest.idempotency_key, StaffNotificationTemplate.version, NotificationReservation.state / NotificationReservation.recipient_id / NotificationReservation.request_key / NotificationReservation.provider_reference; exact API in WACRM docs/STAFF-NOTIFICATION-API.md. No remote migration or activation.
- [ ] T040 Complete T037 owner deployment identity, private recipient/template/key provisioning, remote schema review/application and cleanup/admin operational evidence per FR-007/008/011/012/015. Remains owner-only BLOCKED; never treat source tests as deployed behavior.


## Phase 15: Convergence

- [ ] T041 Verify authorized remote WACRM schema/history/owners/default ACLs and reviewed application of migrations063/064, tombstone retention policy and bounded cleanup scheduler per FR-007/009/012 and T036 (partial, HIGH). Local PostgreSQL is evidence of behavior, not remote application. No remote application in Task12F.3.5.
- [ ] T042 Complete owner metadata-to-new-source Render identity and private configuration/admin/scheduler review before separately changing the disabled gate per FR-008/011/015 and T037 (partial, MEDIUM). No live requests, deployment or secrets changes authorized here.

## Phase 16: Convergence

- [x] T043 Resolve the existing WACRM src/app/api/inbox/templates/route.ts:216 prefer-const lint error and rerun authored-source ESLint per SC-005 and Constitution5 (partial, MEDIUM). The same declaration exists at baseline3181c7a; this task did not change it. Acceptance: whole-source lint exits0 with generated .open-next/.wrangler output excluded; distinguish existing warnings from errors. Notification task-file lint is recorded separately; a green targeted check cannot substitute for this repository gate.


## Phase 17 — Task 12F.3.6 acceptance evidence

- [x] T044 Complete the authorized local portions of T036/T037 acceptance: independently verify both implementation commits and protected-file inventory; read-only Supabase project discovery and Study staging catalog/history comparison; review unchanged WACRM063/064; add actual native migration064 lifecycle and catalog-query tests; prepare an exact isolated-staging provisioning/application/rollback guide and new evidence report. Source paths: WACRM scripts/test-staff-notification-lifecycle.mjs and docs/{STAGING-NOTIFICATION-ACCEPTANCE.md,staff-notification-staging-catalog.sql}; Study design-redesign/TASK-12F.3.6-REMOTE-STAGING-ACCEPTANCE.md and remote-staging-readiness.json. Acceptance: record final checks and protected-path hashes, identify remote gaps explicitly, no production/provider/deployment/secret/cron action. This completes local evidence only; it does not check off T036/T037/T041/T042.

## Phase 18: Convergence

- [ ] T045 Positively identify or owner-provision isolated WACRM staging, then finish T036/T041 remote migration acceptance per FR-007/009/012 (partial, HIGH). Dependencies: owner-approved resource cost if absent, exact non-secret Render service/environment/repository/revision/API origin and separate Supabase project identity; never use wp.alii.uk, wp-auto/gwazbigafcwvulorfgnm or Study staging as a WACRM substitute. Acceptance: reconcile all applied history/dependencies/default/column/sequence/role ACLs and function definitions, review exact063/064 and dry-run with --skip-vault, revalidate target, apply only pending reviewed SQL through migration runner, capture history and actual two-session synthetic uniqueness/fencing/replay/unknown/retention/account-lifecycle results. No migration/history repair or production changes; source SQL/harness is not remote evidence. Follow WACRM docs/STAGING-NOTIFICATION-ACCEPTANCE.md.
- [ ] T046 Execute isolated Study-to-WACRM integration acceptance with mocked provider and actual staging reservation persistence per FR-003/004/006/008/011/015 and SC-001/003/004 (partial, HIGH). Dependency T045. Acceptance: use reviewed test-process dependency injection or separately authorized isolated mock-provider harness, never a production environment bypass or real Meta token; enforce no provider egress; verify canonical data-model.md StaffNotificationRequest.category / StaffNotificationRequest.recipient_id / StaffNotificationRequest.idempotency_key, StaffNotificationTemplate.version and NotificationReservation.state / NotificationReservation.recipient_id / NotificationReservation.request_key / NotificationReservation.provider_reference through T039 implementation. Demonstrate UUID/digest agreement, narrow scope, immutable generic template, stable key, accepted replay, ambiguous holds, Aaccepted/Bretry only, deleted-event denial and due-only retention. Record exact target/commits/permission evidence; no live WACRM/WhatsApp requests or Drive documents.
- [ ] T047 Close T037/T040/T042 operational readiness per FR-007/008/011/012/015 (partial, MEDIUM). Dependencies T045/T046. Acceptance: verified staging Render build/start/health and deployed SHA; isolated server secret names/account/scope and private person-to-UUID/template approval; reviewed permanent tombstone/account policy and bounded cleanup scheduler monitoring; dedicated staging Study Worker/D1/session/admin parity and explicit staging API origin with no production fallback. Existing shared generated Wrangler config is not staging. Never activate the hard gate, deploy, mutate secrets or alter production Cron under this acceptance task; those require separate owner approval.
- [x] T048 Close the remaining repository verification gate through existing T043 per SC-005 and Constitution5 (partial, MEDIUM). Acceptance: separately review the pre-existing WACRM src/app/api/inbox/templates/route.ts:216 prefer-const correction, then full authored-source ESLint exits0 with .open-next/.wrangler excluded and warnings reported; rerun affected checks and retain source/runtime distinction. A passing notification-only lint check must not be substituted for the failed repository check. Task12F.3.6 leaves this unrelated baseline file unchanged.


## Phase 19: Convergence

- [ ] T049 Complete the infrastructure-dependent T045/T041 remote schema acceptance per FR-007/009/012 (partial, HIGH). Owner will supply a separate WACRM Supabase project reference and Render staging service metadata/configuration; no automatic provisioning or substitute target. Independently verify exact service/environment/repository/source branch/API origin and database project/host/isolation, then reconcile actual migration history/dependencies/owners/search paths/RLS/effective table/column/sequence/default/inherited/PUBLIC privileges. Review063/064 and explicit-target --skip-vault dryrun, revalidate target immediately before the authorized staging-only migration runner application, then record history and actual two-session synthetic RPC/concurrency/retention/account-lifecycle results. Never use gwazbigafcwvulorfgnm, production euro-bangla-wacrm/wp.alii.uk or Study staging as WACRM staging. No applied migration/history edits.
- [ ] T050 Finish T046/T036 remote contract and integration acceptance per FR-001/003/004/006/008/011/015 and SC-001..004 (partial, HIGH). Depends T049. Under the current owner authorization, review exact staging source branch/configuration, deploy only to the independently verified isolated Render staging service, and prove deployed revision through control-plane metadata. Use synthetic identities and a reviewed provider-mock/network-contained harness against actual staging persistence; never a production runtime bypass or real Meta token. Verify notifications:staff-document scope, UUID allowlisting/digest, fixed template, stable key, duplicate acceptance/crash uncertainty/fencing, Aaccepted/Bretry-only, cancellation and idempotent cleanup. Canonical data-model.md fields and implementing T039 constraints remain unchanged; T046 contains the exact field citations. Do not request routine design reapproval; stop on actual identity/schema/configuration conflict.
- [ ] T051 Finish T047/T037 operational acceptance per FR-007/008/011/012/015 (partial, MEDIUM). Depends T049/T050. Acceptance: real staging retention/account lifecycle and cleanup scheduler/aggregate audit evidence, reviewed permanent replay-tombstone policy, dedicated Study staging Worker/D1/session or isolated test-process identities with exact admin/registry mapping parity, explicit WACRM staging origin and isolated server-secret metadata. Keep the Study hard activation gate false; no production migration/deployment/secret/Cron change or real WhatsApp/Drive action. Current authorization covers only the verified WACRM Render staging deployment and synthetic acceptance; report remaining owner-only activation separately.


T048/T043 completed in the continuation by WACRM source-only commit 4ce19fb7e619bc9a47d98e23f262e812af971ada: const error/initialData and mutable refreshed data; full authored-source lint exits0 with40existingwarnings, TypeScript0, focused9files/110tests0, full167files/1834tests0, build0 and65browserJS/0secret-pattern matches. Historical failed-lint reports remain unchanged. The latest owner instruction authorizes deployment only to the independently verified isolated Render staging service after source/config review; it supersedes earlier blanket deployment restrictions for that staging service only. T045/T046/T047 and their T049–T051 continuation remain BLOCKED pending separately supplied identifiers/configuration. No remote target or deployment is inferred from authorization.


## T049 documentation-only gate update — 2026-12-12

The owner has fixed the permanent separate-database architecture: Study ajzjvsdeqhzbrjmlzexm owns portal/documents/outbox/UUID registry/cycles/deletion retention; WACRM production gwazbigafcwvulorfgnm retains CRM/messages/provider IDs/reservations/ambiguity history. Connect only via authenticated HTTPS. Migrations063/064 are exclusively WACRM lineage. No consolidation, CRM transfer to Study, replacement database or production/Study staging substitute.

T049 provisioning order now evaluates persistent data-less Supabase Branching first (current plan, entitlement, creation permission, isolation and owner-approved cost), then a separate owner-provisioned WACRM staging project only if Branching is unavailable/unsuitable. Current account gate: **BLOCKED — OWNER VERIFICATION REQUIRED**. Prior empty branch listing is not entitlement proof. WACRM's decision record and new pre-migration checklist define distinct branch project/API/database credentials, actual inherited history, Edge Functions/configuration/secrets/integrations, storage/data and billing checks.

Documentation acceptance is complete when the updated guide, decision/blocker record,063/064 checklist and verification report are reviewed and committed with protected files unchanged. The existing unchecked T049 task includes actual remote schema/application/concurrency acceptance and MUST remain unchecked; T045–T047/T050–T051 remain blocked too. Neither063 nor064 may be remotely applied until isolated WACRM staging is provisioned/verified and every pre-migration gate passes. No new task number, schema/RPC signature or implementation is introduced by this update.

Current T049 scope supersedes earlier execution authorization for this turn: documentation/local verification only, no branch/project creation, remote SQL/dry-run/application, deployment, secrets, live provider request or data transfer. No Computer Use or URL-restriction bypass. Stop after the documentation commits; do not start staging provisioning. See [verification report](../../design-redesign/T049-WACRM-STAGING-PROVISIONING-VERIFICATION.md).


## Phase 20 — Owner Task T050: Free-tier local acceptance

Current owner authorization supersedes earlier staging-deployment/paid-provisioning execution instructions for this phase: local synthetic acceptance only; no remote SQL, paid resource, deployment, secrets, provider request or Drive upload. Older unchecked T050 still denotes REMOTE acceptance and remains blocked with T045–T047/T049–T051. Do not check them off based on a local pass.

- [x] T052 Complete owner Task T050 local acceptance per FR-001/003/004/006/007/008/009/011/012/015 and SC-001..005: reuse native PostgreSQL17 tooling, prove exact063/064 source hashes, clean rebuild/forward-only replay semantics, RLS/grants/constraints/indexes/concurrent uniqueness/fencing/accepted replay/unknown holds/retention/account guards; bridge actual Study adapter and WACRM route through native reservations and mocked provider with separate local Study schema, failed-recipient-only retry, parent settlement and deleted-event denial; verify mocked private Google Drive uploads/metadata-only registration/no secret or bytes in responses/logs/notification history. Canonical data-model.md StaffNotificationRequest.category/recipient_id/idempotency_key, StaffNotificationTemplate.version and NotificationReservation.state/recipient_id/request_key/provider_reference stay unchanged. Paths: WACRM scripts/local-notification-staging.mjs, tests/local-staging/acceptance.test.ts, vitest.local-staging.config.ts and docs/T050-LOCAL-STAGING.md; Study src/lib/google-drive-workflow.test.ts and design-redesign/T050-LOCAL-ACCEPTANCE.md. Acceptance evidence must record final exact test/type/lint/build/scan results, preserved-file hashes and commits. Full Supabase030–062 replay is NOT VERIFIED (native runtime has no pgvector); remote staging/activation stays BLOCKED. Stop after T050, no provisioning or deployment.


## Phase 21 — Owner Task T051: Full local Supabase history gate

Owner T051 is the local full-history/platform follow-up to owner T050; the historical unchecked Spec Kit T051 still denotes REMOTE operational acceptance and remains unchecked. No paid resource, remote target, production database, deployment or secret action is authorized. The existing Supabase Free/separate-database/private Drive/metadata-only decisions remain binding.

- [ ] T053 Close owner T051 full LOCAL Supabase compatibility per FR-007/009/012/015 and Constitution2/3/5/6 (partial, HIGH). Prerequisite: owner-provided functioning free-eligible local Docker Linux engine; currently BLOCKED, CLI3.6.0 status exits1 because Docker and Podman are unavailable. Use an exclusive unlinked workdir/project/ports/volumes and exact62WACRM source files001..064 (no source050/056); verify real uuid-ossp/vector1536/HNSW/cosine extensions with observed versions/schema, runner history once per file, source hashes and restart persistence. Never blindly reapply063, fake pgvector or use T050 auth/storage/late-table fixtures as full-stack evidence. Adapt the test-only T050 harness to the owned loopback Supabase database/API without rebootstrap; run actual concurrent/service-role/anon/authenticated/direct-table/retention/account lifecycle/accepted-replay/crash-ambiguity acceptance and separate Study database integration with mocked provider only. Verify mocked private Drive/server-side refresh/metadata-only/no WhatsApp attachments, full offline suites/type/lint/build/client scans and protected files. Paths/evidence: WACRM docs/T051-{FULL-REPLAY-REPORT,EXTENSION-COMPATIBILITY,LOCAL-SUPABASE-REPLAY}.md and docs/t051-local-verification.json; Study design-redesign/T051-FULL-SUPABASE-REPLAY.md. No source migration/config/runtime changes in the blocked inspection phase. LOCAL acceptance cannot complete T045–T047/T049–T051 remote gates or authorize production.

T051 environment/inventory/documentation work is complete after the reviewed evidence commits; T053 remains unchecked until actual full-stack evidence exists. T050's focused native tests remain valid within their explicitly limited baseline. No new database field, RPC, recipient policy, retention rule or delivery semantic is introduced. Stop after T051 verification/reporting; do not install/provision/deploy an alternative.


## Owner T051 readiness follow-up — prerequisite update (2026-12-12)

The registry was inspected before this update: 53 unique task declarations, highest T053. No new task ID is assigned. Existing T051 is remote operational acceptance; existing T053 is owner T051 full LOCAL platform acceptance. Both stay unchecked. This is a prerequisite status entry, not completion of either task.

Fresh machine inspection finds Windows 10 Pro 1909 build 18363.2274, x64, 3.89 GiB physical RAM, non-elevated execution; WSL/VMP enabled but inbox WSL rejects version/status and has no installed distributions. Virtualization flags conflict with HypervisorPresent=True, so VM readiness is NOT VERIFIED. Current Podman requirements (build 19043+ and 6 GB VM memory) are unmet. Docker/Rancher current prerequisites also fail; Docker free-use eligibility is not established. Preferred free local runtime is Podman, with no paid or hosted substitute. The historical Docker-engine prerequisite in T053 means a verified Docker-compatible Linux engine; it does not require paid Docker Desktop.

WACRM exact CLI 2.113.0 was checksum-verified/extracted only in private temp and version/help checked; Study remains locked/installed 3.6.0. Separate exact-TOML-copy status probes both exit 1 at engine absence with no parse error/config mutation. Engine/API/full-config startup compatibility remains BLOCKED/NOT VERIFIED. No runtime/feature/OS/firmware/service change or reboot; no migration replay. Owner must resolve OS/memory/virtualization/admin-controlled WSL prerequisites using the conditional runbook; no purchase or routine design decision is inferred.

Evidence: design-redesign/T051-WINDOWS-RUNTIME-READINESS.md and WACRM docs/T051-WINDOWS-RUNTIME-READINESS.md, docs/T051-FREE-RUNTIME-SETUP.md, docs/t051-windows-runtime-readiness.json. Original reports and all task declarations remain unchanged. Stop after readiness; T053 full replay and all remote/production gates remain open.


## Phase 22 — Owner Task T054: gated zero-cost GitHub Actions alternative (2026-12-12)

The registry was inspected before assignment: 53 unique declarations through T053, with no T054. The read-only audit and proposed design are documented; execution is blocked. Study is publicly verified under personal owner nurha2u8 and standard public compute is documented free. WACRM repository/workflow/run APIs return unauthenticated 404, so visibility/access remains unverified. Personal account plan, December 2026 included compute/usage and actual spending protection are not readable; required artifact storage coverage is also unverified. No gh/auth credential, push approval or dispatched workflow exists. Do not infer private status, zero usage, unlimited private minutes or a configured hard stop.

- [ ] T054 Complete owner T054 zero-cost ephemeral GitHub-hosted LOCAL Supabase acceptance per FR-007/009/012/015 and Constitution2/3/5/6 only after exact WACRM repository visibility/access, Actions policy, source revision availability and actual no-cost compute/storage protection are verified. For a private target require sufficient fresh included balance/current-cycle/concurrent-use headroom and effective hard spending protection; public Study does not authorize private source publication or substitute for WACRM access. Obtain explicit approval before any push; never change visibility, account plan, billing, payment methods or paid resources. Design a separate workflow_dispatch-only standard ubuntu-24.04 job, no automatic triggers/matrix/retries/cache, reviewed exact action/source SHAs, WACRM CLI 2.113.0 and Study 3.6.0 with unchanged configs/locks. Use only owned unlinked ephemeral local databases and exact 62 WACRM source files through 064, real pgvector/platform/history once per version, runner no-op/second fresh replay/persistence, actual catalog/RLS/effective grants/RPCs and reviewed full-stack notification adapter with concurrent uniqueness/fencing/accepted replay/rejected/unknown/crash holds/retention/deletion/account tests. Keep a separate Study lineage, minimal opaque-key/recipient-UUID notification contract, mocked Meta/Drive, metadata-only Supabase and strict external-network denial with narrow owned-loopback test transport. Upload only bounded sanitized evidence after separately verified included artifact storage; no credentials/dumps/rawlogs. Record exact runtime/test counts/source hashes and preservation, then stop without remote SQL, deployment or production activation. Paths: WACRM docs/T054-GITHUB-ACTIONS-READINESS.md, docs/T054-MANUAL-REPLAY-DESIGN.md, docs/t054-github-actions-readiness.json; Study design-redesign/T054-GITHUB-ACTIONS-READINESS.md. Audit/design completion does not satisfy this unchecked execution task or T053/remote gates.

T054 source/tooling documentation is additive. All 53 prior task declarations, existing Windows blocker, T053 full-platform gate and older remote operational T051 stay unchanged. No runnable workflow/helper/source migration/config modification and no CI run were created. Current task stops at the strict zero-cost/access boundary; owner verification and later reviewed push remain blockers.


## Phase 23 — Owner T055: private-source Actions security assessment (2026-12-12)

The registry was inspected: 54 unique declarations through T054; T055 was unused. This phase is documentation/read-only verification only. Study recovery 35fb2de and WACRM recovery d8ad4cc are verified on GitHub. WACRM initially remained public, so design approval paused; after owner correction a fresh authenticated API returned private=true. The agent did not change visibility. Local GCM authentication works; both Actions defaults are read and private WACRM main remains 581e7aef. Earlier T054 unauthenticated/access/storage statements remain historical, not current claims.

- [x] T055 Complete the owner T055 final documentation/security assessment per FR-007/009/012/015, SC-004/005 and Constitution2/3/5/6. Acceptance: authenticated public Study/private WACRM metadata and exact recovery heads; existing triggers/effective permissions/GCM/main read-only checks; official Free public-environment reviewer/secret/branch capability evidence; fine-grained WACRM-only Contents:Read token design; public ubuntu-24.04 compute separately assessed from storage, no artifacts/cache/paid runner; exact pinned Action candidates with persist-credentials:false, clean:false and automatic setup-node cache disabled; complete Markdown-only workflow/real-stack/mocks/private-output/network/cleanup/publication specification; unique task record, reviewed local documentation commit and preservation verification. Paths: design-redesign/T055-GITHUB-ACTIONS-SECURITY-ASSESSMENT.md, design-redesign/T055-MANUAL-WORKFLOW-SPECIFICATION.md and design-redesign/t055-github-state.json. No new workflow/PAT/secret/environment, dispatch, push, SQL, deployment or provider/Drive operation. Completion means assessment only, not runtime or T053/T054/remote acceptance.

T056 is the owner's later implementation/execution phase, not started or declared complete here. Its gates include actual wacrm-source-readonly creation/readback, owner reviewer/no bypass/exact recovery branch/no tags, new short-lived environment-only fine-grained token, reviewed immutable sources/actions and true-local-Supabase test adapter, private-output sanitization and host/container egress containment. The sole-owner design explicitly permits owner dispatch+approval (prevent_self_review=false); it is not independent two-person review. Default-branch publication must be separately authorized and avoid the existing acceptance workflow's push trigger without editing it. No-artifact/no-cache bounded summary supersedes the older T054 artifact proposal for this future path. Account plan/storage balance and actual approval enforcement remain NOT VERIFIED; standard-public compute/protection feature eligibility is documented, not a test run. T053/T054 and all remote/production gates stay unchecked. Stop after the local T055 commit.


## Phase 24 — Owner T055 deployment-first supersession (2026-12-12)

The owner replaced the primary GitHub-only/local-runtime strategy with an isolated Cloudflare staging deployment and synthetic live acceptance. Existing T055 assessment is historical and retained. The registry contains 55 unique declarations through T055; assign unused T056 to this deployment-first phase, not a duplicate T055. The earlier proposed T056 Actions implementation path is superseded and must not start.

- [ ] T056 Deploy and complete the first full live acceptance report for isolated Study staging under the owner deployment-first direction, per FR-007/009/011/012/015 and SC-004/005. Use only recovery/local-sync-2026-12-12, reviewed/pushed exact source, distinct study-in-italy-edu-staging workers.dev and new D1 21a82282-8514-4a56-bff9-0525b067be77; never production Worker/D1/domain or WACRM main/config. Owner confirmed Workers Free after API subscriptions403; API standard model is not proof of a Free subscription. Inspect resource/usage/quota state; no paid upgrade, Cron or provider activation. Build with explicit staging browser config and no credentials/fallback, generate separate allowlist Wrangler config, verify dry run/tests/type/lint/build/client scan, deploy only exact isolated config. Compare production deployments/binding/secret-name/domain/schedule snapshots, then HTTP/browser responsive/security/synthetic D1 CRUD/session checks. Independently credential-gated Study staging Supabase CRUD/RLS/outbox and dedicated-test-folder Drive upload must be PASS/BLOCKED/NOT VERIFIED truthfully; no copied production/exposed credentials. Legacy notification/CRM/AI/OAuth/dispatch paths and all external provider egress stay blocked; read-only WACRM health/auth GET probes only. Fix/redeploy only staging-related failures with recorded versions and exact request status. Preserve private Drive bytes/metadata-only Supabase/separate databases and all prior reports/skills/temp; stage explicit reviewed files, push only recovery, stop after report. Paths: docs/CLOUDFLARE-STAGING.md; staging/policy.mjs, staging/worker.mjs; scripts/build-staging.mjs, scripts/prepare-staging-deploy.mjs, scripts/staging-policy.test.mjs; src/integrations/supabase/client.ts and client.test.ts; design-redesign/T055-CLOUDFLARE-STAGING-LIVE-ACCEPTANCE.md.

Missing independently configured staging service/Drive credentials stop those dependent features only; they do not justify production fallback or a false acceptance claim. WACRM063/064 remote acceptance, T053/T054 and other infrastructure-dependent tasks remain unchecked. No GitHub workflow/PAT/environment setup is part of this new phase.


## T056 first deployment and live acceptance outcome — 2026-12-12

T056 remains unchecked: source bb5c86bf0816d5a79458a4fcd90cb27991453028 is pushed to recovery/local-sync-2026-12-12 and deployed only through the explicit isolated staging configuration. Staging deployment cc801c0e-13c8-40c3-b260-6bd602ac2daa / version de7d0e40-8053-4adc-ba2d-62ab005672fa passed initial HTTP/browser/synthetic D1 authentication, authorization, CRUD and cleanup. Local checks: 497 Study tests passed, 2 skipped; 5 staging policy tests passed; type/build passed; lint 0 errors/7 existing warnings.

BLOCKED: independently configured Study staging service-role/browser keys and verified private Drive account/test-folder/OAuth configuration are missing; no live Supabase CRUD/RLS/outbox or Drive upload acceptance is claimed. WACRM health/auth checks were GET-only, with no provider submission; remote 063/064 and end-to-end delivery remain unverified.

CRITICAL production-preservation check FAILED: Study production changed from deployment 94e89a5c-5042-4cb9-9302-243b6ea4ef24 / version 66929c66-f367-428b-8b96-98b7036090d4 to deployment df213685-bbfe-48a3-b69d-1e82471d2380 / version 0ca56bc7-5570-4c05-9953-fa4f46d50f75 at 14:09:36.532121 UTC; the WACRM service binding was removed. No production deploy command was issued by this agent; actual trigger/automation attribution is UNKNOWN. Existing domains/routes, Cron, secret-name snapshots and WACRM production deployment were unchanged. Stop further remote writes, deployments and pushes until the source/connected-branch automation is understood. No rollback attempted.

First full scoped report: [Cloudflare live acceptance](../../design-redesign/T055-CLOUDFLARE-STAGING-LIVE-ACCEPTANCE.md), with [sanitized evidence](../../design-redesign/t055-cloudflare-staging-evidence.json). Evidence is committed locally only; source was already pushed before the unexpected production change was detected. Prior reports/skills/temp and all existing task declarations remain preserved. Stop after this report; do not resume proposed GitHub workflow execution or other gated work.
