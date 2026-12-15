# TASK 08C — Scholarship Data Provenance & Regression Acceptance Report

**Date:** 2026-12-10
**Branch:** `recovery/task-08-scholarships`
**Commit Audited:** `2ac5a41` (`feat(scholarships): add DSU provenance model and warm ivory editorial /scholarships UI`)
**Predecessor Report:** `design-redesign/TASK-08B-SCHOLARSHIP-REDESIGN-REPORT.md`
**Mode:** READ-ONLY Acceptance Review

---

## 1. Official Data Provenance Audit (All 21 Agencies)

Every record in `src/data/scholarships.json` was inspected alongside the HTTP `GET` check (`8000ms` timeout, `2026-12-10`):

| ID | Agency | Region | `portal_url` | HTTP Check | Year Visible | App Dates Published | `verification_status` | `verified_at` | Assessment |
|---|---|---|---|---|---|---|---|---|---|
| `schol-1` | ESU | Veneto | `https://www.esu.pd.it/en/news/category/scholarships-and-calls-en/` | `200` | `26/27` | No `27/28` | `unverified` | `2026-12-10` | **PARTIALLY VERIFIED** (official ESU Padova domain; `verified_at` reflects HTTP availability only) |
| `schol-2` | ER.GO | Emilia-Romagna | `https://www.er-go.it/` | `200` | None on landing | No | `unverified` | `2026-12-10` | **PARTIALLY VERIFIED** (official ER.GO domain; call dates unverified) |
| `schol-3` | EDiSU Pavia | Lombardy | `https://www.edisu.pv.it/` | `200` | `26/27` | No `27/28` | `unverified` | `2026-12-10` | **PARTIALLY VERIFIED** (official EDiSU Pavia domain) |
| `schol-4` | DSU PoliMi | Lombardy | `https://www.polimi.it/en/campus-e-servizi/student-accommodation` | `200` | None on landing | No | `unverified` | `2026-12-10` | **PARTIALLY VERIFIED** (official `polimi.it`, but links to accommodation rather than dedicated DSU call page) |
| `schol-5` | Adisu Puglia | Apulia | `https://www.adisupuglia.it/` | `200` | `26/27` | No `27/28` | `unverified` | `2026-12-10` | **PARTIALLY VERIFIED** (official ADISU Puglia domain) |
| `schol-6` | EDISU Piemonte | Piedmont | `https://www.edisu.piemonte.it/` | `200` | `26/27` | No `27/28` | `unverified` | `2026-12-10` | **PARTIALLY VERIFIED** (official EDISU Piemonte domain) |
| `schol-7` | DiSCo Lazio | Lazio | `https://laziodisco.it/` | `403` | N/A | No | `unverified` | `null` | **NOT VERIFIED** (HTTP `403 Forbidden` bot/WAF block) |
| `schol-8` | ERDIS Marche | Marche | `https://erdis.it/` | `200` | `26/27` | No `27/28` | `unverified` | `2026-12-10` | **PARTIALLY VERIFIED** (official ERDIS Marche domain) |
| `schol-9` | ADISU RC | Campania | `https://www.adisurcampania.it/` | `200` | `26/27` | No `27/28` | `unverified` | `2026-12-10` | **PARTIALLY VERIFIED** (official ADISURC Campania domain) |
| `schol-10` | ERSU Catania | Sicily | `https://www.ersucatania.it/` | `200` | `26/27` | No `27/28` | `unverified` | `2026-12-10` | **PARTIALLY VERIFIED** (official ERSU Catania domain) |
| `schol-11` | DSU Toscana | Tuscany | `https://www.dsu.toscana.it/` | `200` | `26/27`, `27/28` | No confirmed `27/28` call | `unverified` | `2026-12-10` | **PARTIALLY VERIFIED** (official DSU Toscana domain) |
| `schol-12` | ALiSEO | Liguria | `https://www.aliseo.liguria.it/` | `200` | `26/27` | No `27/28` | `unverified` | `2026-12-10` | **PARTIALLY VERIFIED** (official ALiSEO domain) |
| `schol-13` | ADSU | Abruzzo | `https://adsuaq.org/` | `TIMEOUT` | N/A | No | `unverified` | `null` | **NOT VERIFIED** (HTTP timeout `>8s`) |
| `schol-14` | ERSU Palermo | Sicily | `https://www.ersupalermo.it/` | `200` | `26/27` | No `27/28` | `unverified` | `2026-12-10` | **PARTIALLY VERIFIED** (official ERSU Palermo domain) |
| `schol-15` | Opera Universitaria | Trentino-Alto Adige | `https://www.operauni.tn.it/en/` | `200` | `26/27` | No `27/28` | `unverified` | `2026-12-10` | **PARTIALLY VERIFIED** (official Opera Universitaria domain) |
| `schol-16` | ARDIS | Friuli-Venezia Giulia | `https://www.ardis.fvg.it/` | `TIMEOUT` | N/A | No | `unverified` | `null` | **NOT VERIFIED** (HTTP timeout `>8s`) |
| `schol-17` | Adisu Umbria | Umbria | `https://www.adisu.umbria.it/` | `TIMEOUT` | N/A | No | `unverified` | `null` | **NOT VERIFIED** (HTTP timeout `>8s`) |
| `schol-18` | ERSU Cagliari | Sardinia | `https://ersusassari.it/it/` | `200` | `26/27` | No `27/28` | `unverified` | `2026-12-10` | **PARTIALLY VERIFIED** (agency is named `ERSU Cagliari` covering `cagliari` & `sassari`, while `portal_url` points to `ersusassari.it`) |
| `schol-19` | ERSU Messina | Sicily | `https://www.ersumessina.it/` | `200` | `26/27`, `27/28` | No confirmed `27/28` call | `unverified` | `2026-12-10` | **PARTIALLY VERIFIED** (official ERSU Messina domain) |
| `schol-20` | DSU Calabria | Calabria | `https://www.unical.it/` | `200` | None on landing | No | `unverified` | `2026-12-10` | **PARTIALLY VERIFIED** (links to `unical.it` homepage rather than DSU call page) |
| `schol-21` | DSU Basilicata | Basilicata | `https://portale.unibas.it/site/en/home.html` | `200` | None on landing | No | `unverified` | `2026-12-10` | **PARTIALLY VERIFIED** (links to `unibas.it` homepage rather than ARDISS/DSU call page) |

