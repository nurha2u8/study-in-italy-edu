# Task 12F.3.5 — WACRM Notification Capability

Status: local implementation verified, with the existing WACRM whole-source lint gate still failing; release activation remains blocked. No remote migration, deployment, live WACRM/WhatsApp, Drive or production Cron action.

## Source identity

- Study branch: codex/task-12f35-study-docs; base be819619adc987d9ea9202a39accdcba038be60b. Exact final commit is the commit containing this report.
- WACRM branch: codex/task-12f35-notification-capability; base/owner-reported Render baseline 3181c7a0482fa36fc2e651fe9a540a4e20f36c9a; implementation commit: 493518620620be30336c35fdd946a1b8a88a0452. Current Render revision containing this capability is NOT VERIFIED.
- Previous ZIP/source comparison and handoff patch apply-check passed before implementation. The historical core patch is preserved; new WACRM source supersedes it. Separate repository histories and commits retained.

## Implemented contract

Study Cloudflare server → HTTPS https://wp.alii.uk/api/v1/notifications/staff-document → Render WACRM → existing Meta sendTemplateMessage. No legacy service-binding transport or broad messages endpoint fallback. Dedicated account-scoped notifications:staff-document permission; messages:send alone is insufficient. Existing public API remains compatible.

Exact JSON has category=staff_document_available, permanent lowercase UUIDv4 recipient_id and a 64-lowercase-hex idempotency_key. Reject additional phone/template/text/parameters/media/attachment fields. Body ≤1024 bytes. Bearer key and X-Staff-Registry-Digest header stay server-side. Total WACRM deadline6.5s, provider5s, Study8s; redirects fail closed.

Study key is SHA256('study-staff-notification/v1:'+lowercase random persisted outbox UUID+':'+lowercase recipient UUID), stable across phone changes and every retry/manual cycle. No student/document/Drive identity enters key or request. Accepted responses contain exactly data.outcome=accepted, UUIDv4 reservation_id and bounded visible-ASCII whatsapp_message_id. References are discarded before Study outcome persistence.

| Situation | HTTP / disposition |
|---|---|
| First accepted / accepted replay | 201 / 200, persisted original references |
| Processing, unknown or expired | 409, review hold, no automatic resend |
| Key reused for different recipient/template | 409 idempotency_conflict |
| Permanent explicit rejection | 422 provider_rejected |
| Authentication / missing scope | 401 / 403 |
| Invalid body / ineligible recipient or drift | 400 / 403 |
| Explicit known nonacceptance retry / local rate limit | 429 with bounded Retry-After; durable60s not-before |
| Failure before reservation starts | 503 before_submission_unavailable, safe bounded retry |
| Reservation-store commit uncertainty | 503 unavailable or409 hold; never infer non-submission |

Only structured numeric Meta4xx rejection can prove nonacceptance. Provider429 additionally requires numeric Retry-After≤60s; absent/long/date delay is held, never truncated. Network/timeout/5xx/malformed acceptance are unknown. API responses/history never retain raw provider errors. No exactly-once or handset-delivery claim.

## Recipient identity, privacy and lifecycle

Study private PostgreSQL registry is permanent UUID/person and active-state authority. WACRM server-only STAFF_NOTIFICATION_CONFIG is the sole UUID→strict E.164 resolution, account binding and pinned template configuration. Study holds only WACRM_STAFF_RECIPIENT_IDS. Both support1–20 unique active UUIDs; WACRM requires distinct destinations. Active-set SHA256 digest and Study DB reconciliation fail closed on membership drift. Person/phone correspondence still requires private owner review; a digest cannot prove real-world identity.

Same-person phone changes preserve UUID and all acceptance; replacement requires new UUID plus explicit old deactivation. Old event snapshots never gain recipients automatically. No contacts, conversations, CRM messages or conversation-created webhooks are created by this route. The pinned APPROVED template must have an exact generic body digest, no variables, header/media/footer/buttons. Meta approval/WABA/current recipient mapping remain owner evidence.

Study accepted recipients remain terminal; existing lease fencing, atomic five-claim budget per manual cycle, append-only cycles, quarantine and immediate deletion/90-day expiry behavior are preserved. No new Study migration.

## Durable store and migration safety

WACRM063 creates private RLS-enabled reservations, append-only attempts, aggregate cleanup audit and service-role-only SECURITY DEFINER RPCs with empty search_path. Unique(account_id,request_key), immutable recipient/digest/template binding, persisted processing before provider call, token-fenced settlement. Direct PUBLIC/anon/authenticated/service_role table and sequence access revoked. Native PostgreSQL tests check effective roles and actual concurrent connections; remote owners/default ACLs remain unverified.

After a crash following Meta acceptance but before settlement, processing ages to unknown after30s and cannot automatically resend. Stale tokens cannot settle. A late reservation response after the HTTP deadline can settle retryable only when the handler proves send never began; the Study uncertainty hold still requires explicit reconciliation. Availability is deliberately sacrificed when non-submission cannot be proven.

Known retryable rejection can start a new token/attempt only after the stored60s not-before. WACRM history never resets; Study owns five attempts per authorized cycle. Accepted/unknown/rejected keys cannot be reopened through this API.

