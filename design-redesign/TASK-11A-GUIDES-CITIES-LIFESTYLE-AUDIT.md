# TASK 11A — Student Guides, Cities & Lifestyle Forensic Audit

**Audit Type:** READ-ONLY Forensic Audit  
**Branch:** `recovery/task-11-guides-cities-audit` (created from `e727868`, Task 10B.3)  
**Date:** 2026-12-11  
**Design References:** Riva, Quietude, Terrace, Spire (publicly accessible previews only; paid source code not inspected)

---

## 1. Git Preflight & Starting State

- **Repository Root:** `C:\Users\Asus\Music\study-in-italy-edu`
- **Starting Commit:** `e727868` (`recovery/task-10-student-portal-experience`)
- **Audit Branch:** `recovery/task-11-guides-cities-audit`
- **Working Tree:** No tracked modifications; 12 prior untracked audit reports in `design-redesign/` preserved untouched.

---

## 2. Route & Component Inventory

| Route | Route File | Primary Data Sources | Key Components / Patterns | Current Status |
|---|---|---|---|---|
| `/guides` | `src/routes/guides.index.tsx` | `src/data/guides.ts`, `universities.ts`, `callsQuery` | `Tilt3DCard`, `Ambient3DBackdrop`, `DepthSection`, `ScrollReveal` | Legacy pre-Task 03 UI; duplicate hero; wrong canonical URL (`/blog`); guide count mismatch (`23` vs `22`) |
| `/guides/$slug` | `src/routes/guides.$slug.tsx` | `src/data/guides.ts`, `EDITORIAL_IMAGES` | `Ambient3DBackdrop`, `ScrollReveal`, reading progress bar | Functional; unverified DSU/solvency/CIMEA figures without official source citations |
| `/cities` | `src/routes/cities.tsx` | `byCity()`, `universities` | `Tilt3DCard`, `Ambient3DBackdrop`, `UniversityRailGallery` | Legacy 3D tilt UI; links to `/blog/$slug` (47 links); ignores `city-life.json` |
| `/regions` | `src/routes/regions.tsx` | `byRegion()`, `scholarships.json` | `Tilt3DCard`, `Ambient3DBackdrop`, `DepthSection` | Legacy 3D tilt UI; links to `/blog/$slug` (47 links); blanket DSU guarantee |
| `/checklist` | `src/routes/checklist.tsx` | `universities.json`, `generateChecklist` (`checklist.functions.ts`) | `Ambient3DBackdrop`, `DepthSection`, `ReadinessRing` | Hydration mismatch warning on `<input>`; pre-Task 03 styling |
| `/cost-calculator` | `src/routes/cost-calculator.tsx` | `universities.json`, `calls.json`, hardcoded `CITY_PROFILES` & `REGION_DSU` | `Ambient3DBackdrop`, `DepthSection`, `ScrollReveal` | Unverified hardcoded DSU stipends (`€7,400–€8,500`) & tuition; links to `/blog/$slug` (47 links) |
| `/blog` | `src/routes/blog.index.tsx` | `universities.ts`, `guides.ts`, `callsQuery`, `scholarships.json` | `Tilt3DCard`, `Ambient3DBackdrop`, `BookmarkButton` | Redundant magazine/directory hub; hydration mismatch warning; 47 `/blog/$slug` links |
| `/blog/$slug` | `src/routes/blog.$slug.tsx` | `bySlug()`, `uniFacts`, `cityLife`, `callsQuery`, `scholarships.json` | `CallCard`, `Requirements`, `ReportProgram`, `ItalyMap` | Legacy university dossier route still linked by `/cities`, `/regions`, `/cost-calculator`, `/blog` |

---

## 3. Data-Source & Architecture Map

- **Guides (`src/data/guides.ts`):** `23` static TypeScript guide objects (`guideSlugs.length === 23`). No `source_url`, `verified_at`, or `academic_year` provenance metadata per guide. Completely static.
- **City Living (`src/data/city-life.json` + `src/data/student-life.ts`):** Covers only **5 cities** (`Milan`, `Rome`, `Turin`, `Bologna`, `Padua`). **35 of 40** cities in `universities.json` have no `city-life.json` entry (`missingCityLifeCities`). `FACTS_CHECKED_ON` is `"2026-12-02"`.
- **University Facts (`src/data/uni-facts.json`):** `47` records (`1:1` with `universities.json`), consumed by `/blog/$slug`.
- **Cost Calculator (`src/routes/cost-calculator.tsx`):** Hardcodes `CITY_PROFILES` (rent, transit, groceries), `REGION_DSU` (`annualStipend`), `standardTuition`, and `annualTuitionWithDsuEur: 156`. Uses `callsData.find((x) => x.university_slug === slug)` without `resolveCanonicalUniversitySlug()`, causing alias-slug universities to fall back to `€30`.
- **Deadlines Integration:** `/guides`, `/blog`, and `/blog/$slug` fetch `callsQuery` dynamically; `/cost-calculator` reads static `calls.json`.
- **Chatbot (`src/lib/bot-knowledge.ts`):** Still contains legacy `"€7,000 to €8,500/year"` DSU stipend assertion (tested in `src/lib/bot-api.test.ts:49`).

