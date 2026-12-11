# Task 12F.3.4 — WACRM Render/Public Messages Contract Alignment

Date: 2026-12-12 (Asia/Dhaka). Baseline: 241bd7b687a555be20b9cea8b1cc8635c1e96804, recovery/task-12-wacrm-notification-remediation. Scope: local source/mocked verification; no runtime activation.

## Outcome and deployment evidence

PASS: Owner identifies Render Docker Web Service euro-bangla-wacrm, domain https://wp.alii.uk, repository nurha2u8/euro-bangla-wacrm, main, screenshot deployment3181c7a. Local WACRM remote matches; local main HEAD and fetched origin/main equal3181c7a0482fa36fc2e651fe9a540a4e20f36c9a. git ls-tree confirms src/app/api/v1/messages/route.ts at that exact commit. Critical route/auth/scopes/key/response/send/resolver/template/docs/Docker/Wrangler files match supplied wacrm.zip exactly or after line-ending normalization. ZIP SHA256 d20f46de2a676ca36a0f5d3c2e88c0772542dd556ed43b975ad8e1a14ca8b727. Across674 tracked files:27 byte-exact,630 LF-equivalent,0 content differences,16 absent repository-support paths (including .dockerignore and CI);1 sensitive path excluded unread. Full structured evidence: specs/001-wacrm-outbox-remediation/contract-source-evidence.json. This is not a byte-identical full Git archive claim.

The owner-reported screenshot-to-repository source match is PASS. CURRENT LIVE RENDER REVISION: NOT VERIFIED. Screenshot contents were supplied by the owner as metadata in chat; no fresh Render control-plane/runtime/domain check was made. A matching Wrangler name/entrypoint is alternative packaging metadata, not proof of active Cloudflare hosting. The matched Dockerfile builds Next.js standalone output and starts node server.js on port3000, consistent with Docker Web Service packaging. The older matching-name sibling Worker investigation is superseded for this explicitly owner-identified source.

## Confirmed source contract and adapter

POST https://wp.alii.uk/api/v1/messages. Server-only bearer WACRM_API_KEY; requireApiKey resolves account-scoped hash/active key, key rate limit and messages:send scope before sending. The auth helper tolerates a bare key, but the adapter always sends Authorization: Bearer. Wrong/expired/revoked keys401, absent scope403, rate429 with Retry-After. messages:send also authorizes text/media and is broader than this feature needs.

Adapter uses primary server-side HTTPS, never selects env.WACRM. WACRM_API_URL=https://wp.alii.uk is intended configuration; HTTPS-only origin validation rejects credentials/path/query/fragment. Existing base-url fallback remains compatible. Generated deployment configuration no longer injects WACRM service binding and preserves unrelated services. Existing optional binding support in unrelated seat-alert code was not rewritten; deployment must separately verify those legacy routes' HTTPS compatibility. No deployment/configuration applied.

Outgoing JSON is exactly {to,type:template,template:{name,language}}. Fixed server template and UUID-mapped E.164 recipient are validated; no optional name/params/text/media/attachments/student data/document data/filename/Drive/OAuth values. API key never enters browser output. Redirects fail rather than following another target; fetch AND body are bounded by8-second deadline, including transports ignoring AbortSignal. Trusted test-only fetch injection is server-code-only, not HTTP/environment input. The dispatcher remains hard activation-gated, with truthful wacrm_activation_unverified status; configuration markers cannot enable it.

Acceptance requires HTTP201 and both data.whatsapp_message_id (bounded nonempty visible string) and data.message_id (internal UUID). Arbitrary2xx, malformed body or missing references do not count. Parsed provider/internal references remain ephemeral and never enter local notification history. Provider acceptance is not confirmed WhatsApp handset delivery.

## Errors, uncertainty and idempotency

401/403 stop for auth/scope correction;400/404/422 stop for request/configuration review. Raw errors/body/phones are neither logged nor persisted. 429 parses integer delta-seconds or HTTP-date Retry-After. Delays up to60s can use existing SQL >=60s settlement backoff; longer/absent/invalid delays HOLD without sending earlier than allowed. No truncation to1hour and no invented durable scheduling. Long-delay automatic retry requires separately reviewed not-before schema/RPC support.

502 meta_error is recognized as the source's provider-rejection envelope. Its send core also wraps network uncertainty as meta_error; it is held instead of treated as proven non-acceptance. Timeouts/network errors/invalid success/unexpected server responses likewise return ambiguous=true, permanent=true to stop retries. Existing SQL supports no ambiguous state, so the sanitized error maps to permanent_failure as a REVIEW HOLD, not proof of permanent delivery failure. Ordinary requeue cannot reopen it. Existing accepted recipients are never resent.