---

## 2. Incorrect Verification Statuses

- **PASS (No false `officially_verified` statuses):** `0` of `21` records were marked `officially_verified`. All `21` carry `verification_status: "unverified"` and `academic_year: null`.
- **Observation (`verified_at` semantics):** On the `17` records returning HTTP `200`, `verified_at: "2026-12-10"` represents **HTTP portal reachability** rather than full call-content/deadline verification. The UI copy in `src/routes/scholarships.tsx` states this accurately (`"Official agency portal URLs were last checked on 10 Dec 2026 (17/21 reachable). Upcoming academic-year call dates are marked TBA / Unverified"`), so visitors are not misled.

---

## 3. JSON / Supabase Normalization Findings

- **PASS:** `src/data/scholarships.json` stores `id`, `agency`, `region`, `university_slugs`, `portal_url`, `open_date`, `close_date`, `notes`, `agency_name`, `scholarship_type`, `academic_year`, `source_url`, `verified_at`, `verification_status`.
- **PASS:** `src/lib/scholarships.ts` queries only existing Supabase `regional_scholarships` columns (`id,agency,region,university_slugs,portal_url,open_date,close_date,notes`) with no DB migration required.
- **PASS:** `normalizeScholarshipRow()` sets `application_start`/`application_end` to `null` whenever `verification_status !== "officially_verified"` or `academic_year` is null, preventing unverified template `2027` dates from appearing as active deadlines.
- **PASS:** `listScholarshipsWithMeta()` distinguishes missing Supabase env (`supabaseConfigured: false`), empty/error Supabase responses (`supabaseConfigured: true, sourceKind: "fallback"`), and live Supabase rows (`sourceKind: "supabase"`), merging any missing fallback agencies by case-insensitive `agency` name so no record is silently dropped.
- **PARTIALLY VERIFIED:** Live Supabase-backed runtime (`sourceKind === "supabase"`) could not be exercised end-to-end without production Supabase credentials; fallback rendering was verified in Playwright and `normalizeScholarshipRow(..., "supabase")` was verified in `src/lib/scholarships.test.ts`.

---

## 4. Remaining Grant & Eligibility Claims Across the Codebase

- **PASS on `/scholarships`:** `€8,500`, `€7,800`, and `€7,171` are completely absent from rendered `/scholarships` HTML, metadata, `page-hero-defaults.ts`, and `src/routes/scholarships.tsx`.
- **FAIL / Remaining outside `/scholarships` (Pre-existing, out of Task 08B page scope):** A workspace-wide search across `src/` found hardcoded grant figures and `"100% tuition waiver"` phrasing remaining in other components and routes:
  - Global navigation & home surfaces: `src/components/Navigation.tsx:69` (`"100% tuition waiver + €7,500–€8,500/yr"`), `src/components/MorePlatformTools.tsx:95`, `src/components/HomeExtras.tsx:145, 171, 206`, `src/routes/index.tsx:72`.
  - Calculator, guides & blog: `src/routes/cost-calculator.tsx:130-145, 354, 613` (`7800`, `8500`, `€8,500/yr`), `src/data/guides.ts:431, 446` (`€7,171.11/year`), `src/routes/blog.index.tsx:358`, `src/routes/blog.$slug.tsx:940`.
  - Checklist & bot knowledge: `src/lib/checklist.functions.ts:108, 136`, `src/lib/bot-knowledge.ts` (multiple entries).
  - `src/data/scholarships.json` legacy `notes` field (preserved as unrendered legacy data per Task 08B non-deletion rule).

