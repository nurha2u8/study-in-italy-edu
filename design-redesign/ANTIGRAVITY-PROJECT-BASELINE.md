# ANTIGRAVITY Project Baseline — Study in Italy / Euro-Bangla Student Helpline

**Project Directory:** `C:\Users\Asus\Music\study-in-italy-edu`  
**Baseline Date:** 2026-12-10  
**Scope:** Read-only repository onboarding and verification. Zero application source files were modified. No live browser test was executed during this baseline pass.

---

## 1. Verified Project Architecture & Repository State

- **Git / VCS State:** Not a Git repository (`git status` fails with `fatal: not a git repository`). No `.git` directory exists at the workspace root.
- **Duplicate Nested Directory:** A nested `study-in-italy-edu/` subdirectory exists inside the root containing an older/partial copy (`src/`, `public/`, `scripts/`, `supabase/`, `package.json`, `vite.config.ts`).
- **Framework & Runtime:**
  - **React:** `^19.2.0` (`package.json:71`)
  - **TanStack Start:** `1.168.60` (`package.json:59`) with **TanStack Router** `1.170.41` (`package.json:58`) and **TanStack Query** `^5.101.1` (`package.json:57`)
  - **TypeScript:** `^5.8.3` (`package.json:106`), strict config (`tsconfig.json:22-31`, including `exactOptionalPropertyTypes`, `noUncheckedIndexedAccess`, `noPropertyAccessFromIndexSignature`)
  - **Build & Styling:** Vite `8.3.7` via `@lovable.dev/vite-tanstack-config` `2.26.5` (`vite.config.ts:10-20`), Tailwind CSS `^4.2.1` (`src/styles.css:1`), Nitro `3.0.260603-beta` targeting Cloudflare Workers (`scripts/prepare-deploy.mjs:10-36`).
- **Application Entry Points:**
  - `src/server.ts` — Custom Cloudflare Worker `fetch` & `scheduled` entrypoint (`vite.config.ts:19`), handling security headers/CSP (`src/server.ts:63-81`), scanner/probe blocking (`src/server.ts:108-133`), POST body size/origin checks (`src/server.ts:135-158`), direct `/api/*` handlers (`src/server.ts:210-282`), edge route guards for `/admin`, `/student`, `/login` (`src/server.ts:285-308`), SSR delegation to `@tanstack/react-start/server-entry` (`src/server.ts:310-322`), and Cloudflare Cron Triggers (`src/server.ts:330-360`).
  - `src/start.ts` — TanStack Start instance (`createStart`) registering `attachSupabaseAuth` function middleware and `errorMiddleware` + `csrfMiddleware` request middleware (`src/start.ts:34-37`).
  - `src/router.tsx` — Per-request `QueryClient` + `createRouter` with `routeTree` from `src/routeTree.gen.ts` (`src/router.tsx:5-18`).
  - `src/routes/__root.tsx` — Root shell (`RootShell`), SEO/JSON-LD `<head>`, global `Navigation`, `PageVideoHero`, `Footer`, `VisitorTracker`, `CookieConsent`, `FloatingWhatsApp`, and `HelpMeBot` (`src/routes/__root.tsx:52-417`).

---

## 2. Exact Route Inventory (`src/routes/`)

All 29 route files in `src/routes/` (auto-generated into `src/routeTree.gen.ts`):

