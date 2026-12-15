# T6 — /scholarships research and design decisions

Date: 2026-12-13 · Branch `recovery/local-sync-2026-12-12` · Base commit `93cadd9`

Existing Brandmotion notes (`brandmotion-analysis/QUIETUDE-MEDITATION.md`, `SPIRE-PRODUCTIVITY.md`,
`TERRACE-REALTY.md`, `STUDY-IN-ITALY-ADAPTATION.md`) already describe all three references section by
section. This file records only what those notes do not cover for a scholarship page, and the decisions.

## 1. New reference findings (from the existing keyframes)

| Reference | Frame | Pattern relevant to DSU | Adopted as |
|---|---|---|---|
| Terrace | `TERRACE/frames/16_14p0s.jpg` | "People who live there": one card per region, region subtitle, small chips, a count, one quiet action link at the bottom. | Agency card: region kicker, agency name, covered-university chips with count, one "Official portal" link. |
| Terrace | `TERRACE/frames/13_11p0s.jpg` | The money figure sits next to its disclaimer ("An estimate with today's average…"), never alone. | National minimums shown in one table with the decree, year and "your bando decides" note beside it. No dark island: daylight table. |
| Quietude | `QUIETUDE/frames/11_9p0s.jpg` | One single-line pill filter beside the chapter title; cards below. | Directory: one search field, a region select and status pills on one row; zero-count statuses are hidden. |
| Spire | `SPIRE/frames/10_8p0s.jpg` | Hairline 4-column figure strip, each number with a one-line explanation. | Hero facts strip (same `dl` pattern as /deadlines). |

## 2. Audit of the previous page (measured at 1024px, local Supabase feed)

- Total height **11,722px**; 4 H2s; **its own H1** in the body, because `__root.tsx` excludes `/scholarships`
  from the global header, so the page never used the T3 daylight header.
- Hero repeated the hero subtitle's hard-coded "21 agencies / 18 regions" while the live feed returned
  **33 rows** (see §5), so the page could contradict itself.
- "Confirmed Active Calls: 0" was a headline metric: true, but it reads as a failure, not guidance.
- The provenance line hard-coded "10 Dec 2026" and said every unchecked portal "timed out or blocked";
  for database rows that were never checked that is not accurate.
- Benefits and the Bangladesh checklist were good content but sat beside each other as two cards;
  no explanation of *how* the university, the regional agency and the CAF relate, no eligibility
  section, no timeline. The timeline and documents existed only inside `/guides/scholarship-dsu`.
- Directory: 18 region headings each with 1–3 two-column cards — long scrolling with little scanning value.

## 3. Decisions

| Area | Decision |
|---|---|
| Page H1 | Render `PageVideoHero routePath="/scholarships" headingAs="h1"` inside the route (same pattern as `/deadlines`); body starts at H2. Root exclusion list untouched. |
| Hero subtitle | Removed the hard-coded counts from the default subtitle in `page-hero-defaults.ts`; real counts move into the hero facts strip. |
| Facts strip | 4 computed figures: agencies listed, regions, universities linked, portals reachable at last check. |
| Order | 01 How DSU works → 02 What it can cover → 03 Who can apply → 04 Timeline → 05 Documents → 06 Find your agency → 07 Next steps. Hero has jump links straight to 05 and 06 for returning students. |
| 01 How it works | Three actors, three jobs: university (admission and enrolment), regional agency (bando, ranking, payment), CAF (ISEE Parificato). Plus what DSU is *not*: not merit-only, not automatic, not the university application, not MAECI or university merit awards. |
| 02 Benefits | Kept the four existing benefit pillars, shortened. Added the MUR national-minimum table from the existing `MUR_DSU_REFERENCE_MINIMUMS` constant (`src/lib/cost-calculator.ts`, verified in TASK-11B.1), labelled as a national minimum reference, not a promise. |
| 03 Eligibility | Four considerations without thresholds: covered university and enrolment, family economic condition via ISEE Parificato, yearly application, credits to keep. Each points to "the bando decides". |
| 04 Timeline | Seven stages taken from `/guides/scholarship-dsu`, with its "typically" month ranges, plus the live status: how many agency calls are confirmed now (computed by `classifyDeadline`). |
| 05 Documents | Existing Bangladesh checklist kept word for word, plus the passport and admission summary item from the guide. Image: `studentVisaDocuments` (passport and forms on a desk) — the library photo is already the hero poster and the financial-planning photo is used on the homepage. |
| 06 Directory | Flat 3-column card grid sorted by region (region is the card kicker), search by agency, region or university, region select, portal-check select and status pills with counts. All existing filters kept; empty state kept. Provenance line now computes the latest check date from the data. |
| 07 Next steps | Full guide, cost calculator, deadlines, consultation. Existing CTA destinations (`/consultation`, `/deadlines`, `/cost-calculator`) unchanged. |
| Homepage overlap | Homepage chapter 05 only says DSU exists and links here. This page explains mechanics, eligibility, timeline and documents. |

