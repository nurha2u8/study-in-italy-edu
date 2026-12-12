# Feature Specification: WACRM Outbox Reliability, Privacy & Delivery Guarantees

Created: 2026-12-12 | Status: Local implementation authorized; staging application gated | Feature: 001-wacrm-outbox-remediation

Working branch: recovery/task-12-wacrm-notification-remediation (retained intentionally).

Input: Task 12F.3.2, accepted Option A decisions and latest Autonomous Spec-Driven Execution Policy.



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

- FR-003: Atomically snapshot required private registry UUIDs at event creation and preserve monotonic acceptance; retries target only unresolved retryable recipients.

- FR-004: Parent accepted/sent requires every snapshot recipient accepted. Permanent unresolved failures dead-letter visibly.

- FR-005: Append claim, expiry, recipient outcome, settlement and attributed manual requeue audit history; ordinary operations cannot edit/delete history.

- FR-006: Generic notification JSON excludes all student/document/Drive data. Opaque event keys contain no Drive IDs; preserve idempotent registration and justified private relationships.

- FR-007: Restrict outbox/ledger/RPC access server-side; validate role guards, grants, owners, RLS and effective privileges, including PUBLIC.

- FR-008: Verify the owner-identified Render service/repository/deployment commit against source and ZIP; use server-only HTTPS. Source match is separate from current runtime evidence; never infer hosting from Wrangler names or sibling repository names. No live WACRM calls.

- FR-009: Reviewed forward-only staging migration only after rotation confirmation and target revalidation. No production, deployment, secret changes, OAuth or Drive actions.

- FR-010: Preserve existing registration return behavior and document status separation; coordinated incompatible RPC cutover fails closed.



## Clarifications — 2026-12-12

Existing user decisions resolve scope: Codex only integration installed; Antigravity consumes shared artifacts. Five attempts means per explicitly authorized manual cycle, plus preserved lifetime counter. 'sent' means provider acceptance, never confirmed delivery. Credential rotation blocks staging access/application, not authorized local implementation. Recipient configuration changes must never silently change frozen requirements. Legacy uncertain acceptance is quarantined for owner review. Audit retention is owner-selected: immediate unlink/cancel and 90-day pseudonymous history; see clarifications.md.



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

| FR-008 | Owner-reported Render revision matches repository/ZIP route/auth contract; current runtime and activation gates remain independently tracked. No assumed Worker binding or live request. |

| FR-009 | Execution gate records approved exact migration, rotated credentials confirmation and staging identity; no production connection or deploy. |

| FR-010 | Concurrent registration returns one document/event; notification failure leaves ownership, Drive fields, upload/review status unchanged; old calls fail closed during cutover. |



### Session 2026-12-12

- Q: How should each staff recipient have a stable private identity? → A: Owner selected Option A: private server-controlled registry with permanent random UUIDs independent of phone numbers, event-time snapshots and explicit audited changes only.



- FR-011: Each recipient has a permanent random UUID and private active/inactive registry state. Actual phones stay in server secret configuration mapped by UUID. Same-person phone changes preserve UUID/outcomes; replacement creates a new UUID and deactivates old. Historical membership remains original; no silent additions or accepted resends. Snapshot required UUIDs atomically with event creation. Any pending-event membership amendment is explicit, authorized and audited. Retry/requeue preserves accepted outcomes and targets eligible unaccepted recipients only.

- FR-011 acceptance: test phone update retains identity/history, replacement has distinct UUID, old events retain original UUIDs, creation rollback leaves no partial snapshot, and unauthorized/unaudited membership edits fail.


## Owner retention decision — 2026-12-12
Retain minimal pseudonymous history for 90 days from the FIRST associated student OR document deletion, including soft or hard deletion. Immediately remove direct references and sensitive metadata, cancel delivery, invalidate lease and block dispatch/retry/manual requeue/snapshot amendment. Later deletions cannot extend the deadline. Keep only stable recipient UUID, attempt timestamps, attempt number/retry cycle, outcome and sanitized error code. Opaque grouping and expiry controls must have no surviving student/document mapping. No phones, student/document identifiers, filenames, Drive IDs/URLs/content, provider IDs, actor references or arbitrary metadata in retained history.
Automatically purge attempt history and recipient outcomes at expiry through bounded locked batches; repeated/concurrent cleanup is idempotent and cannot reset expiry. Cleanup audit uses nonidentifying aggregate batch counts, never event/recipient IDs. Preserve unrelated aggregate metrics only if they identify neither student nor recipient. No legal exception approved; any exception must be explicitly documented and separately reviewed, never silently extend retention.
Cancellation and outcome operations serialize on the same event lock. Already in-flight provider requests cannot be recalled; no new send or retry may begin after cancellation is observed. Synthetic tests must cover immediate unlink, cancellation, stale calls, 90-day boundaries, repeated/concurrent purge and post-deletion dispatch/requeue denial. Implementation authorization is governed by the later execution policy below.