| Route Path | File | Role / Behaviour | Auth Guard |
|---|---|---|---|
| `/` | `src/routes/index.tsx:41` | Homepage (`ScrollHero`, trust metrics, deadlines, bento, consultation) | Public |
| `/admin` | `src/routes/admin.tsx:38` | Full-site CMS & Command Center (`ssr: false`, 9 modules) | Edge redirect (`src/server.ts:285-291`) + client `/api/portal/me` (`src/routes/admin.tsx:93-100`) |
| `/blog/` | `src/routes/blog.index.tsx:19` | Academic Magazine & University Dossiers index (contradicts `AGENTS.md` note claiming `/blog` redirects to `/universities`) | Public |
| `/blog/$slug` | `src/routes/blog.$slug.tsx:34` | University admission & student-life dossier (renders `Requirements`, `CallCard`, `ItalyMap`, `SubjectDetailModal`) | Public |
| `/cents-seat-tracker` | `src/routes/cents-seat-tracker.tsx:37` | Live CISIA CEnT-S `@CASA` seat tracker & WhatsApp alert registration | Public |
| `/checklist` | `src/routes/checklist.tsx:9` | Personalized application & visa checklist (`checklist.functions.ts`) | Public |
| `/cities` | `src/routes/cities.tsx:7` | Browse universities & living info by Italian city | Public |
| `/consultation` | `src/routes/consultation.tsx:5` | Free consultation request form (`ConsultationForm`) | Public |
| `/cost-calculator` | `src/routes/cost-calculator.tsx:24` | 47-university tuition, DSU & living cost simulator | Public |
| `/deadline` | `src/routes/deadline.tsx:3` | Immediate `beforeLoad` redirect to `/deadlines` | Public |
| `/deadlines` | `src/routes/deadlines.tsx:37` | Live admission calls grouped by 5 categories (`closing_soon`, `open`, `opening_soon`, `tba`, `closed`) | Public |
| `/eligibility` | `src/routes/eligibility.tsx:9` | Readiness checker + AI/local eligibility matcher (`eligibility.functions.ts`) | Public |
| `/erasmus` | `src/routes/erasmus.tsx:6` | Erasmus+ & EMJM funding guide | Public |
| `/finder` | `src/routes/finder.tsx:8` | AI & keyword Course Finder (`match.functions.ts`) | Public |
| `/guides/` | `src/routes/guides.index.tsx:11` | Admissions, DSU & visa guides index | Public |
| `/guides/$slug` | `src/routes/guides.$slug.tsx:22` | Individual guide detail | Public |
| `/login` | `src/routes/login.tsx:17` | Unified Student & Staff login gateway (`ssr: false`) | Redirects if authenticated (`src/server.ts:301-308`) |
| `/map` | `src/routes/map.tsx:11` | Interactive Leaflet campus map (`ItalyMap`) | Public |
| `/privacy-policy` | `src/routes/privacy-policy.tsx:5` | Privacy policy | Public |
| `/regions` | `src/routes/regions.tsx:7` | Browse by 16+ Italian regions & DSU agencies | Public |
| `/reviews` | `src/routes/reviews.tsx:9` | Student reviews list & submission form | Public |
| `/scholarships` | `src/routes/scholarships.tsx:30` | Regional DSU scholarships & ISEE estimator | Public |
| `/student` | `src/routes/student.tsx:61` | Enrolled student portal (`ssr: false`, 8 tabs) | Edge redirect (`src/server.ts:293-299`) + `/api/portal/me` |
| `/students` | `src/routes/students.tsx:3` | Immediate `beforeLoad` redirect to `/student` | Public redirect |
| `/subjects` | `src/routes/subjects.tsx:15` | 720+ English courses scope & subject clusters | Public |
| `/terms` | `src/routes/terms.tsx:5` | Terms of service | Public |
| `/universities/` | `src/routes/universities.index.tsx:15` | 47 public universities directory with filters & bookmarks | Public |
| `/universities/$slug` | `src/routes/universities.$slug.tsx:3` | Immediate `beforeLoad` redirect to `/blog/$slug` | Public redirect |
| `/visitors` | `src/routes/visitors.tsx:5` | Site analytics & visitor report page (`VisitorReport`) | Public route rendering `VisitorReport` |

---

## 3. Existing Design System & Reusable Components

- **Design Tokens (`src/styles.css:44-84` & `DESIGN.md`):**
  - Warm ivory canvas `#FAF9F6`, white cards `#FFFFFF`, slate ink `#111827`, muted `#4B5563`, terracotta primary `#D96B27`, emerald `#10B981`, gold `#C89B3C`, radius `0.9rem`.
  - Fonts: `Plus Jakarta Sans` (display/headings), `Inter` (body/controls) loaded in `src/routes/__root.tsx:94`.
  - **Style Tension:** `DESIGN.md:28` explicitly states *"Avoid glass panels, decorative blobs, 3D surfaces, and competing gradients"*, yet `src/styles.css:115-174` defines `.luxury-glass-card`, `.luxury-nav-pill`, `.luxury-primary-cta`, and pages widely use `Ambient3DBackdrop` and `Tilt3DCard`.
