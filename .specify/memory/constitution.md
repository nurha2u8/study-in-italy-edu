# Study in Italy Constitution
Version: 1.0.0 | Ratified: 2026-12-12 | Amended: 2026-12-12

## Core principles
1. Existing architecture: React 19, TanStack Start/Router, TypeScript, Tailwind v4, Cloudflare Worker. Supabase PostgreSQL is the intended application database. Preserve existing D1 integrations until an explicitly scoped migration replaces them.
2. Database safety: reviewed forward-only migrations; never edit applied SQL. Verify exact authorized staging reference, RLS, grants, RPC permissions, history and behavior. Production changes, deployments and secret modifications require separate explicit owner approval. Service-role credentials remain server-only. Never expose secrets.
3. Student privacy: documents remain in private Personal Google Drive storage. No document bytes, filenames, student PII, Drive IDs/URLs or OAuth credentials enter notification JSON or WACRM requests. WhatsApp carries generic staff templates only; no attachments or Drive links. Internal relational identifiers require a documented purpose and restricted access.
4. Truthful reliability: provider acceptance is not handset delivery. Never claim exactly-once without independently verified idempotency. Keep retries bounded, fenced, auditable and independent from document upload/review status.
5. Verification: after final source edits run TypeScript, lint, focused tests, full tests, build, client secret scans and relevant actual staging security/behavior tests. Report PASS, FAIL, BLOCKED and NOT VERIFIED separately with final exit results. No real sends for security testing.
6. Sequential delivery: small ordered phases, explicit dependencies, acceptance criteria per task. Review design before implementation and exact migration before application. Preserve existing reports/custom skills, avoid unrelated changes and history rewriting, stage explicit paths only.
7. Existing project rules remain authoritative: shared deadline logic, researched nulls never guessed, shared programme requirements, server-only AgentRouter transport, shared chatbot Button, and shared Zod validation/spam guards before privileged clients. Do not replace or weaken AGENTS.md.

## Governance
Codex and Antigravity are active agents. Do not use Lovable. AGENTS.md remains authoritative; this constitution supplements it. Conflicts require explicit resolution without silently changing instructions. Amendments require a reason, version/date update and affected-artifact review. Planning approval never authorizes production actions. Current credential rotation is unconfirmed and blocks database writes.

## Adoption sync
New constitution populated from installed template; no custom constitution existed. Shared templates retained unchanged. Historical Lovable prose in AGENTS.md is superseded only by explicit current workflow instructions; do not infer authorization to change unrelated rules.
