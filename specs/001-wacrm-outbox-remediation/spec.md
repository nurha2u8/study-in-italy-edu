# Feature Specification: WACRM Outbox Reliability, Privacy & Delivery Guarantees
Created: 2026-12-12 | Status: Draft for review | Feature: 001-wacrm-outbox-remediation
Working branch: recovery/task-12-wacrm-notification-remediation (retained intentionally).
Input: Task 12F.3.2 and planning-only Spec Kit adoption.

## User Scenarios & Testing
### US1 — Reliable private document alerts (P1)
Staff receive a generic alert without changing a student's successful document registration.
Independent test: synthetic registration plus mock sender and actual staging transactions.
Given duplicate registration, when retried concurrently, then one document/event is returned. Given notification failure, then uploaded/review status and private Drive metadata remain unchanged.
### US2 — Safe automatic recovery (P1)
Operators recover crashes without stale-worker mutation or unlimited attempts.
Independent test: two database sessions claim/reclaim synthetic events.
Given expired lease A, when B reclaims, then every mutation by A fails. Given five abandoned claims, when fifth expires, then event dead-letters without sixth claim.
### US3 — Recipient-specific progress (P1)
Staff acceptance persists independently for each required recipient.
Independent test: A accepted/B transient failure, retry only B; parent sent only after both accepted. Permanent partial failure remains reviewable.
### US4 — Auditable manual recovery (P2)
An active authorized admin starts a new automatic cycle without erasing history or resending accepted recipients.
Independent test: anonymous/student/consultant rejected, trusted active admin attributed; lifetime attempts/history preserved.

## Functional Requirements
- FR-001: Claims must have unique ownership fencing; every post-claim mutation checks current unexpired lease.
- FR-002: Each claim consumes one of five automatic attempts per manual cycle; crashes count; lifetime count never resets.
- FR-003: Persist immutable nonempty recipient snapshot and monotonic acceptance; retries target only unresolved retryable recipients.
- FR-004: Parent accepted/sent requires every snapshot recipient accepted. Permanent unresolved failures dead-letter visibly.
- FR-005: Append claim, expiry, recipient outcome, settlement and attributed manual requeue audit history; ordinary operations cannot edit/delete history.
- FR-006: Generic notification JSON excludes all student/document/Drive data. Opaque event keys contain no Drive IDs; preserve idempotent registration and justified private relationships.
- FR-007: Restrict outbox/ledger/RPC access server-side; validate role guards, grants, owners, RLS and effective privileges, including PUBLIC.
- FR-008: Verify binding identity from intended Worker source; no inference from sibling repository name. No live WACRM calls.
- FR-009: Reviewed forward-only staging migration only after rotation confirmation and target revalidation. No production, deployment, secret changes, OAuth or Drive actions.
- FR-010: Preserve existing registration return behavior and document status separation; coordinated incompatible RPC cutover fails closed.

## Clarifications — 2026-12-12
Existing user decisions resolve scope: Codex only integration installed; Antigravity consumes shared artifacts. Five attempts means per explicitly authorized manual cycle, plus preserved lifetime counter. 'sent' means provider acceptance, never confirmed delivery. Credential rotation remains an implementation blocker, not assumed. Recipient configuration changes must never silently change frozen requirements. Legacy uncertain acceptance is quarantined for owner review. Audit retention on student/document erasure requires owner decision before migration finalization; see research.md.

## Success Criteria
SC-001: All 16 original Task 12F.3.2 scenarios pass via mocks and synthetic staging tests with no real sends.
SC-002: Zero stale-token state mutations and zero sixth automatic claim in exhaustion tests.
SC-003: A accepted/B failed retry sends B only, and never marks parent complete early.
SC-004: Forbidden student/Drive fields absent from payload/key/client scans; anonymous/authenticated private access denied.
SC-005: All final verification commands finish successfully or explicit blockers prevent acceptance.

## Edge cases and assumptions
Lost response after provider acceptance may duplicate after lease expiry; unsupported provider idempotency cannot remove that window. Handle empty/duplicate/unknown aliases, config rotation, null lease, expiry during send, recording failure, malformed provider success, mixed permanent/transient failure, concurrent requeue and legacy partial events. No production-scale throughput target has been supplied; preserve batch default 10/cap 20 and five-minute lease unless reviewed capacity evidence requires change.

## Observable requirement acceptance
| Requirement | Observable criterion |
|---|---|
| FR-001 | After B reclaims expired A, snapshot, recipient record and settlement with A token all return ownership-lost and change zero rows. |
| FR-002 | Five claimed attempts including crashes exhaust one cycle; fifth expiry dead-letters; no sixth automatic claim. Manual cycle increments while lifetime attempts remain. |
| FR-003 | Persist A accepted/B transient, restart process, retry sends B only; altered/empty/duplicate snapshot rejected. |
| FR-004 | Subset success cannot mark sent; all required accepted can; permanent unresolved recipient yields reviewable dead_letter. |
| FR-005 | Compare ledger before/after requeue: prior rows identical, new actor/reason/cycle entry appended; direct mutation denied. |
| FR-006 | Synthetic registration and mock transport scans find no forbidden values in notification JSON/opaque key/body; private relational fields absent from status. |
| FR-007 | Catalog and effective role probes show no PUBLIC/anon/authenticated private access or RPC execution; only intended server execution. |
| FR-008 | Source identity evidence ties configured Worker to endpoint/schema/auth behavior; absence keeps integration acceptance blocked, no live request. |
| FR-009 | Execution gate records approved exact migration, rotated credentials confirmation and staging identity; no production connection or deploy. |
| FR-010 | Concurrent registration returns one document/event; notification failure leaves ownership, Drive fields, upload/review status unchanged; old calls fail closed during cutover. |