- **Reusable Components (`src/components/`):**
  - **Layout & Chrome:** `Navigation.tsx` (780 lines; `__root.tsx:167-328` still contains dead/unused nav constants), `MobileMoreMenu.tsx`, `Footer.tsx`, `PageVideoHero.tsx`, `ScrollHero.tsx`, `MorePlatformTools.tsx`.
  - **Domain & Interactive:** `CallCard.tsx`, `DeadlineCountdownCard.tsx`, `Requirements.tsx`, `ProgrammeRequirements.tsx`, `ProgramReports.tsx`, `ReadinessChecker.tsx`, `Consultation.tsx`, `HelpMeBot.tsx`, `FloatingWhatsApp.tsx`, `ItalyMap.tsx`, `SubjectDetailModal.tsx`, `UniversalSearchBar.tsx`, `VisitorReport.tsx`, `VisitorTracker.tsx`, `VisitorCounterBadge.tsx`, `CookieConsent.tsx`, `HomeExtras.tsx`, `Button.tsx`, `Icons.tsx`.
  - **Admin:** `src/components/admin/AdminAccountsAndPortalModule.tsx`.
  - **Engagement (`src/components/engagement/`):** `BookmarkButton.tsx`, `LivePulseStrip.tsx`, `ReadinessRing.tsx`.
  - **Motion (`src/components/motion/`):** `Ambient3DBackdrop.tsx`, `AnimatedTabs.tsx`, `DepthSection.tsx`, `EditorialPrimitives.tsx`, `ScrollReveal.tsx`, `Tilt3DCard.tsx`.
  - **UI Cards (`src/components/ui/`):** `card-deal.tsx`, `university-photo-card.tsx`, `university-rail-gallery.tsx`.

---

## 4. Existing Asset & Static Data Inventory

- **Source Brand Assets (`src/assets/`):** `euro-bangla-logo.{png,jpg,svg}`, `euro-bangla-avatar-640.png`, `euro-bangla-avatar-circle-test.png`, `hero-italy.jpg`.
- **Public University Photos (`public/images/universities/`):** 47 `.jpg` campus images (e.g. `bologna.jpg`, `padova.jpg`, `sapienza.jpg`, `polimi.jpg`, `polito.jpg`, etc.) mapped via `src/data/university-images.ts`.
- **Public Video & Poster Media (`public/media/`):**
  - Root loops/posters: `home-hero-loop.mp4`, `deadlines-loop.mp4`, `cents-exam-loop.mp4`, `universities-loop.mp4`, `library-loop.mp4`, `blog-dossier-loop.mp4`, `blog-hero-loop.mp4`, `reviews-loop.mp4` + corresponding `.jpg` posters and banners (`dsu-scholarship-banner.jpg`, `consultation-journey-banner.jpg`).
  - Optimized Editorial WebPs (`public/media/editorial/`): 27 full-size `.webp` + 27 `-sm.webp` responsive variants + `eurobangla-italy-hero.mp4`, mapped in `src/data/editorial-assets.ts`.
- **Reference Originals (`design-reference-assets/`):** 27 high-res `.jpg`/`.webp` originals + 2 `.mp4` videos (not served directly; converted into `public/media/editorial/`).
- **Static JSON/TS Data (`src/data/`):**
  - `universities.json` (70.8 KB, 47 universities) & `universities.ts`
  - `calls.json` (64.6 KB, fallback admission calls)
  - `requirements.json` (81.3 KB) & `programme-requirements.json` (37.6 KB)
  - `scholarships.json` (11.8 KB)
  - `uni-facts.json` (29.2 KB) & `city-life.json` (27.1 KB)
  - `guides.ts` (67.6 KB), `subject-details.ts` (111.8 KB), `faq.ts`, `brand.ts`.

---

## 5. Backend & Database Architecture