---

## 4. Content Verification & Provenance Matrix

| Location | Displayed Claim | Source / Date | Status | Assessment |
|---|---|---|---|---|
| `src/routes/guides.index.tsx:18` | `"Complete collection of 22 verified step-by-step guides"` | None | **Unsupported / Inaccurate** | `guides.ts` has `23` guides, not `22`, and none carry per-guide verification dates/sources. |
| `src/data/guides.ts:171-174` | `"Current CIMEA DiploMe Pricing (2025–2026 rates)"` (€300/€400/€150) | None | **Outdated** | References AY 2025–2026 alongside AY 2026/27 & AY 2027/28 elsewhere. |
| `src/data/guides.ts:136, 252` | `"€10,179.85/year"` financial solvency bank balance | None | **Needs External Verification** | Unverified threshold; must be checked against official Italian Embassy Dhaka / MAECI visa rules. |
| `src/data/guides.ts:431, 437, 441-446` | `"up to €7,171/year"`, `"AY 2027/28 national tiers"` (`€7,171.11` / `€4,190.71` / `€2,890.16`); `"Most Bangladeshi... easily qualify"` | None | **Unsupported** | No official MUR decree cited; conflicts with `cost-calculator.tsx` and Task 08B `scholarships.json` remediation. |
| `src/routes/cost-calculator.tsx:43-195` | `"AY 2026/27 – 2027/28 Verified Financial Benchmarks"`, `"Up to €8,500/yr Cash Living Grant"`, `REGION_DSU` (`€7,400–€8,500`), `CITY_PROFILES`, `€156` statutory stamp | None | **Unsupported / Contradictory** | Directly contradicts `guides.ts` (`€7,171.11`) and reintroduces the `€8,500`/`€7,800` figures removed from `/scholarships` in Task 08B. |
| `src/routes/regions.tsx:36` | `"Each Italian region operates its own DSU welfare agency providing 100% tuition waivers and annual living grants."` | None | **Ambiguous / Overstated** | Ignores ISEE/merit eligibility, regional call rules, and regions without verified active calls. |
| `src/lib/bot-knowledge.ts` (`bot-api.test.ts:49`) | `"€7,000 to €8,500/year"` DSU stipend | None | **Unsupported** | Legacy unverified DSU range still present in chatbot responses. |
| `src/data/city-life.json` & `guides.ts:518` | Part-time work: `20 hrs/week` (`1,040 hrs/year`, Legislative Decree 286/98); wages `€9–€14/hr` | Decree cited for hours; none for wages | **Partially Supported / Unverified Wages** | Statutory hours align with D.Lgs. 286/98; net hourly wages and city rents (`single_room`, `shared_room`) lack source URLs/dates. |

---

## 5. UI/UX, Responsive, Accessibility & Runtime Findings

Evaluated via Playwright across `1440×900`, `768×1024`, and `390×844` (plus `prefers-reduced-motion: reduce` on `/guides`):

- **Horizontal Overflow:** `0` routes had horizontal overflow (`scrollWidth === clientWidth` on all 24 viewport captures).
- **Broken Images:** `0` broken `<img>` elements (`brokenImgs: []` across all routes).
- **Visual Hierarchy & Duplicate Heroes (`guides-desktop-1440.png`, `cities-desktop-1440.png`, `cost-calculator-desktop-1440.png`):** All three routes render a full-width dark photographic page hero *and* a second large hero heading block immediately below it.
- **Legacy Pre-Task 03 Visual Language:** `/guides`, `/cities`, `/regions`, `/checklist`, `/cost-calculator`, and `/blog` still use `Tilt3DCard` (`maxTilt`), `Ambient3DBackdrop`, and `DepthSection` instead of the Task 03 warm ivory editorial system (`#FAF9F6`) used on `/`, `/universities`, `/deadlines`, `/scholarships`, `/cents-seat-tracker`, and `/student`.
- **Route Fragmentation (`/blog/$slug` vs `/universities/$slug`):** `/cities`, `/regions`, `/cost-calculator`, and `/blog` each emit **47** links to `/blog/$slug` instead of canonical `/universities/$slug`.
- **SEO Canonical Defect:** `src/routes/guides.index.tsx:26` sets `<link rel="canonical" href="https://it.alii.uk/blog" />` instead of `https://it.alii.uk/guides`.
- **Hydration Warnings:** Playwright recorded React hydration mismatch console errors (`style={{caret-color:"transparent"}}`) on `/checklist` and `/blog`.
- **Search/Checklist Interaction Observations:** On `/guides`, typing `"xyznonexistent123"` into the search input left `29` `/guides/` links in the DOM (sidebar/featured links remain outside the filtered grid). On `/checklist`, clicking the submit button rendered `0` native `<input type="checkbox">` controls before/during generation.