- Q: How long should notification attempt history remain after student/document deletion? → A: Owner selected 90 days from whichever deletion happens first, with immediate unlinking/cancellation, minimal pseudonymous history and automatic purge.
- FR-012: Enforce the owner retention decision above. Acceptance: synthetic soft/hard deletion atomically unlinks/cancels; no dispatch/requeue succeeds; at expiry all related history/outcomes are purged, repeated/concurrent cleanup safe and no identifying audit retained.

## Owner-selected manual retry cycles — 2026-12-12
Each new notification has at most five automatic claims. Each explicitly authorized manual requeue starts a new cycle with five fresh automatic attempts; abandoned/crashed claims consume budget. Preserve all previous cycles and lifetime attempts, and never resend accepted recipients in any cycle. Retry only eligible unaccepted recipients. Requeue requires authenticated authorized active admin, trusted server-supplied actor, database-recorded timestamp and mandatory non-sensitive reason. Deleted/cancelled events are permanently ineligible. PostgreSQL atomically enforces cycle/budget/state transitions under the same event lock used by claim/cancellation, so concurrent requests cannot create duplicate cycles or lose attempts. Complete operational history remains subject to immediate deletion redaction and the approved 90-day pseudonymous purge policy, not indefinite retention.

- Q: Should an authorized manual requeue grant a new five-attempt budget while preserving previous history and accepted outcomes? → A: Owner selected Option A: each authorized manual requeue starts a new five-attempt automatic cycle; preserve history and acceptance, require timestamp/admin/reason, reject cancelled/deleted events and duplicate requeues atomically.
- FR-013: Enforce owner-selected manual cycles above. Acceptance: multiple exhausted cycles each admit no sixth automatic claim; lifetime count equals all claims; accepted A never resends when retrying B; duplicated/replayed or racing requeues yield only one new cycle for the same request/expected cycle; unauthorized/missing-reason/deleted/cancelled requests make no changes. Retention deletion redaction and expiry still apply.


## Approved legacy quarantine and execution policy — 2026-12-12
Uncertain legacy events enter dedicated `quarantined` state. Never infer historical membership from today's registry, never automatically claim/retry/requeue quarantine, and never assume unknown delivery succeeded or failed. Proven accepted UUID outcomes remain terminal across assignments and cycles. Active authorized admin must review reliable evidence and explicitly assign eligible UUIDs with actor, database timestamp, non-sensitive evidence reference and before/after assignment audit. A SEPARATE explicit retry authorization with reason and expected revision is required; assignment alone cannot release quarantine. Without reliable complete assignment the event stays quarantined. Deleted/cancelled events reject assignment, retry and requeue permanently. All audit metadata is immediately redacted on deletion and pseudonymous history expires after 90 days. Test unknown membership, accepted preservation, automatic denial, audited assignment, separate authorization and deletion rejection.
The later Autonomous Spec-Driven Execution Policy authorizes local code, migration authoring and tests, superseding earlier planning-only statements. No staging access until safe rotation confirmation; no staging migration application before exact SQL review and target revalidation. No production, live WACRM, WhatsApp or Drive actions. Remaining routine decisions are agent-owned and documented. Permanent recipient failures stay closed under ordinary requeue; explicit evidence-backed eligibility review is required to reopen them. `sent` means provider acceptance only; delivery confirmation and provider idempotency remain unverified.

- FR-014: Enforce approved legacy quarantine, audited evidence-backed assignment, separate retry authorization and permanent cancellation. Acceptance: synthetic unknown/proven acceptance/assignment/retry/deletion tests.

## Task 12F.3.3 operational acceptance scope
Latest owner request extends the existing FR-003/005/007/008/009/011/012 requirements to application readiness: strict duplicate-safe secret UUID mapping, exact active registry reconciliation before claims, current signed-actor D1/Supabase active-admin parity, retention scheduling isolated from delivery faults, secure owner provisioning guide and a dedicated synthetic SQL/application/mock-WACRM workflow. Do not infer API support from another repository; an unverified/incompatible configured service keeps default dispatch blocked. Synthetic tests may inject transport from trusted server test code only; no HTTP/env bypass. Preserve original event membership and accepted outcomes. No production configuration/deployment/secret/cron/OAuth/Drive or live messaging action. Actual staged deployment identity, real recipient provisioning and activation remain explicit owner gates.