1. **Cloudflare Worker + D1 (`DB` binding -> `whatsapp-bot-db`, ID `ccc0016a-b04b-4de5-a5b5-6866d690454b`, `scripts/prepare-deploy.mjs:21-26`):**
   - `d1/migrations/0001_site_analytics.sql` (`site_daily_stats`, `site_daily_visitors`, `site_page_daily_stats`)
   - `d1/migrations/0002_university_deadlines.sql` (`university_deadlines`, `deadline_sync_logs`)
   - `d1/migrations/0003_seat_alerts_notified_sessions.sql` (`seat_alert_subscribers`)
   - Runtime auto-bootstrapped tables in `src/lib/portal-api.ts` (`portal_staff`, `portal_students`, `portal_rate_limits`) and `src/lib/admin-cms.ts` (CMS settings, page configs, university/deadline overrides, blog posts) and `src/lib/seat-alert-delivery.ts`.
   - **In-Memory Fallback:** `portal-api.ts`, `seat-alerts-api.ts`, `analytics-store.ts`, `deadlines-store.ts` all fall back to in-memory `Map`s when `DB` is unbound (local Vite dev / tests).
2. **Supabase / Drizzle PostgreSQL (`drizzle/migrations/0000`–`0006`, `src/integrations/supabase/`):**
   - Tables in `src/integrations/supabase/types.ts`: `application_calls`, `consultation_requests`, `program_reports`, `program_verifications`, `regional_scholarships`, `reviews`, `user_roles`.
   - Used by `src/lib/submissions.functions.ts` (`submitReview`, `submitProgramReport`, `submitConsultationRequest`) with Zod schemas (`src/lib/submission-schemas.ts`), honeypot, IP rate limiting (`src/lib/rate-limiter.ts`), and link filtering.
3. **Direct Worker API Routes (`src/server.ts:210-282`):**
   - `POST /api/bot` (`src/lib/bot-api.ts`) -> AgentRouter/XingchiAPI (`src/lib/agentrouter.ts`) with `bot-knowledge.ts` fallback.
   - `/api/deadlines`, `/api/deadlines/sync` (`src/lib/deadlines-api.ts`, `src/lib/deadlines-sync.ts`).
   - `/api/seat-alerts/register`, `/hook-check`, `/cron` (`src/lib/seat-alerts-api.ts`).
   - `/api/eligibility/lead` (`src/lib/readiness-api.ts`).
   - `/api/analytics/*` (`src/lib/analytics-api.ts`).
   - `/api/portal/*`, `/api/auth/login`, `/api/admin/users`, `/api/admin/students/*`, `/api/cms/config` (`src/lib/portal-api.ts`).
   - `/api/cms/full`, `/api/admin/*` (`src/lib/admin-api.ts`).
4. **External Service Bindings:**
   - `WACRM` Cloudflare service binding -> `whatsapp-automations-bot` (`scripts/prepare-deploy.mjs:28-33`).
   - Meta WhatsApp Cloud API `v22.0` (`src/lib/seat-alerts-api.ts:45`), `wp.alii.uk` CRM, CISIA (`testcisia.it`), AbroadWithShariar (`abroadwithshariar.com`).

---

## 6. Feature-by-Feature Implementation Status

