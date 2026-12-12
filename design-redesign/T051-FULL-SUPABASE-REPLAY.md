# T051 — Full Supabase migration replay and platform compatibility

Date: 2026-12-12 (Asia/Dhaka). **BLOCKED — Docker/Podman is unavailable, so full local Supabase replay and pgvector compatibility remain unverified.** The permitted environment-blocker path, source reconciliation, reproducibility guide and available offline verification are complete. Focused native acceptance is not full Supabase acceptance; no local pass authorizes remote migration or production deployment.

## Repository and environment evidence

Starting commits: WACRM `9dd155803c4f6ba7fc21b5c76824e0dc1a7d6bee`, Study `328e99cc0d835afbf90bc53457ceb5ccc83953f1`. Both remain on `codex/task-12f36-remote-staging-acceptance`. Reviewed WACRM T051 evidence commit: **`b0064c12a69405cfdac95b2ede33ebb2ff089ba5`**. No push or history rewrite.

Docker is absent from PATH and standard installation paths; no Docker service/process/engine pipe or configured remote host/context override was found. docker.exe version fails ENOENT. Installed Supabase CLI 3.6.0 status in an exclusive unlinked temp workdir exits 1: Docker not found, Podman also absent. Docker/daemon versions and WSL2 readiness are NOT VERIFIED. No engine install, image pull, stack start, extension install, paid alternative or remote resource was attempted.

WACRM config is minimal TOML, PostgreSQL major 17, and its CI pins CLI 2.113.0. Installed CLI 3.6.0 generates JSONC and defaults commands to local. Local help/status plus init in a fresh temp directory were inspected without changing repository configuration or supabase/.temp. The [local reproducibility guide](../../wacrm/docs/T051-LOCAL-SUPABASE-REPLAY.md) covers the version difference, sanitized unlinked workdir, unique project/ports/volumes, private output, exact-source replay, runner history/no-op, restart persistence and remaining test adapter.

## Full-history and extension gate

The WACRM source contains **62 unique migration files through 064**, with no 050 or 056 file. The [manifest and results](../../wacrm/docs/t051-local-verification.json) record exact file hashes; source-number gaps are not hosted-history evidence. 063/064 hashes match T050 and all migration files remain unchanged. Neither migration was applied to remote Supabase or a real local Supabase stack.

001 requires uuid-ossp. 030 requires vector(1536), HNSW, vector_cosine_ops and cosine distance; 032 revises retrieval authorization. No extension version is pinned. The native runtime lacks vector.control; its uuid-ossp control default is 1.1, which does not establish a Supabase-installed version. The [extension compatibility report](../../wacrm/docs/T051-EXTENSION-COMPATIBILITY.md) explicitly leaves actual versions/namespaces/platform parity NOT VERIFIED.

| Gate | Result |
|---|---|
| Clean complete source replay in isolated local Supabase | BLOCKED — no engine |
| Actual migration history: all 62 files once; no extra/missing version | BLOCKED |
| Real vector/HNSW/type/operator/RPC compatibility | NOT VERIFIED |
| Restart persistence, runner no-op and second clean replay | BLOCKED |
| Full-history catalog/RLS/default/effective grants/RPC checks | BLOCKED |
| 063/064 concurrent/recipient/retention/account acceptance against full history | BLOCKED |
| Separate Study/WACRM full-platform integration | BLOCKED |
| Focused native fallback and mocked Drive regression | PASS within the original baseline limits |

The current T050 harness always creates the reduced native cluster; it is not a Supabase-stack adapter. Full-stack acceptance requires a reviewed test-only adapter for verified owned loopback database/API targets without auth/storage/late-table stubs. Current network guards block unmocked loopback HTTP too; any local HTTP allowance must be narrow, test-only and retain all external/provider denials. Never enable external-network tests to reach local Supabase. No untested adapter was implemented while its engine prerequisite is missing.

063 remains one-time DDL. The native regression deliberately asserts raw second-application rejection/rollback inside a disposable transaction; this is not blind Supabase reapplication. Future runner repeatability means no pending migrations and unchanged actual history, never editing 063 or repairing history. No source schema correction was made.

## Fresh offline verification