## Task 12F.3.4 — corrected Render/public API evidence (2026-12-12)
This dated section supersedes earlier endpoint-absence, binding-only and “never infer ../wacrm” findings for the notification integration. The owner now explicitly identifies C:/Users/Asus/Music/wacrm as the source of Render Docker service euro-bangla-wacrm, repository nurha2u8/euro-bangla-wacrm, main, https://wp.alii.uk. Local HEAD and fetched origin/main are 3181c7a0482fa36fc2e651fe9a540a4e20f36c9a, matching the owner-reported screenshot commit. The 12 critical contract/hosting files match the ZIP exactly or after CRLF-to-LF normalization. Across 674 tracked paths, 27 exact + 630 LF-equivalent, zero differing, 16 absent repository-support paths (including .dockerignore and CI), one sensitive path intentionally excluded. See contract-source-evidence.json. Screenshot-to-source revision match: PASS. CURRENT LIVE RENDER REVISION: NOT VERIFIED; no Render control-plane/current-version or live API call was performed. Wrangler naming is alternative packaging metadata, not evidence of active Cloudflare hosting.

The confirmed route is POST /api/v1/messages, bearer account-scoped API key, messages:send scope. requireApiKey checks key shape/hash, active/revoked/expiry lookup, per-key rate limit, then scope; the route validates message shape before resolving the account's staff contact/conversation. Payload is exactly to, type=template, template.name and template.language, selected from fixed server configuration. Never pass optional name, parameters, text, media, attachment, student/document/Drive/OAuth values. Request-level idempotency is neither documented nor implemented. HTTP201 must include both nonempty bounded data.whatsapp_message_id (provider reference) and UUID data.message_id (WACRM internal reference). Neither reference is persisted in local recipient history. Acceptance is not handset delivery.

Production transport source now uses server-side HTTPS to WACRM_API_URL=https://wp.alii.uk, server-only WACRM_API_KEY, fixed template/language and existing private UUID/E.164 mapping. It ignores optional legacy WACRM binding; prepare-deploy.mjs no longer injects that binding. No public/browser credential or HTTP/env test bypass. Redirects fail closed. WACRM_DELIVERY_ACTIVATION_REVIEWED remains false: correct source evidence does not authorize live activation. No secret/configuration/deployment changes made.

401/403 are terminal authentication/scope holds; 400/404/422 are terminal request/configuration holds. 429 parses delta-seconds or HTTP-date Retry-After: <=60 seconds is retryable because existing PostgreSQL settlement schedules >=60 seconds from settlement; longer, absent or malformed delays stop automatic retries (never truncate a requested delay). A future reviewed durable not-before field is needed for long-delay automatic resumption. HTTP201 missing/invalid references, other success statuses, network/timeouts and unexpected server errors are ambiguous and stop automatic retry. 502 meta_error is identified as the provider-rejection envelope, but send-message wraps transport exceptions too, so it remains a hold rather than proof Meta did not accept. Raw errors/bodies/phones are not logged or stored.

Current SQL lacks an ambiguous recipient state. The adapter safely maps observed uncertainty to existing permanent_failure with a sanitized uncertainty error code; ordinary requeue cannot reopen it. This is a REVIEW HOLD, not a statement of permanent non-delivery. The process-crash window after send_started/Meta acceptance and before durable outcome remains unresolved: existing abandoned-claim recovery can resend. No exactly-once claim and no activation until reviewed reservation/crash policy resolves this gap. Existing accepted outcomes remain terminal across cycles.

resolveConversationByPhone creates contacts with staff phone as fallback name (no student metadata), reuses account-scoped normalized-phone contacts, retries unique-key races, and resolves oldest conversation with duplicate/race handling. A newly created conversation schedules conversation.created with conversation/contact IDs before send completion; therefore even failed sends can leave CRM rows/webhook side effects. Do not assume transaction rollback or universal webhook exactly-once behavior. Staff-only CRM records are a possible broad-route consequence requiring owner acceptance; the preferred narrow capability avoids these records entirely.