| Feature | Status | Evidence & Notes |
|---|---|---|
| **Homepage & Global Nav** | Implemented (Needs Visual/UX Polish) | `src/routes/index.tsx`, `src/components/Navigation.tsx`, `src/components/ScrollHero.tsx`. Dead nav constants remain in `__root.tsx`. |
| **University Directory & Detail** | Implemented | `/universities` (`universities.index.tsx`); `/universities/$slug` redirects to `/blog/$slug` (`blog.$slug.tsx`). Uses `universities.json` + `Requirements.tsx`. |
| **5 Deadline States & 15-Day Countdown** | Implemented & Tested | `src/lib/deadlines.ts:16` has `CLOSING_SOON_DAYS = 15` (`closing_soon`, `open`, `opening_soon`, `tba`, `closed`). `deadlines.test.ts` (28/28 pass). |
| **Source Data Ingestion & Sync** | Implemented in Code / Blocked on Prod Cron | `deadlines-sync.ts` parses AbroadWithShariar HTML; `server.ts:336` schedules `0 */6 * * *`. Prod Cloudflare account hit 5-cron limit (`CLOUDFLARE-DEPLOYMENT-REPORT.md:79`). |
| **Scholarships & Regional DSU** | Implemented | `src/routes/scholarships.tsx` + `src/data/scholarships.json` + ISEE estimator. |
| **CEnT-S Tracker & WhatsApp Alerts** | Implemented / Delivery Unverified | `cents.ts` + `seat-alerts-api.ts` + `cents-seat-tracker.tsx`. Requires live `WHATSAPP_TOKEN`, `PHONE_NUMBER_ID`, `WACRM` binding in prod to send real messages. |
| **Student Portal & Bookmarks** | Implemented | `src/routes/student.tsx` (2,894 lines, 8 tabs) + `useBookmarkedUniversities.ts` (localStorage) + `/api/portal/*`. |
| **Guides, Cities & Regions** | Implemented | `/guides`, `/guides/$slug`, `/blog/$slug`, `/cities`, `/regions`, `/map`, `/subjects`. |
| **Cost Calculator & Eligibility** | Implemented | `/cost-calculator` (client-side 47-uni simulator); `/eligibility` (`ReadinessChecker` + `eligibility.functions.ts` with AgentRouter + local fallback). |
| **Consultation & Review Forms** | Implemented | `Consultation.tsx` + `submissions.functions.ts` -> Supabase `consultation_requests` / `reviews`. |
| **Admin Dashboard & Auth** | Implemented (Security Hardening Needed) | `/admin` (`admin.tsx`) + `portal-api.ts` + `admin-api.ts`. Has hardcoded fallback secret and seeded credentials (see Section 9). |
| **AI HelpMeBot** | Implemented (Requires API Key) | `HelpMeBot.tsx` + `bot.functions.ts` + `agentrouter.ts`; falls back to `bot-knowledge.ts` when no `AGENTROUTER_API_KEY`/`AI_API_KEY` is configured. |

---

## 7. Confirmed Defects & Unverified Assumptions

1. **Test Suite Timeouts (`src/lib/portal-api.test.ts`):** Full `npm test` failed 2/297 tests (`portal-api.test.ts:652` and `:914`) with `Test timed out in 5000ms` due to 100k-iteration PBKDF2-SHA256 CPU contention during parallel execution. Running `npx vitest run src/lib/portal-api.test.ts` in isolation passed 18/18 in 6.08s.
2. **Contradictory Earlier Reports:**
   - `CLOSING_SUMMARY.md:9,13` claimed `CLOSING_SOON_DAYS` was changed from `15 -> 10`; actual `src/lib/deadlines.ts:16` is still `15` (matching product requirements).
   - `FULL-PROJECT-RECOVERY-AUDIT-ADDENDUM.md` claimed dev runs on port `8080`, `/deadline` is `DeadlineDetail`, `/students` is `StudentDirectory`, `/universities/:slug` is `UniDetail`, and deadline sync is manual-only. In reality, `launch.json` specifies port `3000`, those three routes are `redirect()` wrappers, and `src/server.ts:330-360` has `scheduled()` cron handlers.
   - `AGENTS.md` states `/blog` redirects to `/universities`, whereas `src/routes/blog.index.tsx` is a full page linked from `Navigation.tsx`.
3. **Unverified External Integrations (Not Tested Live):**
   - Live Cloudflare D1 binding (`DB`), `WACRM` service binding, Meta WhatsApp Cloud API delivery, live Supabase writes, and AgentRouter LLM responses cannot be verified without production/staging secrets and live network calls.
   - Live browser rendering, responsive layout, and hydration behavior were **not** tested in this baseline pass.

---

## 8. Existing Test & Development Commands (Verified)

| Purpose | Command | Observed Result |
|---|---|---|
| Local Dev Server | `npm run dev` (`vite dev`, port `3000` per `launch.json`) | Not started in this pass |
| Production Build | `npm run build` (`vite build && node scripts/prepare-deploy.mjs`) | Not run in this pass |
| TypeScript Check | `npx tsc --noEmit` | **Pass** — Exit code `0`, 0 errors |
| Linter | `npm run lint` (`eslint .`) | **Pass** — Exit code `0`, 0 errors, 8 warnings (`CookieConsent.tsx`, `ItalyMap.tsx`, `MorePlatformTools.tsx`, `ReadinessChecker.tsx`, `AdminAccountsAndPortalModule.tsx`, `admin.tsx`, `guides.index.tsx`) |
| Full Test Suite | `npm test` (`vitest run`) | **27/28 files passed (295/297 tests)**; 2 timeouts in `portal-api.test.ts` |
| Isolated Auth Tests | `npx vitest run src/lib/portal-api.test.ts` | **Pass** — 18/18 tests in 6.08s |

