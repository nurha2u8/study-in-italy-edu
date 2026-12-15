# Isolated Cloudflare Study staging

The owner's deployment-first direction supersedes the proposed GitHub-only T055/T056 execution path. Historical assessment reports remain intact. The existing registry has T055 completed for documentation; the new deployment/acceptance work is T056. No Actions workflow is created or dispatched.

## Resource identities

- Account: `d4f65d04256c1dc768db7bf65d381451`. Owner confirmed Workers Free on 2026-12-12; authenticated subscriptions API was unavailable (403), so plan confirmation is owner evidence. The Workers API reports the `standard` usage model; do not mislabel that as an independently read Free subscription.
- Worker: `study-in-italy-edu-staging` only, initially `https://study-in-italy-edu-staging.nurha2u8.workers.dev`.
- New D1: `study-in-italy-edu-staging`, UUID `21a82282-8514-4a56-bff9-0525b067be77`. Never bind the historical production D1 `ccc0016a-b04b-4de5-a5b5-6866d690454b`.
- Study Supabase: `ajzjvsdeqhzbrjmlzexm` only. WACRM remains separate; its production project is never a test substitute.
- No custom domain, service binding, queue, paid resource or Cron. The account already has five Cron triggers. Existing Study and WACRM Workers, routes, settings, secrets and schedules are preserved.

## Build and inspect before deploying

From the reviewed non-production recovery branch:

```powershell
node scripts/build-staging.mjs
node scripts/prepare-staging-deploy.mjs
node --test scripts/staging-policy.test.mjs
npx --no-install wrangler deploy --config .wrangler/staging/wrangler.json --dry-run --outdir .wrangler/staging/bundle --no-autoconfig
```

The build script runs `npm run build` with provider credentials stripped and explicit staging-only public configuration. Missing staging publishable credentials cause the browser Supabase client to remain unconfigured; it never falls back to the historical backend. Production builds retain their existing behavior. No service-role key is used at build time.

`prepare-deploy.mjs` continues generating the existing production configuration. **Never deploy its output for staging.** The separate staging generator reads only its entry/compatibility information and builds an allowlist config at `.wrangler/staging/wrangler.json`. It does not overwrite the production config or `.wrangler/deploy/config.json`. Always pass the exact staging `--config`, disable autoconfiguration and inspect the printed target/bindings.

The staging outer entry imports the built application, validates staging identity, and restricts server fetch to the exact Study staging Supabase origin with redirects forbidden. It blocks legacy Meta/CRM registration, AI, OAuth initiation, manual dispatch and external sync entry points. It exposes no scheduled handler. Browser CSP restricts API connections to this staging origin and Study staging Supabase. The staging site is noindex and no-store. The hardcoded application WACRM activation gate remains false.

This initial staging policy deliberately has no Google/provider credentials. It blocks Google HTTP too: a live Drive test is BLOCKED until independent staging OAuth/account/dedicated-folder configuration is verified and a separately reviewed staging-only policy change authorizes that test. Do not claim that a mocked test is a real upload.

## Secrets and dependent-feature gates

Create a new random `PORTAL_AUTH_SECRET` for staging only; never copy a production session secret. Supply it through a private temporary JSON file to Wrangler's `--secrets-file` option during the explicitly authorized staging deployment. Do not log its contents, commit it, pass values on the command line or publish synthetic-user passwords. Delete the exact temporary secret file after upload; keep session material in memory only while needed for acceptance.

The independently provisioned names required for remaining features are `SUPABASE_SERVICE_ROLE_KEY`, the correct public staging `SUPABASE_PUBLISHABLE_KEY`, and `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN`, `GOOGLE_DRIVE_ROOT_FOLDER_ID` for a verified dedicated test folder. Do not reuse exposed chat credentials or extract existing production Worker secret values. Missing credentials stop their dependent tests only. No Google refresh token or document file bytes may be stored in Supabase.

`GET /__staging/health` reports exact source commit, isolated binding status, notification/cron disablement and missing-secret names only. It does not certify a Supabase connection merely because a URL is configured. Runtime/database/Drive verification must be recorded independently.

After committing and pushing reviewed files only to `recovery/local-sync-2026-12-12`, rebuild from that clean committed source if application bytes changed, regenerate staging config for its exact HEAD, inspect the dry run and deploy only that config. The upload message/tag must identify the commit. Revalidate recovery refs, empty index, production version/domain snapshots, resource identity, free-only policy and absent staging provider credentials immediately before upload.

## Acceptance and cleanup

Run actual HTTP and browser checks on workers.dev: public routes, responsive navigation, expected unknown-route 404, authenticated/unauthenticated portal/admin boundaries and missing-feature 503 behavior. Use random synthetic `example.invalid` identities only, and record sanitized status/request IDs. Independent live Supabase CRUD/RLS/outbox tests require verified staging credentials; no blind fallback or schema change. Read-only WACRM health and unauthenticated GET boundaries are permitted, never message submissions.

For D1 portal/session tests, insert only exact synthetic records into this new D1, keep random passwords/cookies private, verify role boundaries, then delete only those exact identities and their linked synthetic state. Runtime D1 bootstrap may create the existing application tables; never execute this against the production D1. No student documents are uploaded while Drive/Supabase credentials are absent.

Capture every first failing and final passing staging deployment/version, exact source SHA, live HTTP/browser results, missing secrets and cost/usage limits. Compare production deployment IDs, binding/secret-name sets, schedules and domains before/after. A healthy public site is not notification/provider/remote WACRM migration acceptance.

Rollback applies only to a previously recorded staging version, using explicit staging config/name after target verification. If no prior staging version exists, stop or remove only the newly created staging Worker under owner direction; never roll back/delete production. No automatic rollback or broad resource cleanup. Keep the isolated D1 for staging unless the owner requests its removal.
