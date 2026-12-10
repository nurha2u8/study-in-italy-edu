# TASK 08B — Scholarships & Regional DSU Recovery and Editorial Redesign

**Date:** 2026-12-10
**Branch:** `recovery/task-08-scholarships` (branched from `2b6cbc1`)
**Predecessor Audit:** `design-redesign/TASK-08A-SCHOLARSHIP-FORENSIC-AUDIT.md`

---

## 1. Git Preflight & Branch State

- Created `recovery/task-08-scholarships` directly from commit `2b6cbc1` (`feat(deadlines): recover canonical slug mapping, 15-day countdown, and editorial /deadlines UI`).
- Preserved all prior untracked audit reports in `design-redesign/` and did not modify database migrations, Wrangler schedules, or unrelated routes.

---

## 2. Official Regional DSU Source Verification

All `21` `portal_url` endpoints in `src/data/scholarships.json` were checked read-only via HTTP `GET` (`8000ms` timeout) on `2026-12-10`:

- **17 / 21 portals returned HTTP `200`:**
  - `13` landing pages referenced `2026/27` (`schol-1` ESU Padova, `schol-3` EDISU Pavia, `schol-5` ADISU Puglia, `schol-6` EDISU Piemonte, `schol-8` ERDIS Marche, `schol-9` ADISURC Campania, `schol-10` ERSU Catania, `schol-11` DSU Toscana, `schol-12` ALISEO Liguria, `schol-14` ERSU Palermo, `schol-15` Opera Universitaria Trento, `schol-18` ERSU Sassari, `schol-19` ERSU Messina).
  - `2` pages (`schol-11` DSU Toscana, `schol-19` ERSU Messina) included `2027/28` text on their portal, without confirmed `2027-05-29`..`2027-08-31` call schedules.
  - `4` portals returned HTTP `200` without `26/27` or `27/28` on their landing page (`schol-2` ER.GO Emilia-Romagna, `schol-4` Politecnico di Milano accommodation, `schol-20` Università della Calabria, `schol-21` University of Basilicata).
- **1 / 21 returned HTTP `403`:** `schol-7` DiSCo Lazio (`403 Forbidden`).
- **3 / 21 timed out (`>8s`):** `schol-13` Abruzzo, `schol-16` Friuli-Venezia Giulia, `schol-17` Umbria.
- **Conclusion:** None of the `21` records have officially verified `2027/28` call deadlines. Legacy `2027-05-29`..`2027-08-31` dates in `src/data/scholarships.json` remain unverified placeholder dates and are never presented as confirmed active calls.

---

## 3. Data Model & Provenance Repairs

### `src/data/scholarships.json`
- Preserved all `21` original agency records, `18` regions, `47` `university_slugs`, and legacy `open_date` / `close_date` / `notes` fields.
- Added provenance fields to each record:
  - `agency_name`
  - `scholarship_type`: `"Regional DSU"`
  - `academic_year`: `null` (never guessed)
  - `source_url`: official `portal_url`
  - `verified_at`: `"2026-12-10"` for the `17` portals returning HTTP `200`, `null` for the `4` blocked/timeout portals
  - `verification_status`: `"unverified"` across all `21` call schedules

### `src/lib/scholarships.ts`
- Added `VerificationStatus`, `ScholarshipSourceKind`, `ScholarshipFeedResult`, `normalizeScholarshipRow()`, `getNormalizedFallbackScholarships()`, `listScholarshipsWithMeta()`, and `scholarshipsFeedQuery` while preserving `listScholarships` and `scholarshipsQuery` for backward compatibility.
- Kept the Supabase `regional_scholarships` query limited to existing columns (`id,agency,region,university_slugs,portal_url,open_date,close_date,notes`) so no database migration is required.
- Enforced fail-closed call-date gating: `application_start` and `application_end` are populated only when `verification_status === "officially_verified"` AND `academic_year` is non-null; otherwise they resolve to `null` and classify as `"tba"` (`TBA / Unverified`) via `classifyDeadline()`.

---

## 4. UI & Route Repairs (`src/routes/scholarships.tsx`, `__root.tsx`, `page-hero-defaults.ts`)

