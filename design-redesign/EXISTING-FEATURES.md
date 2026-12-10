# Existing Features Inventory - Phase 01

## Core Application Routes
| Route | Purpose | Key Logic |
|-------|---------|-----------|
| `/` (Home) | Hero, trust metrics, university showcase, deadline cards, tools bento grid, PhD section, consultation CTA | `callsQuery`, `universities`, `guides`, `UNIVERSITY_IMAGES` |
| `/deadlines` | Filterable application calls by status, university, region, city, degree, round, fee | `callsQuery`, `deadlines.ts` logic, `mergeDeadlineOverrides`, CMS custom calls |
| `/cents-seat-tracker` | CEnT-S / TOLC exam seat monitoring with WhatsApp alerts | `seat-alerts-api.ts`, `cents.ts` |
| `/finder` | AI Course Finder matching GPA/IELTS to programmes | `match.functions.ts`, `universities` |
| `/universities` | Directory of 47 public universities | `universities.ts`, `bySlug`, normalized fields |
| `/universities/:slug` | University detail page | `universities`, `programme-requirements` |
| `/scholarships` | DSU Regional Scholarships info | `scholarships.json`, `scholarships.ts` |
| `/guides` & `/guides/:slug` | Admissions & visa guides | `guides.ts` |
| `/checklist` | Step-by-step application checklist | `checklist.functions.ts` |
| `/eligibility` | Academic eligibility checker | `eligibility.functions.ts` |
| `/cost-calculator` | Living cost simulation | `cost-calculator` route |
| `/map`, `/cities`, `/regions` | Geographic exploration | `ItalyMap`, `Leaflet` |
| `/login`, `/student`, `/admin` | Auth-protected portals | `supabase` auth, `admin-api.ts` |
| `/consultation` | Free consultation booking form | `Consultation` component |
| `/subjects` | Course catalogue | `allSubjects()`, `subject-details` |
| `/reviews` | Student reviews | `reviews` route |
| `/blog` & `/blog/:slug` | Blog posts & admissions news | `blog` routes |
| `/visitors` | Visitor analytics report | `VisitorTracker`, `VisitorReport` |
| `/erasmus` | Erasmus Mundus & exchange | `erasmus` route |

## Core Libraries & Logic
- `src/lib/deadlines.ts` — Centralized deadline status, classification, sorting, countdown logic. **DO NOT MODIFY**.
- `src/lib/deadlines-merge.ts` — Merge logic for distinct admission rounds (requires date matching).
- `src/lib/cms-store.ts` — CMS configuration and content management.
- `src/lib/agentrouter.ts` — Chatbot transport (server-only).
- `src/lib/calls.ts` — Admission calls data fetching.
- `src/lib/scholarships.ts` — Scholarship data logic.
- `src/lib/readiness.ts` — Student readiness assessment.
- `src/lib/match.functions.ts` — Course matching logic.
- `src/lib/portal-api.ts` — Student portal API.
- `src/lib/admin-api.ts` — Admin dashboard API.
- `src/lib/seat-alerts-api.ts` — CEnT-S seat alerts.

## Shared UI Components
- `Button.tsx` — Primary/secondary buttons.
- `CallCard.tsx` — Deadline call display card.
- `DeadlineCountdownCard.tsx` — Countdown display for closing calls.
- `UniversityPhotoCard.tsx` — University showcase card with image.
- `UniversalSearchBar.tsx` — Global search across calls/universities.
- `Icons.tsx` — Lucide + custom icons.
- `Motion` components (`ScrollReveal`, `ImageReveal`, `StaggerContainer`, etc.).
- `engagement` components (`BookmarkButton`, `LivePulseStrip`, `ReadinessRing`).
- `FloatingWhatsApp`, `HelpMeBot`, `CookieConsent`, `VisitorTracker`.

## Data Sources
- `src/data/universities.json` — 47 universities with normalized fields.
- `src/data/programme-requirements.json` — Per-programme requirements.
- `src/data/requirements.json` — University-wide requirements.
- `src/data/scholarships.json` — DSU regional scholarship data.
- `src/data/city-life.json`, `src/data/uni-facts.json` — Student life content.
- `src/data/guides.ts` — Guide index and metadata.
- `src/data/editorial-assets.ts` — Hero images mapped to editorial sections.

## Animation & Motion
- `motion` (v15) used for `ScrollReveal`, `ImageReveal`, `ScrollStaggerGroup`, etc.
- `MotionConfig reducedMotion="user"` set in root.
- Existing motion is editorial/scroll-based; no heavy physics or spring animations.

## Authentication & Authorization
- Supabase auth via `@supabase/supabase-js`.
- Roles: `admin`, `counselor`, `student`.
- Server-only clients in `client.server.ts`.
- Protected routes: `/admin/*`, `/student/*`, `/login`.

## External Integrations
- **WhatsApp**: Business API via `buildWhatsappUrl` in `cms-store.ts`.
- **Supabase**: Database and auth.
- **CISIA/CEnT-S**: External exam seat data (partially implemented).
- **AbroadWithShariar**: Not yet integrated (future phase).

## Known Issues (from `CLOSING_SUMMARY.md`)
- **Fixed**: Deadline merge collapsed distinct rounds — fixed by requiring date matching.
- **Fixed**: Countdown threshold changed from 15 to 10 days.
- **Open**: AbroadWithShariar sync (Priority 3).
- **Open**: Messina card exclusion (Priority 4).
- **Open**: CISIA calendar + WhatsApp alerts (Priority 5).

## Testing
- Unit tests: `vitest` with `jsdom`, `@testing-library/react`.
- Key test files: `deadlines.test.ts`, `cents.test.ts`, `portal-api.test.ts`, etc.
- `npm run test` runs all tests.

## Build & Deployment
- `npm run build` → `vite build && node scripts/prepare-deploy.mjs`.
- Target: Cloudflare Workers (via Nitro).
- Output: `.output/`.
