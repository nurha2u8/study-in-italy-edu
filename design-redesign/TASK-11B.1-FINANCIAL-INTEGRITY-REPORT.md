# TASK 11B.1 — Financial Data Integrity & University Link Recovery Report

**Branch:** `recovery/task-11-financial-integrity` (branched from `65541a3`)  
**Scope:** Official verification and remediation of DSU, CIMEA, and visa financial claims, chatbot knowledge consistency, and canonical `/universities/$slug` link recovery.  
**Status:** Complete — all unverified `€8,500`/`€7,500` DSU promises removed, CIMEA/visa claims qualified with official sources, all university links migrated to `/universities/$slug`, regression tests and sequential suite passing.

---

## 1. Official Source Verification & Financial Claims Matrix

| Topic | Official Primary Source & Reference | Verified Values / Rules | Claims Removed or Qualified |
|---|---|---|---|
| **DSU National Minimums** | Italian Ministry of University and Research (MUR) — *Decreto Direttoriale n. 175* & *n. 176* (AY 2026/27), `https://www.mur.gov.it` | AY 2026/27 national minimums: **€7,171.11/yr** (*Fuori Sede*), **€4,190.71/yr** (*Pendolare*), **€2,890.16/yr** (*In Sede*); national access ceilings: **€28,339.88 ISEE** / **€61,608.48 ISPE**. Regional bands and AY 2027/28 calls vary per agency. | Removed unverified `€7,400–€8,500`, `Up to €8,500/yr Cash Living Grant`, `"Verified Financial Benchmarks"` (`cost-calculator.tsx`), `€7,500–€8,500/yr` (`Navigation.tsx`, `HomeExtras.tsx`, `subject-details.ts`), `€7,000–€8,500` (`blog.index.tsx`, `blog.$slug.tsx`, `bot-knowledge.ts`), and blanket regional guarantees (`regions.tsx`, `guides.ts`). |
| **CIMEA DiploMe Fees** | Official CIMEA DiploMe (`https://www.cimea.it/EN/`, `https://www.cimea-diplome.it/`) | **€150** Statement of Comparability (60 working days); **€300** Comparability + Verification bundle (60 working days); **+€100** optional Urgent Comparability add-on (30 working days). | Removed stale `"2025–2026 rates"` label and unverified `"(total €400)"` flat bundle claim in `src/data/guides.ts:171-174`; linked directly to `cimea-diplome.it`. |
| **Visa Financial Solvency** | Italian Ministry of Foreign Affairs / Interior Directive 1.3.2000 (`https://www.esteri.it`, `https://www.universitaly.it`) | Base Directive 1.3.2000 subsistence formula is **€467.65/month (€6,079.45/year)**; higher local thresholds such as **€10,179.85/year** are cited on recent Bangladesh cycles, but no direct Embassy Dhaka PDF confirming `€10,179.85` for AY 2027/28 was retrieved. | Qualified all `€10,179.85/year` and `€6,000–€8,500` mentions across `guides.ts`, `faq.ts`, `HomeExtras.tsx`, `cost-calculator.tsx`, `checklist.functions.ts`, and `bot-knowledge.ts` to instruct students to verify the active Italian Embassy in Dhaka / VFS Global checklist. |

---

## 2. Files Updated for Financial & Bot Consistency