---

## 9. Security & Data-Integrity Risks (Must Resolve Before Implementation)

1. **Module-Level `SESSION_SECRET` Evaluation (`src/lib/portal-api.ts:69`):** `const SESSION_SECRET = getServerEnv("PORTAL_AUTH_SECRET") || "eb-portal-super-secret-key-2026-auth-session-salt-0428"` is evaluated once at module import time, **before** `setRuntimeEnv(resolvedEnv)` runs inside `fetch()` (`src/server.ts:118`). If `PORTAL_AUTH_SECRET` is only passed via Worker `env` (not `globalThis.__env__` or `process.env` at startup), sessions could sign/verify with the hardcoded fallback string! `SESSION_SECRET` must be resolved lazily per request and fail closed in production if unset.
2. **Hardcoded Seeded Admin & Student Accounts (`src/lib/portal-api.ts:470-471, 520-570, 956`):** `ensurePortalTables()` automatically seeds `admin@eurobangla.com` (`Admin@EuroBangla2026`) and `tanvir.student@eurobangla.com` (`Student@2026`) into D1 and in-memory maps, and defaults new student `portalPassword` to `"Student@2026"`. Seeding default credentials in production is a critical auth risk.
3. **Hardcoded Fallback Supabase Publishable Key (`src/integrations/supabase/client.ts:48-49`, `src/lib/submissions.functions.ts:7-13`):** `submissions.functions.ts` falls back to the hardcoded publishable key if `SUPABASE_SERVICE_ROLE_KEY` is absent; `DEFAULT_SUPABASE_URL` and `DEFAULT_SUPABASE_KEY` are embedded in source.
4. **Cloudflare Cron Trigger Quota (`CLOUDFLARE-DEPLOYMENT-REPORT.md:79`):** The Cloudflare Workers Free plan 5-cron limit prevented `*/15 * * * *` and `0 */6 * * *` from registering on deploy, leaving automatic CEnT-S and deadline sync inactive unless resolved.
5. **No Version Control (`.git` missing):** Any code edits without initializing Git or creating a backup risk irreversible loss.
6. **Public `/visitors` Route (`src/routes/visitors.tsx`):** Exposed publicly without the `/admin` edge guard (`src/server.ts:285-291`).

---

## 10. Recommended Development Order (Dependency-Driven)

1. **Step 0 — Safety & VCS Baseline:** Initialize Git (or verify backup), resolve the nested `study-in-italy-edu/` directory ambiguity, and confirm `.env` / Cloudflare secrets.
2. **Step 1 — Security & Auth Hardening:** Fix lazy `PORTAL_AUTH_SECRET` resolution in `src/lib/portal-api.ts`, disable/gate default credential seeding in production, fix `portal-api.test.ts` timeout (or test timeout config for PBKDF2), and verify `/visitors` access policy.
3. **Step 2 — Design System & Editorial Foundation:** Reconcile `DESIGN.md` vs `src/styles.css` (remove conflicting glass/3D clutter where inappropriate, align typography, spacing, and Riva/Quietude/Terrace/Spire editorial tokens), and clean up dead nav constants in `src/routes/__root.tsx`.
4. **Step 3 — Core Discovery & Admissions Pages:** Polish Homepage (`/`), Universities Directory (`/universities`), University Dossier (`/blog/$slug`), Deadlines (`/deadlines`), and Scholarships (`/scholarships`) with verified `deadlines.ts` & `Requirements.tsx` integrity.
5. **Step 4 — Interactive Tools & Student Workspace:** Refine CEnT-S Tracker (`/cents-seat-tracker`), Cost Calculator (`/cost-calculator`), Eligibility Checker (`/eligibility`), and Student Portal (`/student`).
6. **Step 5 — Admin, Sync & Verification:** Verify Cloudflare Cron quota / manual sync flows, WhatsApp/AgentRouter integration status, and run full `lint`, `tsc --noEmit`, `vitest`, `npm run build`, and Playwright/browser verification across mobile & desktop breakpoints.
