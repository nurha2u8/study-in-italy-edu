# Research, source reconciliation and independent decisions

## Observed source facts
- Source baseline 00002 defines portal_staff(id text PK,name,email unique,password_hash,role text,phone,active boolean default true,created_at); portal_students has active and data JSON, no deleted_at column. Notification UUID registry is separate and never uses portal_staff.phone.
- 00003 defines student_documents: text UUID PK, student FK CASCADE, Drive ID UNIQUE, category check, positive size, upload/review checks, reviewer staff FK SET NULL, deleted_at. Partial unique active checksum(student,category,sha256) plus student timeline/review indexes. 00005 adds unfenced reclaim/requeue. Exact baseline source was read; complete actual current related catalog remains unverified.
- Runtime registration caller: src/lib/student-documents-api.ts. Runtime claim/settle/requeue callers: src/lib/wacrm-notifications.ts (now v2); no other runtime TypeScript callers found. Tests/mock callers also exist in student-documents.test.ts and supabase-foundation.test.ts. src/server.ts owns scheduled dispatch and admin routing. AdminOutboxStatusCard.tsx is actual UI consumer.
- scripts/prepare-deploy.mjs binds WACRM to whatsapp-automations-bot. Sibling whats-app-automations-bot/wrangler.toml names that Worker and src/index.ts; source did not establish /api/v1/messages endpoint. A DIFFERENT sibling wacrm/src/app/api/v1/messages/route.ts implements bearer API-key messages:send authorization, to/type/template(name,language) and data.whatsapp_message_id acceptance. No source/deployment linkage proves it is the configured service. Actual binding identity/contract remains NOT VERIFIED and release blocked. No live calls made.
- Historical TASK-12F.3.2-STAGING-SCHEMA-EVIDENCE.json and SCHEMA-RECONCILIATION.md are read-only evidence, not refreshed by this session. They establish four v1 function definitions/outbox catalog but not all current related/default/column privilege evidence or history byte equivalence.

## Accepted decisions
Private permanent random recipient UUIDs with server-only phone mapping; atomic event-time snapshots; 90-day pseudonymous history after first deletion with immediate unlink/cancel; fresh five-attempt cycles on authorized requeue without accepted resends; uncertain legacy quarantine, audited reliable assignment and separate retry authorization. See clarifications.md. No legal-retention exception approved.

## Agent decisions and alternatives
- Permanent recipient failures remain closed under ordinary requeue. Safer than silently resetting an explicit permanent rejection; future reopening requires separate evidence-based work.
- Opaque audit evidence UUID plus finite summary code replaces arbitrary narrative; protected external evidence must be lifecycle-managed separately. No evidence PII copied to notification history.
- Registration uses canonical JSON and SHA-256 private metadata binding, random event key. Existing document uniqueness reconciles legacy keys without retaining them. A global advisory registration lock is deliberately simple for current upload throughput; deterministic row locks avoid cross-student reuse.
- active=false conservatively cancels student notifications because no source soft-delete timestamp exists. Reactivation never restores cancelled events. Historical actual deletion time must be reconciled before live acceptance, not guessed.
- Claimed sender authorization writes send_started once per recipient/attempt. Acceptance-before-recording crash remains ambiguous and can duplicate on later attempts; provider idempotency is not proven. No exactly-once claim.
- No in-memory acceptance, phone-derived aliases, first-dispatch snapshot, unsafe v1 fallback, current-registry legacy inference or unbounded abandoned claims.

## Remaining evidence gates
Credential rotation unconfirmed; no staging access. Fresh related schema/default/column/sequence ACL/history reconciliation, true two-session races, registry provisioning/secret mapping, D1/Supabase admin parity, exact migration review and deployed binding identity remain blocked/unverified. PGlite validates SQL and local semantics only; Vitest mocks cannot establish live endpoint behavior. See execution.md.

## Verified staging execution update — 2026-12-12
Owner confirmed rotation of both exposed credentials. Existing authenticated Supabase management CLI independently verified ajzjvsdeqhzbrjmlzexm and exact before-schema/history; reviewed forward migration 20261212000001 applied only there. Six applied statement arrays match source. Actual staging SQL suite, effective-role checks, synthetic legacy backfill and independent-session registration/claim/requeue/deletion/purge races PASS. Final fixture counts zero. See staging-acceptance.md and staging-verification-results.json. Earlier rotation/application blockers are historical and now closed.

Remaining operational release gates: actual configured Worker binding/source contract, reviewed recipient UUID/secret phone mapping, deployed admin identity parity and periodic cleanup scheduling. These remain NOT VERIFIED/unprovisioned; no deployment or live provider call authorized. Database expiry RPC is proven, actual scheduled execution is not. Empty recipient registry blocks registration pending reviewed setup and matching application cutover. No production change.
