# T00 — Current Design Baseline and Safe Starting Point

**Repository:** Study in Italy / Euro-Bangla Student Helpline  
**Branch:** `recovery/local-sync-2026-12-12`  
**Commit at inspection:** `48942c60182239cae28ec8820b975d48719a5df6`  
**Inspection:** 2026-12-12 (Asia/Dhaka)  
**Scope:** Read-only route, component, asset, configuration, test, and browser baseline. No page or backend implementation changed during this audit.

## Product and technical boundaries

The application is a React 19, TanStack Start/Router and TypeScript web product using Tailwind CSS v4, Cloudflare Workers, D1, and Supabase integrations. Public routes cover university discovery, deadlines, scholarships, costs, CEnT-S, guides, cities, and student support. The student and staff portal is separate and role protected.

The design work must preserve route URLs, loaders, query state, CMS-controlled hero content, search, filters, bookmarks, deadline calculations in `src/lib/deadlines.ts`, existing form validation, authentication, authorization, and the server-only secret boundary. Do not change database schemas, migrations, Worker secrets, deployment configuration, or WACRM integration as part of visual work. Student document bytes belong in the owner's private Google Drive; Supabase remains metadata and workflow state only. WhatsApp remains generic staff notifications with no attachments or Drive links.

## Existing visual system and assets

`DESIGN.md` and `src/styles.css` already establish warm ivory and white surfaces, charcoal text, terracotta actions, emerald open states, gold supporting accents, Plus Jakarta Sans display text, Inter body text, restrained borders and shadows, keyboard focus, and reduced motion. The existing Euro-Bangla logo uses dark blue/purple, teal/green, and a warm red sun. The site also has local Italian town, campus, scholarship, student-life, and university imagery in `public/media/` and `public/images/universities/`; the local editorial hero image is `public/media/editorial/eurobangla-italy-hero.webp`.

Prior reports in `design-redesign/` document a design-system foundation and page work for the homepage, university directory/details, deadlines, scholarships, CEnT-S, student portal, guides, cities, and calculator. They remain historical evidence. The screenshots below were captured against today's local build and are the current comparison baseline.

## Routes inspected

- Public discovery: `/`, `/universities`, `/universities/$slug`, `/subjects`, `/finder`, `/map`.
- Admissions: `/deadlines`, `/deadline`, `/scholarships`, `/eligibility`, `/consultation`, `/cents-seat-tracker`.
- Editorial: `/guides`, `/guides/$slug`, `/cities`, `/regions`, `/blog`, `/blog/$slug`, `/erasmus`, `/reviews`.
- Support and tools: `/checklist`, `/cost-calculator`.
- Portal and administration: `/login`, `/student`, `/admin`, `/visitors`.
- Legal: `/privacy-policy`, `/terms`.

`/student` and `/admin` redirect to `/login` without an authenticated session. Their protected workspace screens could not be reviewed without credentials; no authentication bypass was attempted.

## Current visual observations

| Surface | Current render | Baseline screenshot |
|---|---|---|
| Homepage | Large dark photo overlay, long hero copy, three actions, and a four-item proof strip. At narrow widths the cookie-consent dialog overlaps the hero action area and fixed mobile navigation. | `.playwright-mcp/page-2026-12-12T15-14-00-149Z.png` (390px), `.playwright-mcp/page-2026-12-12T15-14-11-816Z.png` (1440px) |
| University directory | Dark image banner sits above a second large editorial directory introduction, pushing actual search and filters below the first viewport. | `.playwright-mcp/page-2026-12-12T15-31-57-218Z.png` |
| Deadlines | Useful current counts and source timestamp are visible, but the hero is a large framed panel followed by a separate dark countdown panel. The filter controls are below the first viewport. | `.playwright-mcp/page-2026-12-12T15-32-14-840Z.png` |
| Scholarships | Clear source and scope notes with relevant campus imagery; its display serif and metrics panel differ from other page families. | `.playwright-mcp/page-2026-12-12T15-32-29-635Z.png` |
| Cost calculator | Clear user-entered assumption warning and an immediately useful destination selector; page title and form start below a large hero. | `.playwright-mcp/page-2026-12-12T15-32-35-901Z.png` |
| CEnT-S | Useful session counts, official source status, and clear links; at capture time the source was still showing “Checking”. | `.playwright-mcp/page-2026-12-12T15-32-42-872Z.png` |
| Login / protected portals | Login uses a photo banner and the global dark footer. Direct unauthenticated visits to student/admin end at the login route, as expected. | `.playwright-mcp/page-2026-12-12T15-32-46-623Z.png` and `.playwright-mcp/page-2026-12-12T15-32-57-035Z.png` |

Homepage viewport captures were taken at 360, 390, 430, 768, 1024, 1440, and 1920 CSS pixels. The image review found no obvious horizontal overflow in the captured viewports. This is a visual observation, not a full per-element collision or keyboard audit.

## Build, tests, and source checks

| Check | Result | Evidence / limits |
|---|---|---|
| Full Study test suite | **PASS** — 51 files passed, 1 skipped; 497 tests passed, 2 skipped. | `npm test`; run through `scripts/run-tests.mjs`, which sanitizes inherited provider credentials and installs the test network guard. |
| TypeScript | **PASS** — `npx tsc --noEmit`, exit 0. | No output. |
| ESLint | **PASS** — 0 errors, 7 warnings. | `npm run lint`; warnings are in `CookieConsent.tsx`, `ItalyMap.tsx` (2), `MorePlatformTools.tsx`, `ReadinessChecker.tsx`, `AdminAccountsAndPortalModule.tsx`, and `admin.tsx`. |
| Production build | **PASS** with warnings. | `npm run build`; Vite warned about an 881 kB minified client chunk. `prepare-deploy.mjs` writes ignored local `.output/server/wrangler.json` and `.wrangler/deploy/config.json` with production-shaped deployment metadata. This was a local build only; no deploy command or remote operation ran. Do not use the generated auto-deploy pointer for staging. |
| Protected behavior review | **PASS for scope identification.** | Source inspection found existing shared deadline logic, route loaders, CMS-controlled content, session guards, portal document restrictions, and test isolation. These remain regression-sensitive and are out of scope for a visual-only token change. |

## Git and preservation

The branch was `recovery/local-sync-2026-12-12` at `48942c6`. At audit start, eight existing Spec Kit files were modified, `supabase/.temp/` was untracked, and all must remain untouched. None were staged or modified for this baseline. `PRODUCT.md` and this report were confirmed absent before creation. The screenshots are kept in the Playwright output directory, not added to Git.

## Safe implementation order

The repository already has a working visual foundation and page-specific work. Continue with the supplied T00–T11 sequence while comparing each implementation against the live source and current renders. Preserve the known factual source and workflow boundaries above. Start with the homepage and a small set of shared tokens, then finish and verify that route before moving to discovery, deadlines, scholarships, calculator, editorial pages, portal, CEnT-S, admin, and final cross-route acceptance. Do not treat old reports as proof that the current branch still renders their accepted result.

## Remote and deployment boundary

No Cloudflare, Supabase, WACRM, Meta, WhatsApp, Google Drive, or production resource was contacted or changed for this baseline. The local Vite browser was used only to render pages. A previous production Worker change remains under investigation; this task performs no push or deploy.
