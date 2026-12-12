# T051 follow-up — free Windows local Supabase readiness

Date: 2026-12-12, Asia/Dhaka. **BLOCKED — current local OS/memory/virtualization prerequisites; no runtime installed.** This new report supplements [the original T051 report](T051-FULL-SUPABASE-REPLAY.md) without changing it. Owner T051 full-platform work remains tracked by **unchecked T053**. The registry has 53 unique task declarations through T053; no new ID is assigned and the existing remote operational T051 remains unchanged.

## Fresh preflight and result

Study starts at `8edb43a1439b9bee51ab45d46cc08ec6b6c25785`; WACRM at `b0064c12a69405cfdac95b2ede33ebb2ff089ba5`, both on `codex/task-12f36-remote-staging-acceptance`, with empty indexes and existing reviewer edits/untracked reports/temp/ZIP preserved. Origins are the existing separate Study/WACRM GitHub repositories; no fetch/push/history rewrite.

| Item | Fresh observation |
|---|---|
| Windows | **Windows 10 Pro 1909, 10.0.18363 / build 18363.2274**, x64 |
| CPU / RAM | Intel i3-4030U, 2 cores / 4 logical processors; **3.89 GiB physical**, 2.03 GiB available at capture |
| Disk | C: **18.86 GiB free** of 237.28; E: **99.63 GiB free** of 238.47 |
| Virtualization | HypervisorPresent=True but firmware/SLAT/VM-monitor flags=False; actual VM readiness **NOT VERIFIED**, not a definitive BIOS diagnosis |
| Windows features | WSL and VirtualMachinePlatform enabled; HypervisorPlatform and inspected Hyper-V components disabled; no changes made |
| WSL | Inbox binary 10.0.18362.1049; --version/--status unsupported; --list --verbose says no distributions; old update registration 5.10.16 and default version 2 do not prove launch readiness |
| Privileges / services | Non-elevated; LxssManager running, vmcompute stopped. No elevation, service/feature/OS/firmware changes or restart |
| Runtime tooling | Docker/Podman/Rancher absent from inspected PATH/registry/standard paths/services/processes/pipes; Chocolatey present, WinGet absent |

Preferred Podman is free under [Apache-2.0](https://github.com/podman-desktop/podman-desktop/blob/main/LICENSE), but its [Windows requirements](https://podman-desktop.io/docs/installation/windows-install) include build 19043+ or Windows 11 and 6 GB RAM for its VM. Current OS and total RAM fail those prerequisites. [Docker](https://docs.docker.com/desktop/setup/install/windows-install/) also requires a newer OS, modern WSL and 8 GB RAM; applicable [free-use eligibility](https://docs.docker.com/subscription-billing/desktop-license/) is unverified. Current [Rancher requirements](https://docs.rancherdesktop.io/getting-started/installation/) specify updated Windows 11/Server 2025 and installed WSL, with 8 GB / 4 CPU recommended. Neither is a safe installation shortcut. Supabase [supports Docker-compatible alternatives](https://supabase.com/docs/guides/local-development/cli/getting-started), including Podman; its [experimental native runtime excludes Windows](https://supabase.com/docs/guides/local-development/docker-and-native-runtimes).

## Exact CLI checks and evidence

WACRM's workflow pins **2.113.0**; Study's package range ^3.6.0 resolves/locks/installs **3.6.0** and its workflow asserts that exact version. An official WACRM 2.113.0 release archive was downloaded into a private temporary directory, checked against its published versioned SHA256 before execution and extracted there only. Both bundled executables report 2.113.0, exit 0; four pinned local-command help checks exit 0. Installed Study binary reports 3.6.0, exit 0. No global/repository CLI, dependency or lockfile changed.

Exact copies of the original TOML files were probed in two fresh, unlinked, migration-free temp directories with a minimal environment excluding inherited credentials and remote engine/proxy overrides. Both `status --workdir` probes exit 1 at missing Docker/Podman with no parse error. Both TOML copies remain byte-identical. This is **preliminary config-path evidence**, not full config/startup/API compatibility. No config conversion, project link, init or database operation ran. The earlier generic 3.6.0 instructions are not substituted for WACRM's 2.113.0 pin.

Detailed artifacts live in the sibling WACRM repository:

- `docs/T051-WINDOWS-RUNTIME-READINESS.md`: current machine, comparison, exact probe results and safety limits.
- `docs/T051-FREE-RUNTIME-SETUP.md`: conditional owner/admin commands, free Podman setup, local Docker API/CLI gates and readiness stop boundary.
- `docs/t051-windows-runtime-readiness.json`: sanitized machine/command observations, official source digests, CLI artifact/config hashes and gate results.

Official documentation was fetched read-only; no provider or hosted Supabase project endpoint was used. No Computer Use or browser restriction bypass. Failed web-tool/metadata/checksum-URL discovery attempts are recorded separately from successful official HTTPS retrieval and checksum validation.

## Owner-controlled blockers and next boundary

1. Supply a compatible existing Windows OS/machine and sufficient RAM for the 6 GB Podman VM plus host/workload headroom. OS upgrade eligibility, support status and a free path are not presumed. No purchase, paid runtime or remote substitute is authorized.
2. Have the firmware/hypervisor administrator reconcile virtualization and prove WSL2 operation. Existing false flags and detected hypervisor are inconclusive; no guessed firmware/boot change.
3. After the OS prerequisite is met, an owner-opened administrator session handles modern WSL maintenance, conditional feature activation and any required restart. WSL/VMP are currently enabled; Hyper-V is optional and is not enabled as a workaround.
4. Only after prerequisites pass, review official Podman installation/onboarding and an owned disposable machine, verify local Linux engine/Docker API and pinned local Supabase config acceptance. Full replay is a later phase, not part of this readiness follow-up.

| Gate | Status |
|---|---|
| Fresh Windows inspection, free-runtime comparison, exact-version probes, owner instructions | **PASS** within documented limits |
| Runtime/VM initialization, Docker API and Supabase startup | **BLOCKED** |
| Full migration history/pgvector/platform acceptance (T053) | **BLOCKED / NOT VERIFIED**, unchanged |
| Remote operational T051 and other remote gates | **BLOCKED**, unchanged |
| Application suites, TypeScript, ESLint and production builds | **NOT RERUN**; documentation/readiness-only changes; original T051 results remain historical |

## Preservation and boundaries

A new baseline covers 6,785 pre-existing files: 6,782 protected-file hashes plus original prefixes of the three intended append-only status files (plan/analysis/tasks). All 53 task declarations, 5,405 skill files, 11 supabase/.temp files, old reports, reviewer changes and ZIP remain preserved. New report names were checked absent. Verification covers JSON parsing, source links, documentation consistency, secret patterns, exact staged-path allowlists and post-commit empty indexes. No source/runtime/tests/migration/config/lock/AGENTS/skill edits.

Study and WACRM remain separate. No runtime installer, OS/feature/service/firmware change, reboot, remote resource/SQL/migration, production import/request, real provider/WhatsApp request, Drive upload/OAuth change, deployment, secret change or paid resource. Earlier security findings and the real historical Meta 401/no observed successful acceptance remain intact. Document bytes still belong in private Google Drive; Supabase retains metadata/workflow only. Stop after readiness reporting.

WACRM readiness evidence commit: `0cd987c0d478ea1a4f122510291d0d7fd37628b7` (3 new documentation/evidence files only). The Study commit containing this report is discoverable with `git log -1 --format=%H -- design-redesign/T051-WINDOWS-RUNTIME-READINESS.md`; the final handoff lists both full hashes. No push.