### Screenshot Evidence (`C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task11a\`)
- `guides-{desktop-1440,tablet-768,mobile-390}.png`
- `guide-dsu-{desktop-1440,tablet-768,mobile-390}.png`
- `cities-{desktop-1440,tablet-768,mobile-390}.png`
- `regions-{desktop-1440,tablet-768,mobile-390}.png`
- `checklist-{desktop-1440,tablet-768,mobile-390}.png`
- `cost-calculator-{desktop-1440,tablet-768,mobile-390}.png`
- `blog-{desktop-1440,tablet-768,mobile-390}.png`
- `blog-polimi-{desktop-1440,tablet-768,mobile-390}.png`

---

## 6. Prioritized Remediation Backlog

| Priority | Category | Affected Scope | Issue & Root Cause | Recommended Fix | Needs External Verification? |
|---|---|---|---|---|---|
| **Critical** | Content / Provenance | `cost-calculator.tsx`, `guides.ts`, `bot-knowledge.ts`, `regions.tsx` | Conflicting, unverified DSU stipends (`€8,500`, `€7,800`, `€7,171.11`) and `"Verified Financial Benchmarks"` claims | Replace hardcoded figures with verified regional ranges or honest "depends on regional call / ISEE" estimates; remove unverified `€8,500`/`€7,171` promises | **Yes** (official regional DSU bandi & MUR decrees) |
| **High** | Routing / Architecture | `cities.tsx`, `regions.tsx`, `cost-calculator.tsx`, `blog.index.tsx` | 47 links per page point to `/blog/$slug` instead of canonical `/universities/$slug` | Update all university links to `/universities/$slug` | No |
| **High** | Content / Provenance | `guides.ts` (`136`, `171`, `252`) | Stale `2025–2026` CIMEA label and unverified `€10,179.85` visa solvency figure | Verify current CIMEA DiploMe fees & Italian Embassy Dhaka financial solvency threshold; add `verified_at` & `source_url` to guides | **Yes** (CIMEA & Embassy Dhaka / VFS) |
| **High** | Data Coverage | `city-life.json` vs `universities.json` | Only `5` of `40` university cities have `city-life.json` data; `/cities` ignores `city-life.json` | Surface verified `city-life.json` data on `/cities` and show honest "City living profile not yet published" for the remaining 35 cities | Optional (if expanding cities) |
| **Medium** | SEO & Metadata | `guides.index.tsx` (`18`, `26`) | Canonical points to `/blog`; meta says `"22 verified"` when there are `23` guides | Fix canonical to `https://it.alii.uk/guides` and derive count dynamically from `guides.length` | No |
| **Medium** | Data Integrity | `cost-calculator.tsx:151` | `getApplicationFee()` skips `resolveCanonicalUniversitySlug()` | Reuse `getLiveUniversityFee()` / `resolveCanonicalUniversitySlug()` | No |
| **Medium** | UI / Visual | `/guides`, `/cities`, `/regions`, `/checklist`, `/cost-calculator` | Duplicate hero headings, `Tilt3DCard`, `Ambient3DBackdrop` | Redesign with Task 03 warm ivory editorial system (`#FAF9F6`) and single clear hero | No |
| **Low** | Runtime / SSR | `/checklist`, `/blog` | React hydration mismatch warning on `<input>` (`caret-color: transparent`) | Remove mismatched inline style / client-only attribute discrepancy | No |

---

## 7. Explicit Limitations & Items Not Verified

- Paid design reference source code (Riva, Quietude, Terrace, Spire) was not inspected.
- External official websites (CIMEA, Embassy of Italy in Dhaka, regional DSU agencies, municipal transit operators) were not fetched or verified during this read-only audit; all external verification items are flagged in Section 6.
- Production Cloudflare D1/Supabase live data was not queried.
