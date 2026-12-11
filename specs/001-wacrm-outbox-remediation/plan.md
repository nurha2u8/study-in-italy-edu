# Implementation plan — WACRM outbox v2

Updated 2026-12-12. Branch recovery/task-12-wacrm-notification-remediation, base 84a39da. Local execution authorized by latest owner policy. Live staging application BLOCKED.

## Preserved architecture and boundaries
React 19, TanStack Start/Router, TypeScript, Tailwind v4, Cloudflare Worker and Supabase PostgreSQL. Existing D1 features and cron expressions preserved. AGENTS.md and constitution unchanged. No production, deployment, Cloudflare secret changes, live WACRM/WhatsApp or Drive actions.

## Proven baseline and failure modes
Source migrations 00003/00005 and captured read-only staging evidence establish v1 outbox statuses pending/processing/sent/failed/dead_letter; no token, cycles or per-recipient table. Claim can reclaim abandoned work indefinitely. Settlement checks ID/status only. Requeue resets attempt_count. Registration's fallback key includes Drive identity and duplicate lookup lacked strict ownership binding. Dispatcher sends current configured phones and cannot persist partial progress. Captured catalog is historical; complete fresh related-schema/default-privilege evidence is still required before live application.

## Implemented local architecture
PostgreSQL owns random lease tokens, five-minute leases, five claims per cycle including crashes, lifetime attempt count, event-time recipient snapshot, monotonic acceptance, append-only history and derived parent status. Worker validates safe claim projection, reads persisted snapshot, checks individual send authorization, sends generic template and persists outcome immediately. Persistence/ownership/config errors stop further sends. No v1 fallback. Provider acceptance-before-persistence crash window remains; no exactly-once guarantee.

Private registry stores only stable random UUID and lifecycle fields. Phone map is WACRM_STAFF_RECIPIENTS server secret JSON keyed by UUID; old positional WACRM_STAFF_PHONES is unsupported. Same-person phone changes retain UUID; replacement requires new UUID and explicit deactivation. Missing or duplicate mappings fail closed. Registry is empty after migration; no current staff inferred or auto-provisioned.

## Changes and dependencies
1. New forward-only 20261212000001_outbox_reliability_v2.sql adds fenced state, recipient registry/outcomes/history, replay records, private registration mappings, cleanup counters, deletion hooks and service-only v2 RPCs. See data-model.md and contracts/rpcs.md.
2. Registration keeps eight arguments and original result shape. Worker hashes canonical JSON [student,category,checksum]; SQL stores a private digest bound to validated metadata. Existing document uniqueness recovers legacy deduplication without copying old keys. Serial registration advisory lock and student row lock prevent duplicate/ownership races; SHARE registry lock gives consistent event-time membership. Fail closed on no registry.
3. Dispatcher switches to v2 exclusively. Strict generic JSON, token/counter validation and recipient projection reject malformed/extra private fields. Per-recipient start authorization prevents duplicate sends by repeated callers within a claim. Permanent states are not reopened by ordinary requeue.
4. Admin API shows safe aggregate fields/cycles/quarantine/cancellation. Retry uses signed-session actor, finite reason, request UUID and expected cycle. Separate /review and /authorize-retry endpoints implement quarantine recovery. Admin UI identifies acceptance semantics and supplies explicit retry-cycle metadata.
5. Retention cleanup runs bounded DB-only work on existing fifteen-minute schedule independently of provider delivery or seat-sync success; no cron expression changes or live scheduling changes were made.

