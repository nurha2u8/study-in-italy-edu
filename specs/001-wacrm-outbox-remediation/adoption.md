# Spec Kit adoption record
Official source: https://github.com/github/spec-kit ; README fetched from official raw GitHub main. Installed specify-cli 1.5.0 through uv tool install specify-cli; Python 3.14.4 on Windows. uv installed through python -m pip because unavailable. Specify executed via python -m uv tool run --from specify-cli specify (PATH refresh not required).

Preflight branch recovery/task-12-wacrm-notification-remediation, HEAD b62dd28129e14ef90a48ad80cbd2cbea9d819331. Only existing untracked reports and supabase/.temp present. Existing .agents/skills and .claude/skills inspected; no .specify. Neither Specify nor uv found in PATH/Python packages before installation. Existing skills/instructions never overwritten.

CLI init ran in new temporary preview with codex --integration-options=--skills --script ps --non-interactive --ignore-agent-tools. 30 generated target paths checked against repo: zero conflicts. Copied exact scaffold into absent destinations; no --force. Version/integration list/status inspected. Codex installed/default, status OK, zero missing/modified managed files before constitution customization. Antigravity key agy reports multi-install-safe=no, so it was not installed. Shared Markdown artifacts are usable by Antigravity without a second integration.

PowerShell create-new-feature, setup-plan and setup-tasks scripts ran. Scripts retain current Git branch; logical feature directory specs/001-wacrm-outbox-remediation. For subsequent runs set SPECIFY_FEATURE=001-wacrm-outbox-remediation and SPECIFY_FEATURE_DIRECTORY to absolute feature directory if discovery needs it. Workflow instructions are agent skills, not shell subcommands; artifacts were authored by the agent in that sequence. No external workflow hooks configured.

No source/database implementation changes, migration application, secrets, deployments or messages. No commit created for adoption; owner requested plan review first.