Bounded concurrent cleanup purges attempts and recipient/provider linkage after90days from WACRM creation, randomizes recipient digest, keeps a permanent expired opaque replay tombstone, and writes only random batch ID/time/count audit. It never makes a key reusable. This independent maximum retention does not replace Study's first-student-or-document-deletion clock, immediate unlink/cancel and90day purge. WACRM has no student/deletion mapping; synchronous in-flight provider work cannot be recalled. Permanent opaque-tombstone policy and actual cleanup scheduling require review before activation. No legal-retention exception approved.

WACRM064 preserves the existing redeem_invitation implementation and adds the reservation ledger to its existing account-switch data guard, protecting ledger account ownership. No applied migration was edited. Local harness compiles both migrations; existing membership/migration regressions pass. Remote invitation/schema compatibility must be reconciled before application.

No backfill into the new empty WACRM store. Study legacy uncertain membership remains quarantined; proven acceptance remains terminal. Never infer history from today's staff registry. Before remote application independently review target, existing history, accounts/profile/template/config definitions, owners/default ACLs and exact063/064 SQL; separate authorization required. Pre-COMMIT failure rolls back; post-commit rollback means disabling new route/Study gate and a reviewed forward correction while retaining ledger/history. Never drop/reset/recycle reservations.

## Verification

| Check | Study | WACRM |
|---|---|---|
| TypeScript | PASS exit0 | PASS exit0 |
| Focused tests | PASS exit0:3files/65tests | PASS exit0:8files/120tests |
| Full suites | PASS exit0:47files/482tests, no skips/unhandled errors | PASS exit0:167files/1834tests, no skips |
| Database behavior | PASS: actual local PGlite SQL + mocked API workflow,2tests | PASS exit0: native PostgreSQL, independent sessions,063/064, roles/owners/search_path/RLS/concurrency/crash/retention |
| ESLint | PASS exit0:0errors/7existing warnings | Changed10JS/TS files PASS exit0; whole authored source FAIL exit1: baseline prefer-const error +40warnings |
| Production builds | PASS exit0 | PASS exit0; synthetic CI environment |
| Browser/server-setting/credential-pattern scans | PASS:81JS/0matches; no generated WACRM binding | PASS:65JS/0matches |
| Task-source secret/payload privacy checks | PASS: no unexpected credentials; exact3-field body; no student/document/Drive metadata | PASS: dedicated request schema, fixed parameter-free template, no CRM side effects,0notification-source logging calls |

The failing WACRM whole-source lint declaration is unchanged at baseline3181c7a in src/app/api/inbox/templates/route.ts:216. It remains a repository acceptance gate (T043); targeted lint is not a substitute. Two CodeRabbit reviews completed and local regressions/manual review cover the fixes. Resource/superseded intermediate runs: unfiltered lint entered generated deployment output and was stopped;768MB Next build OOM was superseded by1536MB PASS; earlier Study tests exposed deadline preparation errors, fixed and superseded by the fresh passing focused/full runs. No failed/interrupted check is presented as PASS.


The registry digest is computed inside the immediately attached deadline race; this bounds preparation as well as HTTP/body reading. A dedicated regression makes hashing never resolve and proves the function returns an ambiguity-safe timeout without calling fetch. Earlier runs that exposed unhandled deadline rejections are superseded only by final fresh passing runs.

## Review and Spec Kit

Two WACRM CodeRabbit reviews completed. Actionable syntax, deadline/late-reservation, failed-settlement, strict media type, abort propagation, readiness503, retention-index and native-test-cleanup findings were addressed. Unverified concerns were checked against actual service-role client source, provider tests, immutable configuration snapshot, conservative unknown handling and local SQL privileges. No claim of globally clean external systems.

Read-only Spec Kit analysis checked15FRs,5SCs,4stories,7constitution principles, core artifacts and canonical constrained fields against current source. Artifact maintenance records the corrected contract and supersedes historical Worker/broad-route/proposed-core assumptions. Converge appended T041/T042 for remaining remote schema/retention operations and owner activation evidence, plus T043 for the unchanged baseline whole-source lint gate. T039 local implementation is completed; T036 remote acceptance remains partial, T037/T040 blocked. No constitution weakening.

## Owner-only activation gates

1. Separately authorize and reconcile the WACRM remote target/history/owners/default ACLs; review/apply063/064 and repeat permission/concurrency/cleanup/account tests.
2. Review permanent tombstones, deletion/cancellation limits and bounded cleanup scheduling.
3. Privately provision the exact UUID/person/destination projection, generic approved template/digest and dedicated least-privilege key. Verify existing admin identity/scheduler parity. No secret values in reports/Git/browser.
4. Separately deploy and verify Render service/domain/revision metadata against the WACRM implementation commit; source tests do not prove the running revision.
5. Review Study's hard activation gate separately. WACRM_DELIVERY_ACTIVATION_REVIEWED remains false; config markers cannot bypass it. Live delivery tests, deployments, secrets and production changes require separate owner approval.

Preservation: all24 baseline protected Study paths remain byte-identical (including14 existing report/evidence files, adoption/checklists and both supabase/.temp files). The12 original reports are included in that set. Existing skills were not edited. WACRM wacrm.zip SHA256 remains d20f46de2a676ca36a0f5d3c2e88c0772542dd556ed43b975ad8e1a14ca8b727. Only explicit task paths are staged; protected reports, checklists/adoption, temp state and ZIP are excluded. No reset/clean/stash/force-push/history rewrite. No push performed.
