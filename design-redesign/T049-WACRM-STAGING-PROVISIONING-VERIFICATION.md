# T049 — WACRM staging provisioning documentation verification

Date: 2026-12-12, Asia/Dhaka. **Documentation deliverables: PASS. Remote provisioning/migration acceptance: BLOCKED.** This task stops after documentation commits. No staging provisioning or migration execution begins.

## Repository and commit evidence

Both repositories use branch codex/task-12f36-remote-staging-acceptance. Starting Study HEAD: fd9f0f8d70696e37196483e3947fa11b5b46545b. Starting WACRM HEAD: 929c9f6e2e47dd1551c9319f21dbf1b0fe4dbafc. Both indexes were empty at preflight. Existing Study adoption/seven checklist edits, untracked reports, both .temp trees and WACRM ZIP were preserved and excluded from staging.

WACRM documentation commit: **b85794e6d031ad1b13d03a51613afa86cd21ca11** — docs: define T049 WACRM staging provisioning gates. Exact committed paths: the three WACRM documents listed below,136 insertions/8 deletions; no runtime or migration file. Study's companion documentation commit contains this report and the six appended Spec Kit updates. Its exact immutable hash is supplied in the final handoff and can be recovered with git log -1 --format=%H -- design-redesign/T049-WACRM-STAGING-PROVISIONING-VERIFICATION.md. A report cannot embed its own containing commit hash; no amend, history rewrite or extra placeholder commit is used.

## Established architecture and selection order

| System | Authority |
|---|---|
| Study ajzjvsdeqhzbrjmlzexm | Student Portal, document metadata, outbox, permanent UUID registry, attempts/five-attempt cycles, immediate deletion unlink and90-day deletion retention. |
| WACRM production gwazbigafcwvulorfgnm | Existing CRM contacts/conversations/messages/provider IDs and its own reservation/submission/ambiguity history. Preserve all existing production data. |
| Integration | Authenticated server-side HTTPS notification-only API. No shared database, CRM transfer into Study, replacement of WACRM's project or cross-database query/FK.063/064 belong exclusively to WACRM's lineage. |

Evaluate persistent Supabase Branching first: entitlement, permission, isolation, suitability and owner-approved cost. Prefer a persistent data-less branch only after those gates pass. If unavailable/unsuitable, record why and use an owner-provisioned separate WACRM staging project. Unknown entitlement is not a reason to create either resource. Study staging and WACRM production can never substitute for isolated WACRM staging. Independently verify Render staging for either option.

Branch isolation review explicitly covers distinct project/API/database identity and credentials; actual migration history and source equivalence; inherited Edge Functions/configuration; secrets, webhooks/Cron/OAuth/SMTP/provider/AI/storage integrations; production row/Auth/storage isolation; and ongoing billing outside the Spend Cap. Automatic branch migration/function replay must be reviewed before future provisioning. Pending063/064 cannot auto-run before target provisioning/isolation verification. Support for a safe reviewed baseline/replay sequence remains unverified; if it cannot be enforced, document Branching as unsuitable. A discovered applied version is reconciled, never blindly reapplied or retroactively authorized.

Neither migration may be remotely applied until isolated WACRM staging is provisioned, independently verified and checklist sections A–D pass. Section E records subsequent acceptance. The27 unchecked items comprise21 pre-application gates and6 post-application checks. They cover actual schema/history/dependencies/owners/search paths/RLS/expanded and effective grants, pending migration review, non-atomic pair failure/forward recovery, concurrency/fencing/replay/ambiguity, retention/account lifecycle and contained synthetic HTTPS acceptance. No checkbox is passed by creating documentation.

## Prior investigation evidence and current blockers

| Item | Status | Evidence limit |
|---|---|---|
| CLI3.6.0 identifies wp-auto/gwazbigafcwvulorfgnm, organization vaorvvplkcdndeabcvpc | PASS — prior investigation | Reused owner-supplied verified read-only metadata; not a new remote discovery result. |
| WACRM explicit-parent branch listing succeeds with zero branches | PASS — prior investigation | Empty inventory does not prove entitlement, creation permission or affordable resource availability. |
| Persistent separate instance/API credentials, data-less defaults, inheritance and replay behavior | DOCUMENTED CAPABILITY | Official source references retained in WACRM decision/guide and Study research; actual child configuration is not verified. |
| Current organization plan, Branching entitlement, creation permission and budget | **BLOCKED — OWNER VERIFICATION REQUIRED** | No account-specific evidence or approved cost; no creation attempt used as a probe. |
| Distinct WACRM staging ref/credentials/schema/history and Render service/API revision | NOT VERIFIED / BLOCKED | No target invented. Product docs, local source and historic SQL tests are not remote acceptance. |
| T045–T047/T049–T051 migration/integration/operational acceptance | BLOCKED | Original task declarations and unchecked states preserved. This documentation subset does not complete their remote obligations. |