1. **Removed duplicate dark hero & blank initial state:** Added `"/scholarships"` to the `PageVideoHero` suppression list in `src/routes/__root.tsx:197` and updated `src/lib/page-hero-defaults.ts:117-129` so `/scholarships` renders a single immediate-visibility (`opacity: 1`) Warm Ivory Editorial Hero using `EDITORIAL_IMAGES.scholarshipLibrary`.
2. **Removed unsupported grant caps:** Removed `€8,500/year`, `~€7,800/yr`, and `€7,171/year` claims from `/scholarships` metadata, hero, benefit cards, and `page-hero-defaults.ts`; replaced them with an explanation that DSU benefits depend on each region's annual *Bando* and individual ISEE Parificato assessment. *(Note: Other site routes such as `cost-calculator.tsx`, `guides.ts`, `blog.*`, and `bot-knowledge.ts` were left untouched per Task 08B page scope.)*
3. **Fixed dataset metrics & scope honesty:** Dynamically displays `21` DSU Agencies, `18` Italian Regions (replacing hardcoded `15`), `47` Universities Linked, and `0` Confirmed Active Calls, plus a transparent provenance banner distinguishing Supabase vs. local fallback data. Removed fake zero-count type tabs (`University Tuition Waiver`, `Merit-Based`, `Other Funding`) and labeled dataset scope honestly as Regional DSU agencies only.
4. **Fixed filter & status classification:** Wired search (agency, region, university name), Region select, Portal Check filter (`17` reachable vs. `4` blocked/timeout), and the five official `classifyDeadline()` status filters (`Closing Soon`, `Opened`, `Opening Soon`, `TBA / Unverified`, `Ended`) with active counts, Reset action, and accessible empty state.
5. **Removed broken Tailwind classes & duplicate bottom grid:** Removed literal `text-slate-900` / `text-slate-300` tab text, `bg-{b.color}-50` dynamic class strings, and the duplicate 21-card bottom grid. Region-grouped cards link cleanly to `/universities/$slug` and official agency portals, with `/consultation` and `/deadlines` CTAs.

---

## 5. Verification Results

### Playwright Browser Verification (`http://localhost:8080/scholarships`)
| Viewport | ScrollWidth / InnerWidth | Horizontal Overflow | Console Errors | Failed Requests | Broken Images | Hero Opacity |
|---|---|---|---|---|---|---|
| `1440×900` (`desktop`) | `1440 / 1440` | `false` | `0` | `0` | `0` | `1` |
| `768×1024` (`tablet`) | `768 / 768` | `false` | `0` | `0` | `0` | `1` |
| `390×844` (`mobile`) | `390 / 390` | `false` | `0` | `0` | `0` | `1` |
| `360×800` (`mobile-360`) | `360 / 360` | `false` | `0` | `0` | `0` | `1` |
| `1440×900` (`reduced-motion`) | `1440 / 1440` | `false` | `0` | `0` | `0` | `1` |

- **Interactive checks on `1440×900`:**
  - Search `"Padua"` → `1` agency (`ESU`, Veneto).
  - Region `"Sicily"` → `3` agencies.
  - Portal filter `"Blocked / Timeout"` → `4` agencies.
  - Status `"Opened"` → `0` agencies + visible empty state `"No regional DSU agencies match your filters"`.
  - `"Reset all filters"` → restores `21` agencies.
  - University pill link → `/universities/laquila`; consultation CTA → `/consultation`.
- **Visual inspection:** Verified `scholarships-desktop-top.png` and `scholarships-mobile.png` via `read_file`; warm ivory editorial layout, crisp serif headings, and `eurobangla-scholarship-library.webp` render cleanly with zero clipping or dark-hero overlap.

### Automated Checks
- `npx tsc --noEmit`: **PASS** (exit code `0`).
- `npm run lint`: **PASS** (exit code `0`, `0` errors, `8` pre-existing warnings in unrelated files).
- `npm test`: `314 passed, 2 failed (316 total)` across `29` test files:
  - `src/lib/scholarships.test.ts`: **4 / 4 passed** (verifies `21` agencies, `18` regions, `47` universities, fail-closed `2027` date gating, and verified-call promotion).
  - `src/lib/seat-alerts-api.test.ts`: **2 pre-existing date-sensitive failures** (`scheduled seat checker detects newly open CISIA @CASA seats...` and `enforces per-subscriber notified_sessions idempotency...`, `expected +0 to be 1`), unrelated to scholarship changes and left untouched per Task 08B scope.
- `npm run build`: **PASS** (exit code `0`, client + Nitro server build succeeded).

---

## 6. Remaining Scope & Next Steps

- Other routes (`cost-calculator.tsx`, `guides.ts`, `blog.*`, `bot-knowledge.ts`) still reference historical `€7,171`–`€8,500` figures outside `/scholarships`; address those in their respective page tasks.
- Awaiting user approval before starting Task 09.