BLOCKED: No public request-level idempotency key/reservation exists. Source calls Meta before inserting the local message record. A crash after Meta acceptance/before durable recording can yield duplicate delivery on retry. Worse, current outbox expired send_started recovery still permits reclaim/resend. This task does not silently claim to fix that database crash window. Live activation remains false until reviewed durable reservation/ambiguous crash policy is implemented and verified. No exactly-once claim.

## Contact/conversation effects and preferred narrow capability

resolveConversationByPhone validates international phone/config, resolves account audit owner, finds normalized existing contact or inserts staff phone and phone-as-default name, re-resolves unique violation races. It finds oldest existing account/contact conversation or inserts one with unique-race recovery. Existing legacy duplicates are not evidence of repeated delivery; the resolver aims at a canonical conversation. New conversation schedules conversation.created webhook with conversation/contact IDs before send completion; contact/conversation records can survive failed sends. No student PII is supplied as metadata. Broad-route staff CRM effects require explicit owner acceptance; they are not required by the desired notification flow.

Preferred separate capability: notifications:staff-document scope and POST /api/v1/notifications/staff-document, UUID-only recipient_id/request_id body, approved registry/private configuration projection, fixed exact APPROVED generic template and direct template transport without CRM rows/webhooks. No independently invented recipient allowlist. Prepared design-redesign/wacrm-contract-patch/notification-capability.patch adds pure capability core/mock tests; git apply --check on3181c7a PASS, patch NOT applied. Existing public API is unchanged.

BLOCKED/PROPOSAL: Patch is deliberately not an installed endpoint, new registered scope, durable reservation store or real transport. Its dependencies require a separately reviewed wrapper/store/schema and local durable request UUID/lifecycle integration. Mock reservation is a model, not persistence proof. Atomic unique(account,request), immutable recipient/template binding, in_flight duplicate409, accepted replay201 and ambiguous hold must survive crashes without expiry-to-resend. Cancellation/90-day retention and replay tombstones require coordinated reviewed design. Detailed implementation handoff in patch README; no WACRM worktree file modified.

## Template and owner activation requirements

NOT VERIFIED: Actual key scope/configuration, recipient map, current Meta template approval and runtime. Owner must use WACRM template synchronization/Meta approval evidence to confirm exact account/WABA/name/language and APPROVED status; inspect generic body/header/buttons and prohibit variable student parameters/media. resolveTemplateRow/isMessageTemplate only establish local shape/language, not independent approval. A configured name alone is insufficient.

Before activation owner must confirm fresh Render runtime revision/domain metadata; resolve reservation/narrow-capability/crash gap or explicitly review a bounded alternative; approve/eliminate staff CRM/webhook effects; privately provision least-privilege server secret and exact UUID/E.164 map; verify admin parity and independent retention schedule. Source activation gate requires a separate reviewed change. No secret values requested or printed. No Render environment/Cloudflare secret changes, deployment, production/staging database write, live API/WhatsApp or Google Drive action occurred.

## Verification

| Check | Final result |
|---|---|
| TypeScript: npx tsc --noEmit | PASS, exit0 |
| npm run lint | PASS, exit0, zero errors/seven existing warnings |
| Focused contracts/capability/dispatcher/SQL, --maxWorkers=1 | PASS, exit0,4files/76tests, no skips |
| npm test -- --maxWorkers=2 --reporter=dot | PASS, exit0,47files/477tests, no skips |
| npm run build | PASS, exit0, no deployment |
| Client/server-setting/secret scan | PASS,81client JS,0matches |
| Generated WACRM binding | PASS,0bindings; HTTPS is primary |
| Separate WACRM git apply --check | PASS,exit0; patch not applied |
| Spec Kit analyze/converge | PASS assessment; T036/T037 remain external blockers |
| Two CodeRabbit reviews + local disposition | Completed;3initial minor issues fixed; follow-up0confirmed/3unverified concerns locally hardened and tested |

One intermediate focused run hit the unchanged60-second SQL setup timeout under concurrent build/type/lint/test load, skipping two SQL tests. Final isolated single-worker focused run passes all76 and final full suite passes477 without skips. No assertions or timeout weakened. Follow-up hardening detaches template/recipient snapshots, validates runtime response reference types and asserts request privacy outside sender error catches. Source-level approval/replay/version/calendar and actual SQL uncertainty-hold tests pass. Machine-readable evidence: specs/001-wacrm-outbox-remediation/contract-verification-results.json and contract-bundle-scan.json.

Spec Kit analyze/converge updates spec/clarifications/plan/tasks/analysis/research/data-model/contracts and owner guide. Fifteen FRs/five SCs/four stories mapped; source/Render correction is authoritative over historical absence statements. T036/T037 track remaining HIGH durability/capability and MEDIUM runtime/owner gaps. No global feature-convergence/release-ready claim. Existing reports, adoption/checklists and supabase/.temp remain preserved; no applied migration or accepted staging evidence edited.
