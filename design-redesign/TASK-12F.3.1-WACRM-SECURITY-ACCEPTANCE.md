# Task 12F.3.1 — WACRM security acceptance

Verdict: NOT ACCEPTED. Audit is partial; unresolved findings below prevent acceptance.

Starting branch recovery/task-12-wacrm-whatsapp-notifications, HEAD c0e2cbb96d356d351ea21e75dc143405eb51c438. Acceptance branch recovery/task-12-wacrm-notification-acceptance. Final source commit: this report commit (parent c0e2cbb). Existing untracked reports and supabase/.temp were preserved and excluded.

## Contract and configuration
scripts/prepare-deploy.mjs binds WACRM to whatsapp-automations-bot. Local sibling wacrm/src/app/api/v1/messages/route.ts implements POST, Bearer API key authentication with messages:send scope, to/type/template.name/template.language payload and data.whatsapp_message_id response. The sibling whats-app-automations-bot source search did not establish this route. Deployment identity and internal binding contract: NOT INDEPENDENTLY VERIFIED. No live request made.

Recipients originate exclusively in server WACRM_STAFF_PHONES configuration; normalizeSeatAlertPhone filters invalid values and deduplicates normalized numbers. Request bodies and student profiles do not supply recipients or template parameters. Template parameters contain no student text. Added template-name and language syntax checks. WhatsApp template approval: NOT VERIFIED. Actual deployed environment values: NOT VERIFIED.

HTTP success now requires a message ID and rejects error/ok:false/success:false envelopes and malformed JSON. Provider response bodies are not logged. Timeout/network errors return fixed codes. Acceptance by the provider is not proof of delivery.

## Blocking findings
1. SQL notification_outbox contains student_id and document_id. register_student_document_with_outbox defaults idempotency_key to doc-upload:<student>:<Drive ID>. Thus the requested identifier-free stored outbox condition fails static inspection. No claim of staging payload privacy is made. Synthetic staging registration was not performed.
2. settle_notification_outbox accepts only event ID and processing status, without lease generation/token. A stale worker can settle another worker's reclaimed lease, including marking failure while that worker sends. Lovable-managed schema remediation is required; migrations were not edited.
3. claim_notification_outbox reclaims expired processing rows with no maximum-attempt predicate. Repeated crashes can exceed five attempts indefinitely. The TypeScript limit applies only to completed failed sends.
4. Multiple recipients use anySuccess: one success marks the whole event sent even if other staff sends fail. Full recipient delivery is not guaranteed.
5. Requeue resets attempt_count and error_code, losing that history without an append-only attempt ledger.

## Lease and document separation
FOR UPDATE SKIP LOCKED prevents simultaneous claims of an available row. Processing becomes reclaimable after five minutes. Sent rows cannot ordinarily be settled again, but stale processing ownership is not fenced. Failure settlement leaves processing reclaimable. Backoff is 60 seconds doubled per attempt, capped at one hour; permanent failures dead-letter immediately and completed transient failures dead-letter at five.

Crash model: claim -> provider accepts -> crash before settlement -> five-minute lease expires -> reclaim -> send again. Duplicate notification is possible. No verified provider idempotency exists. At-least-once attempts, not exactly-once delivery; even boundedness is limited by the crash issue above.

Settlement and requeue SQL update notification_outbox only, not student_documents ownership, review/upload status or Drive metadata. Notification failure does not require re-upload or delete documents. This is static evidence, not a staging behavioral test.

## Authorization and scheduling
Existing focused tests exercise signed session guards: anonymous inspection/dispatch denied; student inspection denied; consultant dispatch/retry denied; admin inspection/retry allowed. This is not a complete endpoint-role matrix. Status SELECT excludes student/document identifiers, idempotency keys and provider IDs. Request parameters do not override dispatch configuration.

Baseline c8bffb9 versus current scripts/prepare-deploy.mjs has no diff: cron schedules remain */15 * * * * and 0 */6 * * *. Dispatch requires exact server OUTBOX_DISPATCH_ENABLED === "true" and uses normal dispatcher lifecycle; HTTP data cannot enable cron. Batch defaults to 10, capped at 20 in TypeScript. Scheduled dispatch waits for CISIA synchronization; rejection can prevent dispatch. No production schedules changed.

## Actual staging permissions
Read-only direct PostgreSQL connection checked staging URL against ajzjvsdeqhzbrjmlzexm. notification_outbox: relrowsecurity=true, relforcerowsecurity=false; anon SELECT=false; authenticated UPDATE=false. claim/settle/requeue RPCs: anon EXECUTE=false, authenticated EXECUTE=false, service_role EXECUTE=true. Remaining privilege combinations, PUBLIC ACLs, applied migration equivalence and actual registration payload were not verified. Do not interpret these partial checks as full staging acceptance.

## Verification and remaining work
TypeScript passed. Lint passed with seven pre-existing warnings. Focused tests passed 16/16 including six added cases for provider failures and template validation. Full suite/build were started; completion results and final bundle scan remain pending at report creation. CodeRabbit authentication succeeded; review completion is pending. No clean-review claim is made.

Owner steps: use Lovable to address schema/privacy/lease fencing/attempt history; verify intended deployed WACRM binding and template approval, then complete synthetic staging payload/permission/migration acceptance and final build/bundle scans. No real WACRM calls, WhatsApp messages, Google OAuth/Drive actions, production writes, deployments or production configuration changes were performed. Task 12F.4 was not started.