messages:send also permits text/media: it is broader than notification-only authority. Separate proposed patch design uses notifications:staff-document and POST /api/v1/notifications/staff-document, exact {recipient_id,request_id} UUIDv4 body, existing account-scoped recipient registry/private secret projection, fixed APPROVED template and no caller phone/text/media/name/template. See design-redesign/wacrm-contract-patch/. Its tested capability core is NOT an installed endpoint or durable reservation implementation. The existing public API remains unchanged. A separate reviewed WACRM reservation-store/schema adapter and direct template transport are prerequisites; do not substitute an in-memory ledger in production or invent a second recipient allowlist.

Owner must use WACRM Settings template synchronization/Meta template status evidence to verify the exact account/WABA/name/language, APPROVED status and generic body/header/buttons with no student parameters or media. resolveTemplateRow checks row shape/language resolution, not independent Meta approval; configuring a name is insufficient. No live template status was queried.

FR-015: Align the generic notification adapter with the confirmed Render messages-v1 source contract and require strict HTTP201/two-reference acceptance, sanitized auth/config errors, safe Retry-After handling and uncertainty holds. Keep deployment/source provenance distinct from current runtime proof and activation. Acceptance: mocked transport/status/error/timeout/retry/privacy/accepted-recipient cases pass; live delivery stays disabled. Task T034.


## Task12F.3.5 — implemented source boundary (2026-12-12)
WACRM source now implements POST /api/v1/notifications/staff-document with notifications:staff-document scope, exact {category:staff_document_available,recipient_id:UUIDv4,idempotency_key:64hex} body and X-Staff-Registry-Digest header. Generic messages:send does not authorize it. Server-only WACRM STAFF_NOTIFICATION_CONFIG is the sole UUID-to-E.164 mapping and fixed template name/language/body digest. Study WACRM_STAFF_RECIPIENT_IDS is an ID-only mirror reconciled against active PostgreSQL registry, digest checked at WACRM. No arbitrary phone/template/text/media. Existing Meta sendTemplateMessage reused, with optional signal; no contact/conversation/webhook writes.
Study key SHA256(domain + random persisted outbox UUID + recipient UUID) is stable across retry cycles and phone changes, no new Study column or migration. Narrow adapter HTTPS only, exact201(first)/200(replay) accepted envelope validated;409/network/timeout hold, accepted recipients remain terminal. Hard activation gate stays false. No live request/deployment/schema change in Study.
WACRM forward migration063 is LOCAL-ONLY: private RLS reservation PK(account_id,request_key), immutable recipient/template binding, token-fenced processing-before-submit, accepted reference, unknown/rejected/retryable/expired states, append-only timestamp/ordinal/outcome history. Stale processing >30s becomes unknown, never resend. Explicit Meta429 with numeric delay<=60 permits retry after durable60seconds; missing/long delay holds,5xx/network unknown. Study enforces five claims per manual cycle; WACRM does not reset history or impose lifetime cap that would negate approved manual cycles.
WACRM90days-from-creation cleanup purges history and recipient/provider linkage, randomizes recipient digest, leaves permanent non-replayable expired opaque tombstone. Bounded concurrent cleanup and aggregate-only audit. This is independent of existing Study immediate deletion unlink/90days-from-first-deletion policy; it does not extend retention. Cross-service cancellation cannot recall an in-flight provider request. No legal retention exception. Permanent tombstone policy, cleanup schedule and remote schema/ACL history require owner activation review.
Canonical actual source: WACRM src/lib/notifications/{staff-document,config}.ts and supabase/migrations/063_staff_notification_reservations.sql; Study src/lib/wacrm-notifications.ts and wacrm-message-contract.ts. Exact contract/lifecycle/migration/rollback documented in WACRM docs/STAFF-NOTIFICATION-API.md. No exactly-once claim; Meta provider-level idempotency unproven. Current Render revision, newly applied production schema/config/keys, admin parity and scheduler NOT VERIFIED. T036 local source implemented subject final tests; T037 owner-only activation remains BLOCKED, not falsely completed.


Task12F.3.5 final reconciliation: The dedicated capability supersedes the earlier messages-v1 transport portion of FR-015 for this source release. New dispatch uses only the UUID/category/opaque-key request and exact accepted/replay envelope. A generic messages:send key alone is insufficient. No fallback to the broad route is allowed. Requirements FR-001–014 and the approved retention/manual-cycle/quarantine decisions remain in force.


## T045–T048 continuation — isolated staging execution scope