## 4. Factual sources used

| Content | Source in the project | Upstream |
|---|---|---|
| Agency list, regions, universities, portals, check date | `scholarshipsFeedQuery` (Supabase `regional_scholarships`, fallback `src/data/scholarships.json`) | Agency portals (TASK-08C table) |
| Call status per agency | `classifyDeadline` over `application_start/end`, which `normalizeScholarshipRow` leaves null unless officially verified | — |
| National minimums €7,171.11 / €4,190.71 / €2,890.16 (AY 2026/27) | `MUR_DSU_REFERENCE_MINIMUMS` | MUR Decreto Direttoriale n. 175 (TASK-11B.1) |
| Benefit types, timeline stages and month ranges, documents | Existing `/scholarships` copy and `src/data/guides.ts` → `scholarship-dsu` | Regional bandi (as summarised in the guide) |

## 5. Factual gaps and defects found (documented, not fixed — outside T6 scope)

1. **Duplicate agencies in the live feed — fixed in the follow-up commit.** `listScholarshipsWithMeta`
   added every bundled row whose `agency` string differed from a database row, so the feed showed 33 rows
   (`ESU` beside `ESU Padova/Venezia/Verona`, `ADSU` beside `ADSU L'Aquila / Teramo`, `ARDIS` beside
   `ARDIS FVG`, `ADISU RC` beside `ADISURC`, `ERSU Cagliari` beside `ERSU Sassari`, `DSU PoliMi`,
   `Opera Universitaria`, `DSU Calabria`, `DSU Basilicata`). The database (24 rows, UUID ids) is now
   authoritative: `mergeScholarshipSources` adds a bundled row only if it covers a university no database
   row in the same region covers. All 9 near-duplicates were fully covered, so the feed is 24 rows and
   still covers all 47 bundled universities. Database rows also inherit the bundled portal check date, but
   only when region and portal URL (host without www + path) match exactly — 11 of 24 now show a check
   date (was 7 of 33); the database name is kept; `ESU Padova` and `ERSU Sassari` do not, because the bundle checked a different page.
   No data file, database row or migration was changed.
2. **ISEE ceiling conflict — reconciled, copy left for owner review.**
   | Where | Figure | Status |
   |---|---|---|
   | TASK-11B.1 audit; Italian press (pmi.it, studentville.it, informazionefiscale.it) | €28,339.88 ISEE / €61,608.48 ISPE, AY 2026/27, MUR Decreto Direttoriale n. 176 of 10 Feb 2026 (2025/26 was €27,948.60) | Best-supported national **maximum**; regions may set lower limits. Primary MUR page not readable (bot check, 403) on 2026-12-13. |
   | `src/data/guides.ts:461` (scholarship-dsu guide) and `src/lib/bot-knowledge.ts:204, 1057` (chatbot) | "under €25,000–€27,000" | Unsourced, below even last year's national ceiling; could discourage eligible students. Needs owner decision: replace with the national maximum plus "your region may set a lower limit". |
   | `src/data/scholarships.json` `notes` | "< €25,000" | Not rendered anywhere; template text. |
   /scholarships still shows no threshold.
3. **No call is confirmed for 2027/28.** All rows are `unverified` with `academic_year: null`; the page
   says so instead of showing template dates.
4. **Credit rule.** The guide states "usually 20 CFU by August 10" as law; the page only says each bando
   sets the credits needed, until that figure is sourced.
5. **Portal targets.** DSU PoliMi, DSU Calabria and DSU Basilicata point to university pages, not DSU
   call pages (TASK-08C). Shown as-is.

## 6. Results (local dev server, live local Supabase feed of 33 rows)

| Width | Before | After (default) | Notes |
|---|---|---|---|
| 1440px | — | 6,410px | No horizontal overflow; timeline reads down two columns. |
| 1024px | 11,722px | 7,513px | — |
| 768px | — | ~13,700px before the card limit | Filters fixed to two columns after a clipped select was found. |
| 390px | 21,267px (all cards) | 13,018px | "Show all 33 agencies" reveals the rest (21,097px). |

- One H1 (page header); 7 H2 chapters with H3s inside. Card limit applies only while no search or filter is active.
- Focus: Tab shows a 2px #9A4319 outline with a 2px offset. Interactive targets are 32px or taller (filters and links 44px).
- Contrast: kicker 5.14, region kicker, portal link and CTA 5.41, TBA badge 6.87, body copy 7.18–7.56, active pill 17.74.
- Reduced motion: no new animation; hover transitions are cancelled by the global rule and the header video already respects it.
- Tests: `src/routes/scholarships.test.tsx` (new, 5), `PageVideoHero.test.tsx` (guard now includes `/scholarships`), `scholarships.test.ts`, `app-routing.test.tsx`, `admin-cms.test.ts`: 32 pass. `tsc`, ESLint on the changed files and `vite build` are clean.
