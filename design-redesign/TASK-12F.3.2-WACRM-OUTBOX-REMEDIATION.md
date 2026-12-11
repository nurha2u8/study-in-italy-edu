# Task 12F.3.2 — remediation results

Status: PARTIAL / DATABASE REMEDIATION BLOCKED pending Lovable. No acceptance claim.

Branch: recovery/task-12-wacrm-notification-remediation; baseline a376b4a. All 12 pre-existing untracked reports, supabase/.temp/ and committed 12F.3.1 report preserved. No protected migration directories modified. No schema-changing SQL executed.

## Code changes
- Malformed staff phone entries fail the whole configuration rather than silently dropping recipients.
- Explicit provider-level failure on HTTP success returns a deliberate permanent wacrm_provider_rejected code; known template failures keep their classification. Ambiguous/missing-ID responses remain transient and subject to existing completed-attempt limit.
- Parsed null/primitive/array responses explicitly fail validation. This addresses CodeRabbit null/property-access finding; broad catch remains around parsing but normal property access is guarded.
- Rejection tests assert exact permanent/errorCode outcomes, addressing CodeRabbit test-specificity finding. The third finding's claim of infinite completed retries was inaccurate: existing TypeScript dead-letters at five completed failures; crashed claims remain unbounded until database remediation.
- Partial recipient acceptance no longer marks the parent sent. It dead-letters with partial_acceptance_requires_review to prevent automatic resends to already accepted recipients. Manual requeue can still duplicate acceptance: durable recipient persistence is BLOCKED, not fixed.

## SQL and Lovable handoff
TASK-12F.3.2-LOVABLE-MIGRATION-PROPOSAL.sql is an unapplied review draft outside protected directories. TASK-12F.3.2-LOVABLE-HANDOFF.md specifies required registration rewrite, immutable recipient snapshots, fenced immediate recipient acceptance persistence, migration backfill and validation gates. The SQL draft is NOT deployment-ready; remaining additions are explicit. Lovable must author/review the final forward-only migration and staging application. No migration history or actual new-schema verification is claimed.

Internal student_id/document_id relationships support deduplication and lifecycle cleanup and must remain private. The current schema has no notification JSON column: serialized WACRM payload is generic to/type/template only. Current server registration key uses student/category/checksum; SQL default can embed Drive ID. Opaque event identity remediation is BLOCKED. Do not conflate internal relations, JSON payload, registration key, and outbound body.

Lease fencing, five crashed-claim limit, historical manual cycles and persisted per-recipient outcomes: BLOCKED. Current settlement RPC is unfenced. Provider acceptance before durable settlement can lead to duplicate sending after lease expiry; exactly-once and confirmed handset delivery are not established.

## Contract identity
WACRM BINDING CONTRACT: NOT INDEPENDENTLY VERIFIED. Deployment script binds whatsapp-automations-bot, while inspected public messages route exists in sibling wacrm source. No verified identity mapping. No idempotency support found in that local route; deployed support NOT VERIFIED. Template approval: NOT VERIFIED.

## Final verification
- TypeScript: PASS, exit 0.
- Lint: PASS, exit 0 (existing warnings).
- Focused notification tests: PASS, exit 0, 16 tests.
- Full npm test: PASS, exit 0, 40 files / 385 tests.
- Build: PASS, exit 0.
- Final browser JS sensitive configuration-name scan: PASS, zero matching files (WACRM_API_KEY, SUPABASE_SERVICE_ROLE_KEY, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN, WACRM_STAFF_PHONES). This is a name scan, not exhaustive value/PII detection.
- WACRM payload privacy: existing mocked exact body assertion passes; no student/Drive metadata forwarded.
- New database grants/RLS/lease/recipient/payload behavior: BLOCKED until Lovable applies reviewed schema. No new staging registration or permission test performed in this task; prior read-only observations are not proof of proposed behavior.
- New partial-success fallback and malformed mixed recipient behavior lack dedicated regression cases; not independently verified beyond code inspection and suite pass.

No real WACRM calls, WhatsApp sends, production modifications, deployment, OAuth consent or Drive uploads occurred. No Task 12F.4 work. Remaining work is the Lovable schema handoff, compatible dispatcher integration and actual synthetic staging verification; this task is not accepted as complete remediation.
