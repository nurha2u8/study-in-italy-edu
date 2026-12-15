# Task 12F.3.6.1 — Test isolation and final evidence

Date: 2026-12-12 (Asia/Dhaka).

The prepared six-file Study continuation evidence package was inspected, explicitly staged and committed separately as 57bae8df9d71d9f328a5a5328533dd6306aecfe2. No prior protected report, adoption/checklist edit or temporary directory was staged.

## Permanent test-only controls

Both repositories now launch npm test/watch through scripts/run-tests.mjs. It removes inherited provider settings before Vitest starts. Test config, worker execArgv and per-file setup also install network isolation, covering direct Vitest invocation and ordinary Node descendants. The preload forces test mode and setup repeats environment sanitization after environment loading. WACRM reinstalls only explicit synthetic local encryption/signature fixtures.

Default-deny fetch, HTTP/HTTPS, WebSocket, external TCP/TLS and jsdom XMLHttpRequest require explicit mocks. End-of-test counters reject swallowed unexpected requests. Loopback TCP and IPC support local fixtures; loopback HTTP still requires opt-in or mocks. External fixture access requires BOTH TEST_ALLOW_EXTERNAL_NETWORK=1 and an exact TEST_EXTERNAL_HOSTS allowlist; known live providers/production WACRM remain blocked even if listed. Neither flag restores credentials. Normal verification uses no external opt-in.

Eight cross-process regressions in each repository cover inherited settings/production-like flags, late credentials, native HTTP/HTTP2/TLS/socket/WebSocket rejection before DNS, explicit allowlist/opt-in with sentinel transports, mock restoration and child inheritance, IPC/loopback preservation and caught-afterAll failure. Study adds two jsdom XHR/WebSocket regressions and makes the incident-triggering no-credentials test use an explicit rejecting mock. Three standalone external image tests now also require explicit opt-in and load the guard; a separate regression verifies their refusal before any request. No production runtime module or migration changed.

These maintained Node test-entry-point guards prevent accidental requests. They are not an OS sandbox for hostile code, native executables, deliberately discarded NODE_OPTIONS or alternate unreviewed runners. See docs/TEST-NETWORK-ISOLATION.md in each repository.

## Incident record preserved

The initial Task12F.3.6 verification made one observed real Meta request, which returned HTTP 401 using invalid synthetic provider settings. No successful provider acceptance was observed. The cause was WACRM build variables leaking into a Study test that spied on fetch without mocking it. The owned run was stopped; environment clearing and a temporary offline preload produced the successful offline rerun (101 focused / 482 full tests). Original continuation Markdown/JSON and WACRM incident evidence remain byte-identical. This report does not describe that earlier incident as zero external requests.

## Verification

| Check | Study | WACRM |
|---|---|---|
| Full suite after review fixes | PASS: 49 files / 492 tests / no skips; PGlite enabled | PASS: 168 files / 1842 tests / no skips |
| Additional final checks | PASS: standalone-script gate 1 test; seat-alert rerun 36 tests; direct Vitest 44 tests with injected synthetic settings | PASS: encryption/signature/network focused 50 tests |
| TypeScript | PASS, exit 0 including final script-gate test | PASS, exit 0 |
| Whole authored-source ESLint | PASS: 0 errors / 7 existing warnings | PASS: 0 errors / 40 existing warnings |
| Latest changed-source ESLint / JS syntax | PASS | PASS |
| Offline production build | PASS, exit 0 | PASS, exit 0 with synthetic configuration |
| Browser pattern scan | PASS: 81 JS files / 0 matches | PASS: 65 JS files / 0 matches |

Whole-source lint ran before the final review fixes; targeted lint/type/syntax checks cover all later changed files. Full suites were rerun after the native-port/loopback/teardown fixes. The standalone image-script regression was added after full-suite discovery and passed separately. No tests were skipped or weakened. The three no-send seat-alert spies now reject unexpected requests explicitly; the final 36-test file rerun passed.

CodeRabbit completed both reviews: each reported one major and one minor finding. The duplicated numeric-port concern, local IPv4 loopback compatibility and final teardown detection were verified, corrected and covered by regressions. Unverified questions were reconciled against the direct Vitest test, Node >=22.12 engines and the explicit WACRM crypto setup. An initial WACRM fixture typing failure was corrected; final TypeScript passed. No clean follow-up CodeRabbit review is claimed.

All automated verification used synthetic values and default network denial. The counter checks passed, including the intentionally failing nested teardown fixture asserted by its parent test. No unintended Meta/WACRM call was observed in this task. This is test-entry-point evidence, not independent packet capture.

Structured results, log byte counts/SHA256 and evidence scope are recorded in specs/001-wacrm-outbox-remediation/test-isolation-verification.json and WACRM docs/test-isolation-verification.json.

Preservation: all 5,544 files in the start-of-task manifest match their original SHA256. Includes prior reports (including the newly committed continuation report/JSON), custom skills, unrelated adoption/checklist edits, supabase/.temp and the WACRM ZIP. Only explicit task paths are staged. No runtime module, SQL migration, AGENTS.md, lockfile or secret configuration changed.

## Infrastructure and production boundaries

T045–T047 and their T049–T051 follow-ups remain BLOCKED. No isolated WACRM Supabase/Render identifiers were supplied. The later owner details identify excluded production gwazbigafcwvulorfgnm / wp.alii.uk; no secret values from that message were used, stored, printed or passed to tests. No production connection, SQL application, deployment, secret/Cron change, live WACRM/Meta request, WhatsApp message or Drive upload is authorized for this local hardening task. No push or history rewrite.