The prior dashboard URL-verification restriction is respected; no Computer Use or bypass is attempted. Previously exposed production credentials are not used, copied, printed or committed; rotation is not presumed. Existing decisions on random UUIDs, accepted-outcome preservation, five-attempt manual cycles, uncertain legacy quarantine and deletion retention are unchanged. WACRM reservation cleanup90days from creation/permanent replay tombstones remain separate from Study's90days from first deletion; scheduler/account policy and deployed identities still require acceptance.

## Changed files

| Repository | File | Purpose |
|---|---|---|
| WACRM | docs/STAGING-NOTIFICATION-ACCEPTANCE.md | Replace separate-project-first procedure with Branching evaluation/fallback; add ownership, isolation and current execution gates; retain existing security/test/deployment/rollback findings. |
| WACRM | docs/T049-STAGING-PROVISIONING-DECISION.md | Explicit architecture, prior evidence provenance, decision order, owner blockers and future handoff. |
| WACRM | docs/checklists/WACRM-063-064-STAGING-ACCEPTANCE.md |27 unchecked gates with pre-/post-application separation, exact source hashes and no premature remote execution. |
| Study | specs/001-wacrm-outbox-remediation/spec.md | Append permanent ownership and current documentation-only staging decision. |
| Study | specs/001-wacrm-outbox-remediation/plan.md | Append Branching-first sequence and replay/verification boundaries. |
| Study | specs/001-wacrm-outbox-remediation/tasks.md | Append documentation-subset completion criteria; preserve all51 original task entries/statuses. |
| Study | specs/001-wacrm-outbox-remediation/data-model.md | Append ownership/lineage boundary; no field/RPC/schema change. |
| Study | specs/001-wacrm-outbox-remediation/research.md | Append prior source evidence and unverified account entitlement/cost. |
| Study | specs/001-wacrm-outbox-remediation/analysis.md | Append focused consistency/blocker analysis; no new whole-feature convergence claim. |
| Study | design-redesign/T049-WACRM-STAGING-PROVISIONING-VERIFICATION.md | New report, created exclusively after confirming filename absent. |

No old report is overwritten. Six Study artifacts are append-only; historical content remains byte-identical. Reviewer-owned adoption/checklists remain unchanged by this task. The WACRM guide's historical synthetic, deployment and rollback sections remain unchanged; current procedural updates explicitly supersede only the prior provisioning order/execution scope.

## Verification performed

| Check | Result |
|---|---|
| Independent Git branch/HEAD/status/index preflight | PASS; baselines above, no unexpected staged changes. |
| Full authored and staged documentation review | PASS; explicit per-file staging only; no unrelated changes, migrations, .temp content, old reports or ZIP included. |
| Targeted git diff --check and git diff --cached --check | PASS; no whitespace errors. Git's existing LF/CRLF checkout notices do not change source migration hashes or protected file bytes. |
| Local Markdown link resolution | PASS for the task documents; external product links are prior source references and were not fetched in this task. |
| Focused spec/plan/tasks/data-model/research/analysis consistency | PASS; fixed separate ownership, Branching-first/fallback, owner gate and remote acceptance boundaries agree. No new requirement, task ID, RPC or constrained field. Not a fresh full-feature analyze/converge. |
| Original51 task declarations/statuses and six artifact prefixes | PASS; append-only decisions, T049 remote task remains unchecked. |
| New acceptance checklist | PASS;27 unique unchecked IDs,21 pre-application and6 post-application items; no fabricated remote PASS. |
|063 source SHA256 | PASS unchanged:1015c185c7615e7f04215e5fbb20e1644fc551c655c4563752190dcb77a03501. |
|064 source SHA256 | PASS unchanged:5f6610bc320a0f62a17bd45bac2b2f8011ed53100996563882f7380592bb603c. |
| Protected-file byte hashes | PASS;6,872 entries,0 mismatches, including all5,544 previously protected files. Source, skills, original reports, test-isolation controls and .temp retained. |
| Documentation credential-pattern scan | PASS; no key/token/credential URL patterns in reviewed task files. This is a pattern check, not an assertion that all repository files are secret-free. |
| TypeScript, ESLint, application/SQL tests and production builds | NOT RUN; documentation-only changes, no runtime/DDL/config/dependency change. Previous verified suites/build evidence is preserved and is not relabelled as a fresh run. |
| Remote schema/RLS/RPC/concurrency/retention/HTTPS behavior | BLOCKED / NOT VERIFIED; no remote SQL or provider request. |

Original test incident evidence is preserved: an earlier real Meta request received HTTP401; no successful provider acceptance was observed; inherited synthetic configuration leaked into a Study test process; the corrective isolated offline rerun passed. The permanent test-isolation commits remain unchanged. This T049 task performs zero new external requests; it does not rewrite the earlier incident as zero external requests.

## Boundaries and stop

Only local documentation/file/Git checks and documentation commits occur in this task. No remote resource request/change, branch/project creation, SQL, migration dry-run/application, production setting, deployment, secret/Cron change, CRM data transfer, provider request, WhatsApp message, Drive upload, Computer Use or push. Both Git indexes are verified empty after the commits in the final handoff; the original unrelated/untracked working-tree files remain present. Stop after T049 documentation; do not begin staging provisioning or application.
