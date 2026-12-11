# Data model — accepted staging v2 and operational readiness

Accepted v2 DDL: supabase/migrations/20261212000001_outbox_reliability_v2.sql. Existing source definitions remain migrations 00002/00003/00005; no already-applied file edited.

| Entity | Keys and constraints | Privacy / lifecycle |
|---|---|---|
| notification_outbox | Existing text UUID id; lease_token UUID and lease_expires_at iff processing; cycle_attempt_count 0..5, retry_cycle >=0; lifetime attempt_count preserved; exact generic notification_payload; snapshot_initialized; legacy_reviewed/review_revision; cancelled_at/retention_expires_at iff cancelled | student_id/document_id private nullable FKs with cancellation before deletion; cancelled requires both null and no provider ID; opaque random idempotency_key. Status adds quarantined/cancelled. sent means acceptance. |
| notification_recipient_registry | UUID PK default gen_random_uuid, immutable ID; active agrees with deactivated_at; created_at | No phone/name/student linkage; provision through reviewed trusted administration. Never derive ID from phone. Referenced identities cannot be removed. |
| notification_recipients | PK(event_id,recipient_id); event FK cascade, registry FK restrict; state pending/accepted/transient_failure/permanent_failure; accepted_at iff accepted; finite sanitized error | Required event-time snapshot, acceptance monotonic through RPCs; ordinary dispatch/requeue cannot add members or reset acceptance. |
| notification_attempt_history | Identity PK; event FK; optional recipient UUID; retry_cycle, lifetime attempt_number, finite outcome, occurred_at, sanitized error; restricted actor/reason/evidence/details | Append-only trigger and no direct server mutation. Claims/abandoned sends/outcomes/cycles/settlement/assignment logged. Deletion redacts administrative metadata; expiry purges. legacy_baseline records only known aggregate attempts. |
| notification_requeue_requests | PK(event_id,request_id), UNIQUE(event_id,new_cycle); actor/reason/expected_cycle/new_cycle/time | Atomic replay/compare guard, no lifetime reset. Deleted immediately on associated deletion. |
| notification_registration_keys | SHA-256 digest PK, document/event FKs, metadata-binding digest | Restricted private deduplication; no raw external key or Drive ID. Removed immediately on parent deletion. Existing active document uniqueness recovers old deduplication. |
| notification_cleanup_batches | Random batch ID, timestamp, purged event count | Aggregate-only operational audit, no event/recipient/student IDs. |

## Locking and transitions
Registration serializes via advisory lock, locks active student and holds SHARE registry lock; snapshot created in same transaction. Every outcome/read/authorization/settle uses current unexpired token and event row lock. Claim uses ordered SKIP LOCKED and consumes budget before returning; fifth abandoned claim transitions dead_letter without sixth unless all acceptance is already durable, in which case it finalizes sent without another attempt. Manual requeue serializes on event with request replay identity and expected cycle, granting five new attempts but retaining lifetime/history/accepted states. Permanent failures stay closed.
Quarantine is dedicated and excluded from automatic claim/requeue. Audited review requires exact revision, nonempty unique UUID set, reliable evidence reference and proven accepted subset; cannot remove existing accepted members. Separate retry authorization checks revision and reason. Unproven membership never inferred from active registry. Deleted/cancelled events cannot be reviewed/retried/requeued.

## Deletion and retention
First soft/hard student OR document deletion cancels, unlinks and invalidates lease immediately. All direct identifiers, registration mappings, provider IDs and administrative audit metadata are removed. Retain only stable recipient UUID, attempt timestamps/numbers/cycles, outcomes and sanitized codes with opaque grouping/expiry controls; no surviving student/document mapping. At first deletion +90 days bounded SKIP LOCKED purge removes history/outcomes/control event, repeated cleanup safe. No legal exception approved. active=false is conservatively treated as student soft deletion because no source deleted_at exists. Migration aborts on linked inactive legacy students or deleted documents without reliable deletion timestamps; reviewed reconciliation is required, never a guessed new 90-day window.

## Indexes and backfill
Unique document event partial index; recipient PK; history(event_id,occurred_at,id); processing(lease_expires_at); cancelled(retention_expires_at); private mapping(document_id). Retain existing due/student indexes; remove none without query evidence. Migration rejects unknown historical deletion times, processing leases and duplicate document events; preserves known lifetime counters, seeds one aggregate baseline, caps initial cycle at five, leaves sent terminal and quarantines every other legacy event. No accepted recipient outcomes invented. The accepted 12F.3.2 staging evidence confirms these constraints/indexes; operational additions are documented separately.

## Operational readiness projection
20261212000002 adds notification_active_recipient_registry_v2(): stable service-only read of active registry UUID/status, ordered LIMIT21. No new entity, fields, history write or backfill; existing private table ACLs remain unchanged. Adapter requires exactly 1–20 configured active UUIDs before claims. Current identity parity reads only id/role/active from existing D1/Supabase staff; no phone or password data is queried or copied.

## Task12F.3.4 compatibility constraints
No repository schema migration or remote database write in this task. Existing notification_recipients.state remains pending/accepted/transient_failure/permanent_failure. Observed ambiguous send results use permanent_failure as a non-retryable review hold with wacrm_timeout/network_error/invalid_response/missing_message_id/provider_rejected; long/invalid Retry-After uses wacrm_permanent_429. These already satisfy accepted SQL error constraints. No reference/phone/response-body persistence added. New durable ambiguous state, request reservation identity, restart-safe send_started disposition and long retry not-before controls are proposals only, requiring separate reviewed forward-only migration and synthetic verification. All existing retention/cancellation/UUID/lease/cycle constraints remain authoritative.

## Canonical contract fields introduced by Task12F.3.4
These are TypeScript/wire or PROPOSED capability-core fields, never assertions about applied PostgreSQL columns.

| Field | Constraint and source |
|---|---|
| WacrmAcceptance.internalMessageId | Required UUID-shaped data.message_id; ephemeral only, no local notification-history persistence. src/lib/wacrm-message-contract.ts. |
| WacrmAcceptance.messageId | Required data.whatsapp_message_id, visible ASCII length1..512, ephemeral only; accepted only with HTTP201 and both references. Same source. |
| StaffNotificationRequest.recipient_id | PROPOSED permanent random lowercase UUIDv4; exact existing registry/private mapping projection, no phone-derived identity. design-redesign/wacrm-contract-patch/staff-notification-capability.ts. |
| StaffNotificationRequest.request_id | PROPOSED opaque random lowercase UUIDv4; immutable per event-recipient across cycles; exact body keys recipient_id/request_id only. Same core source. Durable local persistence is T036, not implemented. |
| StaffNotificationTemplate.version | PROPOSED64 lowercase hex characters, digest of immutable approved generic template snapshot; passed to reserve from the same snapshot used to send, no second config read. Same core source. |
| NotificationReservation.state | PROPOSED reserved/accepted/in_flight/ambiguous/conflict; no in-flight expiry-to-resend. Core dependency contract/model only, real private store/schema/retention remain T036. |

Read-only accepted replay for an active matching recipient precedes current-template availability; returns original references without reserving or sending. New reservation requires APPROVED exact fixed server template and its version. Ordinary local requeue increments only parent cycle and never resets accepted/permanent_failure recipient state (verified with source-backed isolated SQL).
