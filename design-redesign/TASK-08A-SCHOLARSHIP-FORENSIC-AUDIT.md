# TASK 08A — Scholarships & DSU Data Forensic Audit

- **Project:** `C:\Users\Asus\Music\study-in-italy-edu`
- **Branch:** `recovery/task-08-scholarships-audit`
- **Base Commit:** `2b6cbc1`
- **Audit Mode:** Strictly READ-ONLY (zero code, style, test, or data modifications)

---

## 1. Repository State — **PASS**

- **Current Branch:** `recovery/task-08-scholarships-audit`
- **Base Commit:** `2b6cbc1` (`feat(deadlines): recover canonical slug mapping, 15-day countdown, and editorial /deadlines UI`)
- **Untracked Reports Preserved:** `TASK-01`, `TASK-02.1`, `TASK-02.3`, `TASK-03.1`, `TASK-06.1`, `TASK-07A`, `TASK-07C`

---

## 2. Actual Route & Component Architecture — **PASS**

- **Route:** `src/routes/scholarships.tsx` (`createFileRoute("/scholarships")`, loader ensures `scholarshipsQuery`).
- **Data Loader:** `src/lib/scholarships.ts` (`listScholarships`, `scholarshipsQuery`, `ScholarshipRow`).
- **Fallback Dataset:** `src/data/scholarships.json`.
- **Related Helpers:** `bySlug`, `universities` (`src/data/universities.ts`), `getCallStatusDetail`, `daysLeft` (`src/lib/deadlines.ts`).

---

## 3. Supabase / D1 / JSON Source Architecture — **PARTIALLY VERIFIED**

- **D1:** Scholarships are **not** stored in D1 (`0` D1 scholarship tables).
- **Supabase (`regional_scholarships`):** `listScholarships()` (`src/lib/scholarships.ts:43-68`) queries `regional_scholarships` when `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` are set, and merges missing agencies from `scholarships.json`. Production Supabase contents are **NOT VERIFIED** (no production query executed; local dev has no Supabase credentials so `listScholarships()` falls back to `src/data/scholarships.json`).
- **UI Provenance Gap:** `scholarships.tsx` does **not** indicate whether data came from live Supabase or the local `scholarships.json` fallback.

---

## 4. Actual Record Counts (`src/data/scholarships.json`) — **PASS**

- **Total Records:** `21`
- **Unique Regions:** `18` (`Veneto`, `Emilia-Romagna`, `Lombardy`, `Apulia`, `Piedmont`, `Lazio`, `Marche`, `Campania`, `Sicily`, `Tuscany`, `Liguria`, `Abruzzo`, `Trentino-Alto Adige`, `Friuli-Venezia Giulia`, `Umbria`, `Sardinia`, `Calabria`, `Basilicata`) — contradicts `scholarships.tsx:160` which hardcodes `"Across 15 Italian regions"`.
- **Unique Agencies:** `21`
- **Unique Linked Universities (`university_slugs`):** `47` (`missingUnisInDir: []` — all 47 resolve in `universities.json`).
- **Records with `portal_url`:** `21 / 21`
- **Records with `open_date` & `close_date`:** `21 / 21` (`2027-05-29` through `2027-08-31`)
- **Records with `academic_year` / `verified_at` / `source_url`:** `0 / 21` (none exist in schema).

---

## 5. Scholarship Category Classification — **FAIL**

- `scholarships.tsx:50-63` defines 4 categories (`Regional DSU`, `University Tuition Waiver`, `Merit-Based`, `Other Funding`), but **all `21` records** in `scholarships.json` are **Regional DSU** agencies (`inferScholarshipType` even falls back to `"dsu"`). The other 3 tabs always show `0`.

---

## 6. Regional DSU Agency Inventory — **PASS (Local Dataset)**

All `21` agencies in `src/data/scholarships.json`:
`ESU` (Veneto), `ER.GO` (Emilia-Romagna), `EDiSU Pavia` (Lombardy), `DSU PoliMi` (Lombardy), `Adisu Puglia` (Apulia), `EDISU Piemonte` (Piedmont), `DiSCo Lazio` (Lazio), `ERDIS Marche` (Marche), `ADISU RC` (Campania), `ERSU Catania` (Sicily), `DSU Toscana` (Tuscany), `ALiSEO` (Liguria), `ADSU` (Abruzzo), `ERSU Palermo` (Sicily), `Opera Universitaria` (Trentino-Alto Adige), `ARDIS` (Friuli-Venezia Giulia), `Adisu Umbria` (Umbria), `ERSU Cagliari` (Sardinia), `ERSU Messina` (Sicily), `DSU Calabria` (Calabria), `DSU Basilicata` (Basilicata).

---