| Check | Result |
|---|---|
| WACRM full suite | PASS — 168 files / 1,842 tests; no skips |
| Study full suite | PASS — 51 files / 496 tests; no skips |
| T050 native regression rerun | PASS — 1 file / 26 tests; no skips; reduced baseline only |
| TypeScript | PASS in both repositories |
| WACRM full authored-source lint | PASS — 0 errors, 40 existing warnings; generated .open-next/.wrangler excluded |
| Study lint | PASS — 0 errors, 7 existing warnings |
| Production builds | PASS in both; synthetic private configuration, existing network guard |
| Study local prepare-deploy artifact | PASS; no deployment |
| Final browser bundle scan | PASS — 65 WACRM / 81 Study JS files, 0 matches |
| Source manifest/hash consistency | PASS — 62 unique versions; no applied-history claim |

The native rerun uses PostgreSQL 17.12 on 127.0.0.1, separate WACRM/Study databases and exact 001–029 plus extracted 047/explicit synthetic support, then exact 063/064. All 26 checks pass and owned clusters close. It verifies native permissions/concurrency/fencing/accepted replay/ambiguity/retry/retention/account lifecycle and actual Study transport/WACRM route behavior with **0 provider transmissions**. It does not replay the full 030–062 lineage or use the Supabase platform. See the [WACRM full report](../../wacrm/docs/T051-FULL-REPLAY-REPORT.md).

The full Study suite includes 3 mocked Google Drive workflow cases plus 8 existing document cases. File bytes go only to mocked Google upload endpoints, refresh credentials stay server-side, Supabase receives metadata only, and responses/logs/notifications do not expose file bytes, credentials or Drive identifiers. Generic staff templates carry no document attachment or arbitrary student text. Actual deployed Worker secrets/private Drive ownership and handset delivery remain unverified; provider acceptance is not delivery.

Two initial WACRM build probes failed due to temporary verification-wrapper behavior: stdout diagnostics disrupted TypeScript JSON, then the strict wrapper rejected a blocked Next npm-advisory fetch. The guard prevented transmission. After moving diagnostics to stderr and using installed Next CI behavior with the default security upgrade policy, the final WACRM build exits 0 and records 0 blocked attempts. Study’s final build also records 0. No application/dependency/config change or external-network opt-in. Earlier blocked probes remain documented; they are not claimed as transmitted requests.

## Preservation, scope and remaining work

The new preservation baseline has 6,779 pre-existing files. Hash verification checks **6,776 protected files, 0 unexpected changes**, including existing reports/untracked files, 5,405 skill files and 11 supabase/.temp files. Original byte prefixes of the 3 appended artifacts and all 52 prior task declarations are retained. Only this report, its [verification summary](../specs/001-wacrm-outbox-remediation/t051-local-verification.json), and append-only plan/tasks/analysis changes are staged in Study; WACRM commits only 4 new documentation/evidence files. Both indexes are checked after commits; original unrelated work remains untouched.

Owner T051 is tracked as new unchecked Spec Kit **T053** because historical T051 denotes remote operational acceptance. No old task is renumbered or checked complete. This is scoped source/tooling/documentation reconciliation, not a whole-feature convergence certificate. The complete Supabase, remote identity/configuration and activation gates remain open.

Keep Supabase Free and separate Study ajzjvsdeqhzbrjmlzexm / WACRM production gwazbigafcwvulorfgnm databases. Do not migrate CRM data to Study or apply WACRM lineage there. Google Drive remains private student-document storage; Supabase stores metadata/workflow, never file contents or OAuth refresh tokens. Study’s activation gate stays false. Earlier real Meta401/no observed successful provider acceptance, environment leakage and corrected offline rerun remain unchanged historical findings.

**Immediate blocker:** a working local Linux-container Docker engine eligible for free use. After that, follow the guide and implement/review the local-only test adapter, then actually replay/check extensions/history/persistence and rerun full-platform synthetic acceptance. No paid or hosted substitute is authorized. No remote SQL/resources, production/API changes, deployment, secret/OAuth modification, real WhatsApp message or live Drive upload occurred. Stop after T051.

This Study commit is discoverable with `git log -1 --format=%H -- design-redesign/T051-FULL-SUPABASE-REPLAY.md`; both exact commits appear in the final handoff.