## Legacy and retention
All unsent v1 events quarantine; sent stays terminal without invented recipients. Append one legacy_baseline preserving known lifetime count, never manufacture individual historical attempts. Replace event keys randomly, clear provider IDs/raw errors. Duplicate document events or processing leases abort migration for explicit reconciliation.
Quarantine requires reliable complete UUID assignment/proven acceptance evidence and audited revision compare. Assignment alone never enables retry. Separate authorization with reason creates a fresh cycle; if all proven accepted it marks accepted without sending. Unknown identities remain quarantined.
Deletion hooks cover student hard deletion, active=false, document hard deletion, deleted_at and upload_status=deleted. Cancel/unlink in same transaction; clear private mapping/audit metadata, invalidate lease, set earliest expiry. Keep only pseudonymous outcome/attempt facts, then cascade purge through controlled retention function. Already in-flight external requests cannot be recalled. No legal retention extension approved.

## Indexes and constraints
Existing due/student indexes retained. New unique nonnull document/event index aborts duplicate collisions; recipient composite PK prevents duplicate members; history event/time/id index supports audit; lease-expiry partial index supports reclaim; cancelled-expiry index supports bounded purge; registration document index supports deletion. Lease/status, retention/status, acceptance/timestamp and finite state/counter constraints reject inconsistent writes. Private tables deny browser and direct server writes; mutation occurs through postgres-owned empty-search-path RPCs. Retention exception is narrow, no general history delete grant.

## Safe transition and rollback
See execution.md. Quiesce staging before transaction; reject processing rows, verify historical source drift and privileges, review exact SQL then apply only ajzjvsdeqhzbrjmlzexm after safe rotation confirmation. Revoke service_role v1 claim/settle/requeue in same transaction as v2 creation. Keep old functions restricted for dependency review; do not restore unsafe grants. Coordinate matching Worker and registry config before any later release; no deployment authorized here. Before commit errors roll back. After commit keep delivery disabled and use reviewed forward correction, never edit applied SQL or erase history.

## Verification and unresolved gates
Local PGlite tests validate migration and synthetic behavior; Vitest uses mock transport. Native multi-session harness requires an explicitly enabled empty loopback test database and cannot connect staging. Actual staging ACLs/owners/history/drift, actual staging concurrency, registry provisioning, active-admin identity parity with D1 and deployed binding identity remain gates. Acceptance results are recorded in analysis.md and new acceptance report. Never equate local mocks with live integration or applied schema.

Recovery also finalizes a fully accepted expired claim without another send/claim, including fifth-claim crashes. Safe status RPC returns accepted/required counts; all direct service-role outbox privileges are revoked. Local native PostgreSQL 17 race tests passed; actual staging proof remains outstanding.

## Verified staging execution update — 2026-12-12
Owner confirmed rotation of both exposed credentials. Existing authenticated Supabase management CLI independently verified ajzjvsdeqhzbrjmlzexm and exact before-schema/history; reviewed forward migration 20261212000001 applied only there. Six applied statement arrays match source. Actual staging SQL suite, effective-role checks, synthetic legacy backfill and independent-session registration/claim/requeue/deletion/purge races PASS. Final fixture counts zero. See staging-acceptance.md and staging-verification-results.json. Earlier rotation/application blockers are historical and now closed.

Remaining operational release gates: actual configured Worker binding/source contract, reviewed recipient UUID/secret phone mapping, deployed admin identity parity and periodic cleanup scheduling. These remain NOT VERIFIED/unprovisioned; no deployment or live provider call authorized. Database expiry RPC is proven, actual scheduled execution is not. Empty recipient registry blocks registration pending reviewed setup and matching application cutover. No production change.

## Task 12F.3.3 scope
Implement operational-readiness-plan.md under the latest owner task. Strict secret mapping and actual active-registry reconciliation before claims, current D1/Supabase admin parity for all outbox routes, independently retained cleanup promises on existing schedules and synthetic SQL/application E2E. Add only the reviewed service-only bounded registry projection migration; accepted reliability schema remains unchanged. Local exact-name Worker source lacks the assumed messages API, so a configuration marker cannot activate default transport; test transport injection is server-code-only. No live endpoint or alternative repository contract is promoted. See owner-configuration.md for setup and remaining release gates.
