<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Database schema changes follow
the active-agent policy below. Do not connect, call, or use Lovable for any
repository task.

- **Database.** Database schema changes are managed by the active coding agent (Codex/Antigravity) through reviewed, forward-only migrations. The agent may create and apply migrations only to the explicitly authorized Supabase staging project after verifying its project reference. Production migrations, database changes, deployments, and secret modifications require separate explicit owner approval. Never edit already-applied migrations. Verify RLS, grants, RPC permissions, migration history, and staging behavior after every schema change. Never expose secrets.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

- University static data lives in src/data/universities.json (generated from the user's spreadsheet); application calls live in the `application_calls` table so admins can edit them without code changes.
- Deadline status/order logic is centralised in src/lib/deadlines.ts (covered by deadlines.test.ts); UI must not re-implement it.
- Per-university student-life content lives in src/data/uni-facts.json and src/data/city-life.json (researched from official sources, null = unverified) and renders at /blog/$slug; never fill nulls with guesses.
- Blog guides (/blog/$slug) are hidden from navigation: university names in lists and call cards link there; /blog redirects to /universities. Entry requirements live in src/data/requirements.json (null = not published, never guess).
- Individual programme requirements live separately in src/data/programme-requirements.json with per-page source/date and original scope; render through the shared Requirements component so guide and university pages agree, and never backfill unknown scores from university-wide data.
- Chatbot requests use one TanStack server-function call and the shared server-only AgentRouter transport; never embed provider keys or disguise saved fallback guidance as a live model answer.
- Use the shared Button control for chatbot actions; retain existing classes so repairs do not redesign the interface.
- Student forms share Zod schemas with server handlers; handlers load the privileged client only after validation and spam checks and insert fixed columns and initial statuses, preventing public callers from exercising admin privileges.
