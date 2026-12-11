# Clarification decision register

Updated 2026-12-12. Owner decisions are final. Latest Autonomous Spec-Driven Execution Policy authorizes local implementation, migration authoring and tests; it does not authorize staging application before rotation, exact SQL review and target revalidation.

| Topic | Authority / status | Decision |
|---|---|---|
| Recipient identity | Owner Option A | Private registry; permanent random UUID, never phone-derived. Server secret UUID-to-phone mapping. Same-person phone changes preserve identity; replacement gets new UUID and old ID deactivated. |
| Recipient snapshots | Owner | Atomic event-time snapshot; historical UUIDs unchanged; no silent enrollment. Accepted recipients terminal across retries/cycles. Any membership change explicit and audited. |
| Retention | Owner Option A | First student OR document deletion, including soft deletion: immediate unlink/cancel/lease invalidation, minimal pseudonymous history for 90 days, then automatic purge. No legal exception approved. |
| Manual cycles | Owner Option A | Five automatic claims initially; each authorized manual requeue grants a fresh five-attempt cycle. Preserve lifetime/history/acceptance. Active admin, DB timestamp, mandatory non-sensitive reason; atomic expected-cycle and replay guards. |
| Legacy uncertainty | Owner Option A | Dedicated quarantine, no automatic dispatch/retry/requeue; never infer membership from current registry. Proven acceptance terminal. Reliable complete audited assignment and SEPARATE explicit retry authorization required. Unresolvable events stay quarantined. Deleted/cancelled events never assign/retry/requeue. |
| Acceptance meaning | Confirmed scope | Provider acceptance only, not handset delivery. No exactly-once or unsupported provider idempotency claim. |
| Permanent failure reopening | Agent safe decision | Ordinary requeue never clears permanent recipient outcomes. A future evidence-backed reopening workflow requires separately scoped work; current behavior fails closed. |
| Evidence summary | Agent privacy decision | Opaque external audit-record UUID plus finite summary code; no free-text PII in notification history. Accepted legacy timestamp records when evidence was captured, not invented historical send time. |
| Legacy key migration | Agent decision | Replace old notification keys with random opaque keys. Recover deduplication through existing document uniqueness and restricted private digest binding. No raw old keys copied into history. |
| Student soft deletion | Source-informed conservative decision | portal_students has no deleted_at in source migrations. active=false cancels notifications; reactivation does not resurrect them. Other future erasure fields require explicit hooks. |
| Registry provisioning | Operational gate | Empty registry intentionally blocks new registration; reviewed owner-managed insertion using generated UUIDs and separately approved secret mapping required before cutover. No secret changes here. |
| Credential rotation | BLOCKED | No safe confirmation received; no staging access or use of previously exposed values. |
| Binding identity | NOT VERIFIED | Local configured target source does not establish expected messages endpoint. Release remains blocked; no live requests. |

Approved quarantine tests: unknown membership, proven accepted recipients, automatic dispatch denial, explicit audited assignment, separate retry authorization, missing evidence and deleted-event rejection. Retention applies to quarantine audit as well as ordinary delivery history.
