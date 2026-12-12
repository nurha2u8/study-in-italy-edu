# T054 — zero-cost GitHub Actions readiness gate

Date: 2026-12-12, Asia/Dhaka. **BLOCKED — complete WACRM execution is not demonstrably zero-cost/access-ready.** No workflow was added, run, restarted or uploaded; no source pushed. This supplements existing T051/T053 evidence without overwriting it.

## GitHub and cost findings

Starting commits verified locally: Study `e11d2a586d30b1632e427593421ffc17aa0812c1`, WACRM `0cd987c0d478ea1a4f122510291d0d7fd37628b7`, both on codex/task-12f36-remote-staging-acceptance with empty indexes. Existing reviewer edits, reports, skills, temp files and ZIP were preserved. Both origins use the personal nurha2u8 namespace.

| Gate | Evidence | Result |
|---|---|---|
| Study repository | GitHub API 200: public, owner type User, enabled/non-archived; default branch recovery/task-12-supabase-ci-acceptance | **PASS** visibility/personal owner |
| Study Actions | One active acceptance workflow, two historical failed push runs; one ubuntu-latest job each lasting 100s / 91s. Artifact listing 0; cache 0 bytes / 0 entries. Admin policy query 401. | Readable availability **PASS**; no account-wide usage/permission claim |
| WACRM repository/Actions | Unauthenticated repo/workflow/run APIs 404 | **NOT VERIFIED**; do not infer private versus unavailable or zero usage |
| Account plan/included balance | Public profile has no plan; /user and December 2026 user usage/summary APIs 401 | **BLOCKED** actual plan/balance/cycle/account-wide use |
| Spending protection/storage | No authenticated billing view; no observed budget/payment-method/hard-stop setting; repo storage inventory does not establish pooled headroom | **BLOCKED** for private execution/required artifact cost |
| Remote source | Study starting SHA query 422; WACRM 404 | Local commits verified, remote availability not established; no push approval |

No gh executable in inspected standard paths/PATH, token environment or gh config was available. Noninteractive existing Git Credential Manager lookup found no credential; no login or credential mutation. Queries were read-only public GitHub HTTPS/API; no Computer Use or restriction bypass.

GitHub [documents free standard hosted compute for public repositories](https://docs.github.com/en/billing/concepts/product-billing/github-actions). Study therefore has a verified standard-public compute path, independent of the private included pool. This does not make WACRM public/accessible, authorize private source publication or cover unverified artifact/Packages storage. No visibility or billing setting changed.

Current published Free allowance is US$12/month included compute, 500 MB shared artifact storage and 10 GB per-repo cache; standard private Linux is US$0.006/min, approximately2,000 min only if that entire pool is unused. These published amounts are not the owner's verified plan or remaining balance. A 30 min design estimate consumes US$0.18 of included value; 60 min timeout corresponds to US$0.36 before overhead/rounding/concurrent usage. No measured runtime or guaranteed cost ceiling. Required artifact plan is at most 1 MiB / 1 day/no cache, but its free coverage is not proven. [Budget alerts are not hard stops](https://docs.github.com/en/billing/concepts/budgets-and-alerts); an actual applicable stop-usage control/no-charge protection and balance need owner-authorized read-only verification for private execution. No payment or setting changes are requested or made.

## Runner and proposed design

Preferred future runner: standard x64 **ubuntu-24.04**, not ubuntu-latest or a larger/custom runner. [GitHub's reference](https://docs.github.com/en/actions/reference/runners/github-hosted-runners) documents4 CPU/16 GB RAM for public standard Ubuntu and 2 CPU/8 GB for private, both 14 GB SSD. The inspected Ubuntu24.04 manifest includes Docker28.0.4. Runtime/image/disk capacity must still be measured; an OS label is not an immutable image pin.

Retain WACRM CLI **2.113.0**, Study lockfile/installed/workflow **3.6.0** and both TOML configs. Supabase native Linux is only a secondary experimental candidate; no newer CLI/config conversion or experiment occurred. Exact62 WACRM source migrations and063/064 hashes remain unchanged. No remote SQL/history/database was queried.

The sibling WACRM documentation provides:

- `docs/T054-GITHUB-ACTIONS-READINESS.md`: repository/account/cost/runner findings, evidence limits and blockers.
- `docs/T054-MANUAL-REPLAY-DESIGN.md`: manual-only dispatch design, billing/source/artifact gates, original CLI versions, full chronological once-only history/pgvector/persistence/security checks, reviewed real-stack test-adapter requirements and all provider/Drive mocks.
- `docs/t054-github-actions-readiness.json`: sanitized API outcomes, official source digests, historical run metadata, estimates, source/config hashes and preservation checks.

The proposed workflow is not a runnable .github file. Future execution requires verified target/free protection/storage, actual source availability, full-stack test adaptation and separate explicit approval to push. [Dispatch requires a workflow on the default branch](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow). No push, dispatch, rerun, PR or default-branch modification occurred. Existing automatic workflows remain unchanged and are not reused as T054's manual-only acceptance.

## Registry, verification and stop boundary

Before assigning an ID, the registry contained 53 unique declarations through T053; T054 was unused. Add one **unchecked T054** for this gated CI acceptance alternative. Audit/design work is complete, but full migration/extension/RLS/grants/RPC/concurrency/fencing/idempotency/retention/deletion/Drive acceptance is **NOT RUN/NOT VERIFIED**. Existing T053 and remote operational T051 remain unchecked. Prior local test counts are historical and are not promoted to CI results.

Current checks cover JSON, links, staged diffs/allowlists, secret patterns, source manifest/config hashes and preservation. Application suites, TypeScript, lint and builds are **NOT RERUN** for this documentation-only blocker task. Protection baseline 6,789 pre-existing files: 6,786 untouched protected files plus original prefixes of plan/analysis/tasks; includes 5,405 skills and 11 supabase/.temp files. All 53 original task declarations and original dirty/untracked files remain intact. Explicitly stage only reviewed task documentation; post-commit indexes must be empty.

Unblock requires owner-authorized read-only WACRM/account/billing access and actual remaining included compute/storage plus effective no-charge protection if private. Study's public compute cannot silently substitute for missing WACRM access or permit source disclosure. No paid resource, remote Supabase SQL/migration, production request, provider/WhatsApp send, Drive upload/OAuth change, deployment, secret/billing/visibility change. Study/WACRM stay separate; private Google Drive stores document bytes and Supabase stores metadata/workflow only. All previous security findings, including the historical transmitted Meta 401/no observed successful acceptance, remain unchanged. Stop at the zero-cost boundary.

WACRM audit/design/evidence commit: `d8ad4cc8851e91cfa79c756edf34aa5ed3af6b63` (3 documentation/evidence files only). The Study commit containing this report can be found with `git log -1 --format=%H -- design-redesign/T054-GITHUB-ACTIONS-READINESS.md`; final handoff records both complete hashes. No push.
