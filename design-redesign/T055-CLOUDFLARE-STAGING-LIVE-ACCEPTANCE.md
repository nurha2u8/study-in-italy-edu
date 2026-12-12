# T055 — Cloudflare staging deployment and first live acceptance

Date: 2026-12-12 (Asia/Dhaka). Owner direction: deployment-first staging; Spec Kit registry task **T056**. Historical T055 GitHub assessment and proposed workflow remain preserved; no workflow was created or dispatched.

## Result and stop boundary

**PARTIAL ACCEPTANCE — BLOCKED.** The isolated Study staging Worker was deployed successfully, and the first live HTTP/browser/synthetic D1 acceptance passed within the limits below. Supabase metadata/outbox/RLS and live Drive acceptance remain blocked. The mandatory production-preservation comparison **FAILED**: an unexpected new Study production deployment appeared during the run. Its source/automation is not attributed. Further remote writes, deployments and pushes are paused. No production rollback was attempted.

Staging: [study-in-italy-edu-staging.nurha2u8.workers.dev](https://study-in-italy-edu-staging.nurha2u8.workers.dev).

| Identity | Verified value |
| --- | --- |
| Study source branch | recovery/local-sync-2026-12-12 |
| Deployed and pushed source commit | bb5c86bf0816d5a79458a4fcd90cb27991453028 |
| Worker | study-in-italy-edu-staging |
| Deployment | cc801c0e-13c8-40c3-b260-6bd602ac2daa |
| Version | de7d0e40-8053-4adc-ba2d-62ab005672fa |
| Deployment time | 2026-12-12 14:07:07.730273 UTC / 20:07:07.730273 Asia/Dhaka |
| Separate D1 name / ID | study-in-italy-edu-staging / 21a82282-8514-4a56-bff9-0525b067be77 |
| Configured Study staging Supabase | ajzjvsdeqhzbrjmlzexm; connection not verified |
| WACRM recovery commit, unchanged | d8ad4cc8851e91cfa79c756edf34aa5ed3af6b63 |
| WACRM main, unchanged | 581e7aef2557409bc9b66d5442f12f521c84a4bb |

The reviewed source and preceding assessment commit 699d2d2a8225e90d40292d1668da14b2d7a32ac4 were pushed normally to the existing Study recovery branch; remote SHA bb5c86b was verified. Neither WACRM nor Study default/main was pushed. This report and its final Spec Kit updates are committed **locally only**, because another recovery push could be unsafe until the unexpected production deployment trigger is understood.

## Isolation and implementation

The staging-only entry, fetch policy, configuration generator, build wrapper and tests are in commit bb5c86b. The generator creates an explicit allowlist configuration at .wrangler/staging/wrangler.json. The deployment used that exact configuration with --no-autoconfig. The generated production configuration was inspected but not deployed by this agent.

Staging has only ASSETS, the new D1 DB, staging configuration variables and an independently generated PORTAL_AUTH_SECRET. The temporary secret file was removed after upload; no secret value is tracked. No production D1/service/provider binding was copied. Cron count is zero; no custom domain was attached. Static assets run through the Worker so staging noindex/no-store headers and CSP apply.

The staging server permits fetch only to the exact Study staging Supabase origin, rejects redirects and denies other origins, including WACRM, Meta and Drive. Staging rejects legacy send/CRM/AI/OAuth/manual-dispatch entry paths; notification and demo seeding flags are false. The browser build removes production Supabase fallback under the staging-only flag. Production runtime behavior is not changed by this staging policy.

GET /__staging/health reports the exact source commit, isolated D1, configured staging project, disabled WhatsApp dispatch, absent Cron and missing service-role key. This confirms configuration, **not a successful Supabase connection**.

## Unexpected Study production change

| Evidence | Before | After |
| --- | --- | --- |
| Production Worker | study-in-italy-edu | study-in-italy-edu |
| Deployment | 94e89a5c-5042-4cb9-9302-243b6ea4ef24 | df213685-bbfe-48a3-b69d-1e82471d2380 |
| Version | 66929c66-f367-428b-8b96-98b7036090d4 | 0ca56bc7-5570-4c05-9953-fa4f46d50f75 |
| Compatibility date | 2026-12-09 | 2026-12-12 |
| WACRM service binding | whatsapp-automations-bot, production | removed |

The new production deployment was created at **2026-12-12 14:09:36.532121 UTC / 20:09:36.532121 Asia/Dhaka**, approximately 149 seconds after the explicit staging deployment. Read-only metadata reports source=wrangler and workers/triggered_by=deployment, with 100% on the new version. These fields do not identify the triggering machine, automation, repository branch or actor session.

The recorded staging command/result targets study-in-italy-edu-staging, configuration .wrangler/staging/wrangler.json and version de7d0e40. This agent issued no production deployment command. Attribution remains **NOT VERIFIED**; do not infer that either the owner, another agent, a connected build or Wrangler caused it. Do not claim production remained unchanged.

Production secret names and Cron snapshots were unchanged. Existing domain mappings and zone routes were unchanged. Legacy WACRM Worker deployment bdec789d-cb94-4859-af2b-052a1a3a88f4 and version 9317e1b6-4f12-479f-bce0-b95dfa0503e3, bindings, secret names and schedules were unchanged. Production D1 size remained 364544 bytes in inventory; this is not proof of row-level immutability. This agent performed no production D1 query or Supabase SQL.

**Required owner-controlled follow-up:** identify the source of the production deployment and review any connected build/branch automation before another push or deployment. No rollback or production configuration repair is authorized or attempted by this report.

## Live HTTP acceptance

All 21 initial GET responses carried X-Study-Environment: staging, noindex/nofollow/noarchive and no-store. Evidence includes sanitized Cloudflare request IDs and status codes.

| Request | Actual HTTP result |
| --- | --- |
| /__staging/health | 200 |
| / | 200 |
| /universities | 200 |
| /universities/bologna | 200 |
| /deadlines | 200 |
| /scholarships | 200 |
| /cents-seat-tracker | 200 |
| /cost-calculator | 200 |
| /login | 200 |
| /student | 302 to staging login |
| /admin | 302 to staging login |
| /api/portal/me | 401 |
| /api/portal/documents | 401 |
| /api/portal/admin/students | 403 |
| /api/portal/admin/notifications/outbox | 401 |
| /api/deadlines | 200 |
| /api/cms/full | 200 |
| /api/cms/config | 200 |
| /api/unknown | 404 |
| /this-route-does-not-exist | 404 |
| /api/seat-alerts/cron | 503, integration intentionally disabled |

Public page success does not prove external deadline/CEnT synchronization: external transport is denied, and static/cached fallback data may render.

Synthetic admin and student identities were created only in the new D1 database. Both actual login requests returned 200; session cookies were Secure, HttpOnly and SameSite. Session acceptance:

| Route | Admin | Student |
| --- | --- | --- |
| /api/portal/me | 200 | 200 |
| /student | 302 to login | 200 |
| /admin | 200 | 302 to login |
| /api/portal/admin/students | 200 | 403 |
| /api/portal/documents | 403 | 503, storage not configured |
| /api/portal/admin/notifications/outbox | 503, admin identity service unavailable | 403 |

Additional checks passed: cross-origin login 403; wrong password 401; forged cookie 401; cross-student upload request 403 before storage; logout 200; unauthenticated upload 401. Disabled seat registration, eligibility lead and manual outbox dispatch POSTs returned 503. No provider request was made through these endpoints.

D1 synthetic create/read/update/delete passed. Exact synthetic staff/student records and generated rate-limit records were removed; final counts were staff=0, student=0, rate-limit=0. A deleted student's former session returned 401. These are D1 authorization/CRUD results, **not Supabase RLS results**.

## Browser and responsive acceptance

Eight routes (home, universities, Bologna detail, deadlines, scholarships, CEnT, calculator and login) were checked at desktop width 1440 and mobile width 390: **16 navigation/viewport checks**, each 200, with no horizontal overflow observed. Initial page-journey runtime exceptions: zero.

Bologna search produced one matching card and opened University of Bologna. The calculator numeric input accepted editing; a full financial-formula audit was not part of this browser check. Invalid login returned 401, displayed an error and remained on login. Valid synthetic session checks were performed by HTTP, not through browser login.

Expected failed-login console output, one aborted server-function request during rapid navigation and a fallback warning were observed; this is not a claim of zero console errors. The initial browser harness waited for /api/portal/login, while the UI uses /api/auth/login; correcting the harness produced the expected 401/error-state pass. No application redeployment was required.

Observed external browser requests were public font/library reads from fonts.googleapis.com, fonts.gstatic.com and unpkg.com. Observed external mutation requests: zero. This is limited to the captured browser journeys, not a blanket historical network claim. Local ignored screenshots remain under .playwright-mcp/; no screenshots or raw browser logs were uploaded.

## Supabase, Drive and WACRM gates

| Area | Status | Evidence / blocker |
| --- | --- | --- |
| Study staging Supabase live CRUD, RLS, RPC and outbox creation/retry/status | BLOCKED | Independently configured SUPABASE_SERVICE_ROLE_KEY absent; verified staging browser publishable key also absent. No earlier exposed credential reused. URL alone is not database identity/connection proof. |
| Dedicated-folder live Google Drive upload | BLOCKED | Independently verified account, test folder and server-only OAuth configuration unavailable. Current staging egress policy also denies Drive; a separately reviewed narrow test configuration is required. No upload or OAuth change occurred. |
| Metadata-only/Drive privacy regression | PASS locally | Mocked workflow coverage is included in the Study suite below; no live upload acceptance claim. |
| WACRM health GET https://wp.alii.uk/api/health | PASS | HTTP 200, status=ok, service=wacrm, database check=ok. |
| WACRM authentication boundary GET /api/v1/me | PASS | 401 without credentials. |
| WACRM GET /api/v1/messages | PASS, method boundary only | 405; no POST or notification request. |
| WACRM deployed source/revision at wp.alii.uk | NOT VERIFIED | Health and server headers do not prove exact deployed source or hosting revision. Cloudflare inventory maps the legacy WACRM Worker to wpp.alii.uk; do not conflate the domains. |
| WACRM migrations 063/064 on isolated remote staging | BLOCKED / NOT VERIFIED | No isolated WACRM remote schema acceptance performed. |
| Notification provider/end-to-end delivery | NOT VERIFIED | Deliberately disabled; no WhatsApp send or provider acceptance attempted. |
| Production preservation | FAIL / BLOCKED | Unexpected Study deployment and removed binding described above. |

Study and WACRM databases remain separate. No WACRM contacts, conversations or messages were copied into Study. Drive remains the intended file destination; Supabase remains metadata/workflow only. This phase does not alter the approved recipient, retry-cycle, pseudonymous retention or notification contract decisions.

## Local checks and review

| Check | Result |
| --- | --- |
| Full Study Vitest suite | 51 files passed, 1 file skipped; 497 tests passed, 2 skipped; exit 0 |
| Dedicated staging policy tests | 5 passed, 0 failed |
| TypeScript --noEmit | PASS, exit 0 |
| Focused client ESLint | PASS |
| Full ESLint | PASS, 0 errors; 7 existing warnings |
| Staging build wrapper / original production build pipeline | PASS, exit 0; exact committed Windows Node/npm child launcher rerun successfully before final evidence commit |
| Staging dry run | PASS; 5439.71 KiB raw / 1036.18 KiB gzip; 232 assets |
| Browser JS/CSS secret scan | Initial 84 files and final rebuilt 82 files; 0 findings in either scan |
| Staged source secret scan | 0 findings before source commit |
| CodeRabbit CLI review | 0 confirmed findings; 2 unverified concerns addressed before deploy |
| WACRM suite this phase | NOT RERUN: WACRM source unchanged |

The two review concerns were static assets bypassing the staging wrapper and a final CSP directive without a semicolon. run_worker_first and an end-of-string CSP regression cover those cases. The complete suite uses the permanent offline test isolation and explicit provider/Drive mocks. The historical incident report remains intact: an earlier task's request reached Meta and returned HTTP 401; no successful provider acceptance was observed, followed by isolation correction and a successful offline rerun. This report does not revise that incident to zero external requests.

The final local build regenerates the existing production-shaped .output/server/wrangler.json and Wrangler auto-detection pointer as build artifacts. Neither was deployed. Future authorized staging deployment must always regenerate/use the separate explicit staging config with --no-autoconfig; no deployment command was run during final report completion.

## Free allowance and usage observations

The owner explicitly confirmed **Workers Free** before resource creation. The credential's subscription query returned 403. API standard=true/default_usage_model=standard is usage-model evidence, not independent plan confirmation.

Initial inventory: 25 Workers, 3 D1 databases, 614400 total D1 bytes; the authorized run added one staging Worker and one D1 database. Expected Worker count is 26; final D1 inventory is 4, with the new database 126976 bytes. Account-wide five Cron triggers were already occupied; none was added or changed. Existing Study production itself had zero Cron.

Read-only adaptive invocation analytics returned 6126 requests for 2026-12-12 00:00:00 through 14:02:26.728 UTC, before deployment. This is an observed partial-day count, not final billing, exact total acceptance traffic, future headroom guarantee or hard spending cap.

Official published Free limits consulted: 100 Workers, 100000 requests/day, 10 ms CPU, 3 MB compressed script, 20000 assets and 5 Cron; D1 10 databases, 500 MB/database and 5 GB/account. The deployment's approximately 1.01 MiB gzip script and 232 assets fit published size/count limits. CPU billing/remaining request and D1 row budgets were not independently established by these inventory checks. No paid plan, subscription, billing control or additional paid service was enabled.

Sources: [Workers limits](https://developers.cloudflare.com/workers/platform/limits/), [D1 limits](https://developers.cloudflare.com/d1/platform/limits/), [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/). The private audit snapshots retain source digests; the companion sanitized JSON records account observations without secrets.

## Preservation, commits and remaining work

The complete original preservation manifest contains 6793 entries. The four explicitly authorized existing task/source paths are tasks.md, plan.md, analysis.md and src/integrations/supabase/client.ts; 6789 other report/skill/temp entries are checked byte-for-byte. Existing pre-task reports, skills, supabase/.temp/ and WACRM wacrm.zip remain untouched. The eight pre-existing Study metadata-only modifications are excluded from staging. Only this new report, its sanitized JSON and append-only task/plan/analysis outcomes belong in the evidence commit.

Source/configuration commit: **bb5c86bf0816d5a79458a4fcd90cb27991453028**, already on the approved recovery branch remotely. This report's local commit is identified by Git history and the final response; it cannot embed its own resulting hash. No final evidence push is attempted. Both indexes must be empty after that local commit, while pre-existing untracked/metadata changes remain preserved.

T056 remains unchecked: successful isolated deployment and first report do not close Supabase/Drive acceptance or the production-preservation failure. Before further authorized execution, resolve production deployment attribution/branch automation; independently provision and verify Study staging credentials and a private Drive test account/folder; review a narrow Drive test egress allowance; then repeat only the blocked acceptance checks. WACRM remote migration and real notification acceptance remain separate gated work.

No remote Supabase SQL/migration, WACRM deployment/main change, production D1 query, Cron configuration change, real WhatsApp send, Drive upload, GitHub workflow creation/dispatch, paid upgrade or production rollback was issued by this agent. The unexpected observed production change is explicitly recorded rather than concealed by that action-scope statement. Stop after this local evidence commit.