---

## 5. Test Failure Investigation (`src/lib/seat-alerts-api.test.ts`)

- **Verdict:** **PRE-EXISTING DATE-SENSITIVE FAILURES** (not a Task 08B regression).
- **Isolated run on `2ac5a41` (`recovery/task-08-scholarships`):** `28 passed, 2 failed (30 total)`:
  1. `src/lib/seat-alerts-api.test.ts:551` — `scheduled seat checker detects newly open CISIA @CASA seats and sends Meta template alerts to normalized subscribers`: `expected +0 to be 1` (`summary.newlyAvailableCount`).
  2. `src/lib/seat-alerts-api.test.ts:657` — `enforces per-subscriber notified_sessions idempotency and sends eurobangla_followup with body parameter`: `expected +0 to be 1` (`summary.subscribersAlerted`).
- **Root cause:** Both test fixtures hardcode `FINE = 10/12/2026` (lines `525` and `604`), which equals today's wall-clock date (`2026-12-10`), causing the future-session filter to exclude the mocked row.
- **Base commit comparison (`2b6cbc1` via temporary detached worktree):** `npx vitest run src/lib/seat-alerts-api.test.ts` produced the **exact same 2 failures** (`28 passed, 2 failed`) at lines `551` and `657`.

---

## 6. Global Hero Regression Findings (Playwright at `1440×900`)

| Route | Final Path | `h1` Count / Opacity | Dark `PageVideoHero` Count | Overflow | Broken Imgs / Video Errors | Console Errors | Result |
|---|---|---|---|---|---|---|---|
| `/` | `/` | `1` / `"1"` | `0` | `false` | `0` / `0` | `0` | **PASS** |
| `/universities` | `/universities` | `0` (`h2` `"1"`) | `1` | `false` | `0` / `0` | `0` | **PASS** (pre-existing `headingAs="h2"` on `PageVideoHero`, unchanged by Task 08B) |
| `/deadlines` | `/deadlines` | `1` / `"1"` | `0` | `false` | `0` / `0` | `0` | **PASS** |
| `/scholarships` | `/scholarships` | `1` / `"1"` | `0` | `false` | `0` / `0` | `0` | **PASS** |
| `/blog` | `/blog` | `1` / `"1"` | `0` | `false` | `0` / `0` | `0` | **PASS** |
| `/cents-seat-tracker` | `/cents-seat-tracker` | `0` (`h2` `"1"`) | `0` | `false` | `0` / `0` | `0` | **PASS** |

---

## 7. Scholarship Page Browser Acceptance

- **PASS:** Verified in Playwright across `1440×900`, `768×1024`, `390×844`, `360×800`, and `1440×900` (`reduced-motion`) with `0` horizontal overflow, `0` console errors, `0` failed network requests, `0` broken images, and `heroOpacity: "1"`.
- **PASS:** All `21` agencies across `18` regions covering `47` universities render cleanly; no fake scholarship-type tabs appear; no unverified `2027` dates are shown as confirmed active calls; search (`"Padua"` → `1`), region select (`"Sicily"` → `3`), portal filter (`4`), empty state (`"Opened"` → `0`), and `"Reset all filters"` (`21`) all work as expected.

---

## 8. Confirmed Defects

1. **Out-of-scope grant claims remain elsewhere in `src/`:** `Navigation.tsx:69`, `MorePlatformTools.tsx:95`, `HomeExtras.tsx`, `index.tsx:72`, `cost-calculator.tsx`, `guides.ts`, `blog.*`, `checklist.functions.ts`, and `bot-knowledge.ts` still reference `€7,171`–`€8,500` / `"100% tuition waiver"` outside `/scholarships`.
2. **Agency URL specificity (`schol-4`, `schol-18`, `schol-20`, `schol-21`):** `schol-18` (`ERSU Cagliari`) points to `ersusassari.it`; `schol-4`, `schol-20`, and `schol-21` point to general university/accommodation pages rather than dedicated DSU call pages.
3. **Pre-existing date-sensitive test rot (`src/lib/seat-alerts-api.test.ts`):** Two tests hardcode `10/12/2026` and fail on `2026-12-10`.

---

## 9. Remaining `NOT VERIFIED` Items

- **Live Supabase `regional_scholarships` runtime:** **NOT VERIFIED** locally (no production Supabase credentials configured).
- **Blocked/timeout DSU portals (`schol-7`, `schol-13`, `schol-16`, `schol-17`):** **NOT VERIFIED** due to HTTP `403` / `>8s` timeout.

---

## 10. Final Acceptance Verdict

**PASS (for Task 08B `/scholarships` scope)** — Data provenance, fail-closed `tba` classification, global hero suppression, and responsive `/scholarships` UI pass all acceptance checks without modifying code or data. Follow-up cleanup of `Navigation.tsx` / `cost-calculator.tsx` / `guides.ts` grant figures and `seat-alerts-api.test.ts` date fixtures should be handled in their respective tasks.