The owner's continuation explicitly authorizes migrations063/064 and implementation deployment to a dedicated isolated WACRM Supabase/Render staging pair after independent target verification and review of its source branch and secure configuration. This dated authority supersedes previous blanket no-deployment wording only for that verified Render staging service; production boundaries remain unchanged. Dedicated staging identifiers/configuration will be supplied separately and are currently absent. Never use gwazbigafcwvulorfgnm, euro-bangla-wacrm/wp.alii.uk or Study staging as the missing WACRM target. No automatic billable provisioning. No routine design reapproval is needed for the already approved UUID/retention/cycle/quarantine/acceptance decisions.

T045 acceptance requires actual target identity, schema/history/privilege reconciliation and verified staging application; T046 requires synthetic integration against its real durable store with provider responses mocked and external messaging blocked; T047 requires reviewed staging source/configuration, authorized staging deployment, independent runtime revision evidence and cleanup/account/admin readiness; T048 permits the separate safe baseline lint correction. No real WhatsApp send, production deployment/database/secret/Cron change or real Drive document is authorized. Local tests cannot complete remote acceptance. Keep the Study hard delivery gate false while those gates remain open.


## T049 — separate databases and staging selection decision (2026-12-12)

Permanent architecture: Study ajzjvsdeqhzbrjmlzexm owns Student Portal/document metadata, notification outbox, recipient UUID registry, delivery attempts/retry cycles and deletion/90-day retention lifecycle. WACRM production gwazbigafcwvulorfgnm owns existing CRM contacts/conversations/messages/provider IDs and its own notification idempotency reservations/submission/ambiguity history. Keep both databases; communicate through the authenticated HTTPS notification-only API. Migrations063/064 belong exclusively to WACRM's lineage. No CRM data migration into Study, consolidation, replacement of WACRM's database, production-as-staging or Study-as-WACRM-staging substitution.

Evaluate persistent Supabase Branching under WACRM first. Prefer an isolated data-less persistent branch only after current entitlement, creation permission, isolation, affordability and explicit owner resource approval are established. If unavailable or unsuitable, document the reason and use an owner-provisioned separate WACRM staging project. Unknown entitlement is not unavailability and authorizes neither option. The prior CLI3.6.0 WACRM-parent branch list succeeded with zero branches; this is not creation-permission evidence. Account-specific plan/Branching entitlement/permission/budget: **BLOCKED — OWNER VERIFICATION REQUIRED**.

Acceptance requires a distinct staging project reference and database/API credentials, reviewed actual migration history, inherited Edge Functions/configuration/secrets/integrations, storage/data isolation and billing/lifetime controls. Branches are data-less by default; inheritance and migration seeds still require review. Dashboard branches use parent migration history, GitHub-connected branches use repository migrations; neither implies source-equivalent actual schema. Separate Render staging identity remains unverified. Neither063 nor064 may be remotely applied until isolated WACRM staging is provisioned/verified and its pre-migration gates pass.

Current scope is documentation/local verification only: no creation, remote SQL, migration dry-run/application, deployment, secret change, data transfer or messaging request. No Computer Use or URL-restriction bypass. Existing privacy, provider-acceptance, test-isolation and production boundaries remain binding. T049's documentation deliverables do not complete its broader remote acceptance; T045–T047/T049–T051 remain blocked. See [T049 verification report](../../design-redesign/T049-WACRM-STAGING-PROVISIONING-VERIFICATION.md) and WACRM docs/T049-STAGING-PROVISIONING-DECISION.md plus docs/checklists/WACRM-063-064-STAGING-ACCEPTANCE.md. This section supersedes only earlier separate-project-first provisioning assumptions and any execution scope for this T049 turn.


## Owner Task T050 — free local acceptance scope (2026-12-12)
The owner elects Supabase Free with no Pro upgrade, paid Branching, paid Render staging or new recurring cost. Current execution is disposable local acceptance only. Study and WACRM keep their separate remote databases; WACRM063/064 never belong to Study lineage. No remote SQL, provisioning, deployment, provider call, Drive upload or secret/OAuth modification is authorized. This scoped decision supersedes the prior branch-first execution order without rewriting historical findings.

Local source acceptance covers FR-001/003/004/006/007/008/009/011/012/015 and SC-001..005 through exact063/064 native SQL tests, actual Study adapter/WACRM route with provider mocks, separate local database state and metadata-only private Google Drive tests. Local tests do not establish hosted history, PostgREST/Auth/Storage parity, deployed revision, actual account credentials, remote staging or activation. Provider acceptance is never handset delivery. Student files stay in the owner's private Drive; Supabase stores metadata/workflow only, refresh tokens remain server-side Worker secrets, and notifications contain no documents/Drive links.
