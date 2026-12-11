# Implementation Plan: WACRM Outbox Reliability, Privacy & Delivery Guarantees
Date: 2026-12-12 | Status: REVIEW REQUIRED, planning only | Spec: spec.md
Branch retained: recovery/task-12-wacrm-notification-remediation; logical feature 001-wacrm-outbox-remediation.

## Summary and technical context
React 19, TanStack Start/Router, TypeScript, Tailwind v4, Cloudflare Worker; Supabase PostgreSQL intended database, existing D1 jobs preserved. Vitest mocks plus two-session PostgreSQL staging behavior tests. Privacy and correctness take precedence over rollout speed. Existing dispatcher src/lib/wacrm-notifications.ts, registration src/lib/student-documents-api.ts, scheduling src/server.ts; forward SQL under supabase/migrations only after review. No implementation in this phase.

## Constitution check
PASS planning scope: no SQL writes, no live integrations, no instruction overwrite, no production changes. Execution gates BLOCKED: credential rotation, exact schema supplement, audit-retention decision, migration review, alias secret approval, binding identity. Recheck after design approval and before staging execution.

## Existing failure modes
Source/staging evidence in research.md: unfenced settlement, abandoned attempts unlimited, resetting requeue, missing durable recipient outcomes, default key metadata. Current partial-success fallback is temporary dead-letter, not recipient recovery.

## Proposed architecture
Database owns lease, budget, frozen recipient set, append-only history and aggregate state; Worker owns trusted config, keyed aliases, generic template transport and authorization. Registration remains atomic and idempotent; its key is separate from opaque notification identity. contracts/rpcs.md defines proposed interfaces; data-model.md defines proposed constraints. Provider acceptance-before-recording failure window remains; no exactly-once or handset-delivery guarantee.

## Sequential implementation phases
1. Complete read-only related-schema/ACL/history reconciliation; resolve retention/canonicalization and credential rotation, prove binding source identity or leave release blocked.
2. Author complete new migration against actual definitions and add schema tests; review exact SQL before applying. Do not reuse draft proposal as migration.
3. Implement fenced Worker callers, trusted aliases, persisted recipient skip/record/settle, admin attribution and privacy-safe status; mock transport only.
4. Review staging execution plan and target again, quiesce staging dispatcher, apply transactionally through explicit staging connection, record migration history and verify schema/grants/behavior.
5. Run final checks/scans and acceptance review; no production rollout included.

## Backfill and rollback
Preflight duplicate events, key collisions and active leases privately. Preserve metadata and document state; stop on duplicate conflict. Re-key in collision-safe phases, seed explicit legacy baseline history, preserve lifetime attempts, initialize bounded cycle counts, leave sent terminal, quarantine unknown partial outcomes. No historical recipient success invented. See data-model.md.
Before commit rollback transaction on any error. After commit use new forward correction with dispatch disabled; never restore unfenced overload or delete audit to regain compatibility. Destructive restore needs separate approval. Stage-only downtime/quiescence plan must be reviewed; do not change production cron.

## Security and validation
Only verified staging ajzjvsdeqhzbrjmlzexm. Rotation confirmation required before writes; logs never contain keys or real student data. RPC grants and effective privileges verified for PUBLIC/anon/authenticated/service_role, including owner and BYPASSRLS behavior. Synthetic fixtures cleaned only by task IDs or transaction rollback. Test matrix in quickstart.md; every task has acceptance criteria in tasks.md. Production deployment/secrets remain separate approval.

## Dependencies and complexity
No new UI framework or data layer. HMAC alias key needs owner-approved managed secret; deterministic aliases survive recipient reordering but key rotation needs explicit migration/reconciliation. External binding identity unresolved. Existing reports and supabase/.temp untouched; explicit staging paths only. All tasks sequential, no parallel agent execution requested.

## Baseline and detailed architecture references
Exact current SQL/catalog: ../../design-redesign/TASK-12F.3.2-STAGING-SCHEMA-EVIDENCE.json. Full prior reconciliation: ../../design-redesign/TASK-12F.3.2-SCHEMA-RECONCILIATION.md. These are captured evidence, not a fresh live check. Existing registration returns (document_id text,outbox_id text,deduplicated boolean); claim(integer) returns SETOF notification_outbox; settle(text,text,text,text,timestamptz) and requeue(text) return boolean. Current outbox statuses remain unchanged. No new schema definition is an observed fact.

## Compatible migration/caller sequence (proposed)
A. Resolve clarifications.md and read-only related-schema gaps. Prepare full exact SQL and caller tests locally without application.
B. Add versioned v2 RPC names and additive schema with explicit return types, preserving v1 signatures until cutover. V2 claim returns only id/event/generic payload/token/expiry/counters; v2 snapshot/record/settle/requeue use contracts/rpcs.md parameters. SQL must prevent v1 and v2 claiming same event: quiesce staging dispatch before application and revoke v1 claim/settle/requeue EXECUTE from service_role in the same reviewed transaction as v2 availability. Registration replacement keeps old signature/return shape, atomically changes deduplication internals. No live dispatch during mixed-version interval.
C. Install matching TypeScript v2 callers while staging dispatch remains disabled. Fail closed if RPC/version/config missing; no v1 fallback. Role-authorized admin retry invokes v2 actor/reason; status remains safe projection. Do not expose token/alias fields to browser.
D. Run synthetic database and mock transport acceptance, then review whether staging dispatch may be enabled separately. No enabling real WACRM dispatch is authorized here. Remove v1 restricted overloads in a subsequent forward cleanup after dependency checks; they must remain non-executable throughout cutover. This versioned sequencing supersedes earlier shorthand 'drop old overload' as a single-step change.
E. On failure keep dispatch disabled and issue forward correction, never restore unsafe execution grants or delete audit. PostgreSQL DDL transaction failure rolls back before commit. External restore/deletion is separately authorized.

## Exact caller responsibility
src/lib/wacrm-notifications.ts: resolve aliases, v2 safe claim validation, snapshot/read durable recipients, pre-send ownership check, immediate outcome record, derived settle, actor/reason requeue, sanitized status aggregates. src/lib/student-documents-api.ts: keep authenticated student ownership/validation and unchanged registration return parsing; remove PII-derived event-key assumption, pass server-owned registration identity only per reviewed mapping contract. src/server.ts: preserve cron schedules and exact enabled flag, keep disabled during reviewed staging cutover. Existing admin consumer must be located and checked against response schema before edits; no invented component filename.