- [src/data/guides.ts](file:///c:/Users/Asus/Music/study-in-italy-edu/src/data/guides.ts): Updated CIMEA pricing heading/urgent note, qualified visa solvency thresholds, aligned `scholarship-dsu` to MUR AY 2026/27 DD n. 175 minimums, and removed `"easily qualify"` guarantees.
- [src/routes/cost-calculator.tsx](file:///c:/Users/Asus/Music/study-in-italy-edu/src/routes/cost-calculator.tsx): Replaced `REGION_DSU` hardcoded `€7,400–€8,500` values with the MUR AY 2026/27 national minimum reference (`7171`), replaced `"Verified Financial Benchmarks"` and `"Up to €8,500/yr Cash Living Grant"`, qualified Embassy Dhaka solvency notice, and fixed `getApplicationFee()` to use `resolveCanonicalUniversitySlug()`.
- [src/routes/regions.tsx](file:///c:/Users/Asus/Music/study-in-italy-edu/src/routes/regions.tsx): Replaced blanket DSU guarantee with accurate regional-call / ISEE-eligibility guidance.
- [src/components/Navigation.tsx](file:///c:/Users/Asus/Music/study-in-italy-edu/src/components/Navigation.tsx), [src/components/HomeExtras.tsx](file:///c:/Users/Asus/Music/study-in-italy-edu/src/components/HomeExtras.tsx), [src/data/faq.ts](file:///c:/Users/Asus/Music/study-in-italy-edu/src/data/faq.ts), [src/lib/checklist.functions.ts](file:///c:/Users/Asus/Music/study-in-italy-edu/src/lib/checklist.functions.ts), [src/data/subject-details.ts](file:///c:/Users/Asus/Music/study-in-italy-edu/src/data/subject-details.ts), [src/routes/blog.index.tsx](file:///c:/Users/Asus/Music/study-in-italy-edu/src/routes/blog.index.tsx), [src/routes/blog.$slug.tsx](file:///c:/Users/Asus/Music/study-in-italy-edu/src/routes/blog.$slug.tsx): Removed all unverified `€8,500` / `€7,500` promises and unified DSU/visa guidance.
- [src/lib/bot-knowledge.ts](file:///c:/Users/Asus/Music/study-in-italy-edu/src/lib/bot-knowledge.ts) & [src/lib/bot-api.test.ts](file:///c:/Users/Asus/Music/study-in-italy-edu/src/lib/bot-api.test.ts): Updated all English and Bengali chatbot fallback templates and system prompt instructions to match the public pages (`0` remaining `€8,500` / `€৮,৫০০` strings).

---

## 3. Canonical University Link Recovery (`/universities/$slug`)

Migrated all 11 university-link occurrences from legacy `/blog/$slug` to canonical `/universities/$slug`:

- [src/routes/cities.tsx](file:///c:/Users/Asus/Music/study-in-italy-edu/src/routes/cities.tsx) (47 links per page)
- [src/routes/regions.tsx](file:///c:/Users/Asus/Music/study-in-italy-edu/src/routes/regions.tsx) (47 links per page)
- [src/routes/cost-calculator.tsx](file:///c:/Users/Asus/Music/study-in-italy-edu/src/routes/cost-calculator.tsx) (47 links per page)
- [src/routes/blog.index.tsx](file:///c:/Users/Asus/Music/study-in-italy-edu/src/routes/blog.index.tsx) (47 links per page)
- [src/routes/index.tsx](file:///c:/Users/Asus/Music/study-in-italy-edu/src/routes/index.tsx)
- [src/routes/finder.tsx](file:///c:/Users/Asus/Music/study-in-italy-edu/src/routes/finder.tsx) (2 occurrences)
- [src/routes/eligibility.tsx](file:///c:/Users/Asus/Music/study-in-italy-edu/src/routes/eligibility.tsx)
- [src/routes/map.tsx](file:///c:/Users/Asus/Music/study-in-italy-edu/src/routes/map.tsx)
- [src/components/SubjectDetailModal.tsx](file:///c:/Users/Asus/Music/study-in-italy-edu/src/components/SubjectDetailModal.tsx)
- [src/components/ui/university-photo-card.tsx](file:///c:/Users/Asus/Music/study-in-italy-edu/src/components/ui/university-photo-card.tsx)

---

## 4. Verification Results

- **New Regression Suite ([src/lib/financial-integrity.test.ts](file:///c:/Users/Asus/Music/study-in-italy-edu/src/lib/financial-integrity.test.ts)):** Verifies zero `/blog/$slug` links and zero unverified `€8,500` / `"Verified Financial Benchmarks"` claims across all `src/**/*.{ts,tsx}` files (`2/2` passed).
- **Playwright Browser Verification (`1440×900`):** Verified `/guides`, `/guides/scholarship-dsu`, `/cities`, `/regions`, `/checklist`, `/cost-calculator`, `/blog`, `/universities/polimi`, `/universities/bologna`, `/universities/sapienza`:
  - `hasOverflow: false`, `brokenImgs: []`, `blogSlugLinksCount: 0`, `hasUnverified8500: false`, `pageErrors: []` across all 10 routes.
  - `uniSlugLinksCount: 47` confirmed on `/cities`, `/regions`, `/cost-calculator`, and `/blog`.
  - Screenshots saved in `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task11b1\`.
- **Sequential Suite (after final edit):**
  - `npx tsc --noEmit` — **PASS** (`0` errors)
  - `npm run lint` — **PASS** (`0` errors, `8` pre-existing warnings in unrelated files)
  - `npm test` — **PASS** (`31` test files, `328/328` tests passed)
  - `npm run build` — **PASS** (Vite client + Nitro SSR build succeeded)

### Remaining Risks
- Direct Embassy of Italy in Dhaka / VFS Global PDF verification for the AY 2027/28 bank-solvency amount should be re-checked when the AY 2027/28 embassy circular is published.
- Visual/editorial redesign of `/guides`, `/cities`, `/regions`, `/checklist`, and `/cost-calculator` remains scoped for **Task 11B.2**.