## 7–9. Academic-Year Coverage, Stale/Template Data & Duplicates — **FAIL**

- **No Academic-Year Metadata:** `scholarships.json` lacks an `academic_year` field; all dates are `2027-05-29` to `2027-08-31` (`2027/28` cycle), classified as `opening_soon` (`upcoming`) on `2026-12-10`.
- **Template-Repeated `notes` (`uniqueNotesCount: 1`):** All 21 records share the exact same `notes` string (`"up to €7,171/year cash stipend"`), while `scholarships.tsx` hardcodes conflicting unverified figures (`€8,500` at lines `39, 162, 481` and `~€7,800/yr` at line `446`).
- **Duplicate Agency-Region Pairs:** `0` in `scholarships.json`, **but** `scholarships.tsx` renders a **duplicate** 21-card grid (`Scholarship Deadlines & Academic Cycles`, lines `611+`) below the 18-region section.

---

## 10. Manual vs. Automatic Sync Status — **NOT IMPLEMENTED**

- No scheduled cron job, admin sync endpoint, or automated scraper exists for `regional_scholarships` or `scholarships.json`. Updates rely on manual Supabase edits or manual JSON commits.

---

## 11. Security & Authorization Findings — **PASS (Read-Only Public Client)**

- `src/lib/scholarships.ts:7-21` uses a read-only `publicClient()` (`SELECT` only on `regional_scholarships`); public users cannot mutate records.

---

## 12–13. Browser Screenshots, Console & Network Results

- **Viewports Tested (`audit-scholarships.mjs`):** `1440x900`, `768x1024`, `390x844`, `360x800`, `reduced-motion` (`1440x900`).
- **Screenshots:**
  - `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task08a\scholarships-desktop-top.png`
  - `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task08a\scholarships-desktop.png`
  - `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task08a\scholarships-tablet.png`
  - `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task08a\scholarships-mobile.png`
  - `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task08a\scholarships-mobile-360.png`
- **Metrics:** `0` horizontal overflow, `0` broken images, `0` console/page errors, `0` failed network requests.

---

## 14. Confirmed Defects

1. **Blank `#0B1623` Hero (`src/routes/scholarships.tsx:132-177`):** `motion.div initial={{ opacity: 0 }}` renders the hero + 4 stats tiles completely blank in `scholarships-desktop-top.png`.
2. **Literal Tailwind Class Text in Tabs (`src/routes/scholarships.tsx:349`):** Browser rendered `"All Typestext-slate-900 21"`, `"Regional DSUtext-slate-300 21"`, etc.
3. **Broken Dynamic Tailwind Classes (`src/routes/scholarships.tsx:243-244, 403, 488-489`):** Unprefixed/uninterpolated `bg-{b.color}-50` and `{b.color}-600`.
4. **Broken Status Filter (`src/routes/scholarships.tsx:95-96, 314-318`):** Compares `getCallStatusDetail().official` (`open|soon|upcoming|tba|closed`) against `"closing_soon"` / `"opening_soon"`, so those two options never match.
5. **Hardcoded `"15 Italian regions"` (`src/routes/scholarships.tsx:160`):** Actual count is `18` regions.
6. **Conflicting Unverified Grant Caps (`€8,500` vs `~€7,800` vs `€7,171`):** Hardcoded without source attribution.
7. **Duplicate 21-Card Grid (`src/routes/scholarships.tsx:611+`):** Repeats all 21 agencies below the regional breakdown.
8. **Cold `#0B1623` Theme Mismatch:** Uses dark SaaS styling instead of Task 03 warm ivory (`#FAF9F6`) / terracotta (`#D96B27`).

---

## 15. Unverified Assumptions

- Live Supabase `regional_scholarships` table row count and contents in production are **NOT VERIFIED**.

---

## 16. Task 08B Redesign & Remediation Plan

1. **Rebuild `/scholarships` with Task 03 Warm Ivory Editorial Design:** Replace `#0B1623` hero with immediate-visibility (`opacity: 1`) editorial header, verified counts (`21` DSU agencies across `18` regions covering `47` universities), and `EDITORIAL_IMAGES.scholarshipFinancialPlanning`.
2. **Fix Filter & Status Logic:** Remove broken dynamic Tailwind classes and literal `"text-slate-900"` string bugs; use `classifyDeadline()` for status filtering (`Closing Soon`, `Opened`, `Opening Soon`, `TBA`, `Ended`); remove misleading `0`-count non-DSU tabs or clarify scope honestly.
3. **Remove Duplicate 21-Card Grid & Unverified Guarantees:** Keep one clean region-grouped directory linking to `/universities/$slug`, honest ISEE Parificato estimator disclaimer, and official agency portal links.
4. **Verify in Playwright + `tsc` + `eslint` + `vitest` + `npm run build`.**
