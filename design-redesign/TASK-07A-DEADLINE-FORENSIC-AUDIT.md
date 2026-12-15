# TASK 07A — Deadline Tracker Forensic Audit & Data Pipeline Verification

- **Project:** `C:\Users\Asus\Music\study-in-italy-edu`
- **Branch:** `recovery/task-07-deadline-audit`
- **Base Commit:** `b7928e0`
- **Audit Mode:** Strictly READ-ONLY (zero application code, test, or database changes)

---

## 1. Git and Repository State — **PASS**

- **Current Branch:** `recovery/task-07-deadline-audit`
- **Base Commit:** `b7928e0` (`test(seat-alerts): isolate fetch fallback to prevent live CISIA/Meta calls`)
- **Untracked Reports Preserved:** `TASK-01-SAFE-FOUNDATION-REPORT.md`, `TASK-02.1-SECURITY-ACCEPTANCE-REPORT.md`, `TASK-02.3-CREDENTIAL-ACCEPTANCE-REPORT.md`, `TASK-03.1-SCREENSHOT-ACCEPTANCE-REPORT.md`, `TASK-06.1-SEAT-ALERT-TEST-INVESTIGATION.md`

---

## 2. Deadline System Architecture — **PASS**

Complete verified data path:
1. **External Source:** `DEADLINE_SOURCE_URL = "https://abroadwithshariar.com/italian-university-list/"` (`src/lib/deadlines-sync.ts:23`), HTML `<table class="uni-dir-table">`.
2. **Fetching & Parsing:** `fetchSourceHtml()` + `parseDeadlineSource()` (`src/lib/deadlines-sync.ts:125-241`), validating `>= MIN_UNIVERSITIES_FOR_SYNC` (`20`) universities and date formats (`parseSourceDate()`).
3. **Storage (D1):** `replaceDeadlines()` + `readDeadlinesSnapshot()` + `rowToCallRow()` (`src/lib/deadlines-store.ts:126-276`), writing to `university_deadlines` and `deadline_sync_logs` (`d1/migrations/0002_university_deadlines.sql:1-29`).
4. **Application Query & Fallback:** `listCalls` & `getDeadlinesSyncMeta` (`src/lib/calls.ts:10-37`) read D1 first; when D1 is empty/unbound (e.g., local dev), they fall back to `getLiveCallData(false)` (`src/lib/aws-sync.ts:99-100`) and then bundled `src/data/calls.json`.
5. **CMS Override Merge:** `mergeDeadlineOverrides()` (`src/lib/deadlines-merge.ts:38-68`) merges `cms.customDeadlines` into `allCalls` in `src/routes/deadlines.tsx:216`.
6. **Classification & Sorting:** Centralized in `src/lib/deadlines.ts`: `classifyDeadline()` (lines `72-87`), `daysLeft()` (lines `64-71`), `deadlineInstant()` (lines `44-63`), `sortCalls()` (lines `113-124`), `deadlineCountdown()` (lines `151-155`).
7. **UI Rendering:** `src/routes/deadlines.tsx`, `src/components/DeadlineCountdownCard.tsx`, and `src/components/CallCard.tsx`.

---

## 3. Complete Source Inventory

| Source | Location / URL | Reachable | Records | Official vs Secondary | Notes |
| --- | --- | --- | --- | --- | --- |
| AbroadWithShariar List | `https://abroadwithshariar.com/italian-university-list/` | **PASS** (HTTP `200`, `142,550` bytes) | `84` `<tr>` rows (`83` parsed calls) | **Secondary** | `last-modified` header `null`; HTML status column ignored; dates parsed in `dd-Mon-yyyy` |
| Bundled Snapshot | `src/data/calls.json` | **PASS** (local) | `84` calls across `57` slugs | **Secondary snapshot** | Fallback when D1 and live fetch are unavailable |
| University Directory | `src/data/universities.json` | **PASS** (local) | `47` universities | **Curated local dataset** | Authoritative for university pages, cities, regions |
| CMS Custom Deadlines | `cms.customDeadlines` | **PASS** (via CMS config) | Dynamic overrides | **Admin manual override** | Merged via `mergeDeadlineOverrides()` |
| Cloudflare D1 | `university_deadlines` (`whatsapp-bot-db`) | **NOT VERIFIED** (no local `.sqlite` in `.wrangler`; production not queried) | Unknown in prod | **Runtime cache** | Read-only local check found no `.sqlite` |

---

## 4. Five-State Classification Verification — **PASS**

Inspected `src/lib/deadlines.ts:19-22, 72-87` and `src/routes/deadlines.tsx:519-540`:

| Status | Actual Classification Rule (`classifyDeadline`) | UI Filter Exists | Live Browser Count (`/deadlines`) | Bundled `calls.json` Count (`2026-12-10`) | Verified |
| --- | --- | --- | --- | --- | --- |
| **Closing Soon** (`closing_soon`) | Open (`open <= now <= close`) and `daysLeft <= 15` | Yes (`Closing Soon`) | `3` | `2` | **PASS** |
| **Opened** (`open`) | Open (`open <= now <= close`) and `daysLeft > 15` (or explicit open/rolling status) | Yes (`Opened`) | `8` | `35` | **PASS** |
| **Opening Soon** (`opening_soon`) | `open > now` (no hardcoded day cutoff in `classifyDeadline`) | Yes (`Opening Soon`) | `19` | `16` | **PASS** |
| **TBA** (`tba`) | `verified === false`, invalid dates, `open > close`, or both dates missing without open/closed status | Yes (`TBA`) | `30` | `2` | **PASS** |
| **Ended** (`closed`) | `status === "closed"/"ended"` or `close < now` | Yes (`Ended`) | `23` | `29` | **PASS** |

Note: `STATUS_LABEL` (`src/lib/deadlines.ts:23-25`) uses `"Open"` for `CallStatus`, whereas `DEADLINE_CATEGORY_LABEL` (lines `20-22`) used by `/deadlines` tabs correctly uses `"Opened"`.

---

## 5. Exact 15-Day Countdown Verification — **PARTIALLY VERIFIED (Logic PASS / UI Copy FAIL)**

Tested `classifyDeadline`, `daysLeft`, and `deadlineCountdown` at `now = 2026-12-10T10:00:00Z` (`Europe/Rome` closing instant `23:59:59`):

| Offset (Days) | Close Date | `classifyDeadline` | `daysLeft` | `deadlineCountdown` |
| --- | --- | --- | --- | --- |
| `+16` | `2026-12-26` | `open` | `16` | `16d 12h 59m 59s` (`expired: false`) |
| `+15` | `2026-12-25` | `closing_soon` | `15` | `15d 12h 59m 59s` (`expired: false`) |
| `+14` | `2026-12-24` | `closing_soon` | `14` | `14d 12h 59m 59s` (`expired: false`) |
| `+2` | `2026-12-12` | `closing_soon` | `2` | `2d 12h 59m 59s` (`expired: false`) |
| `+1` | `2026-12-11` | `closing_soon` | `1` | `1d 12h 59m 59s` (`expired: false`) |
| `0` | `2026-12-10` | `closing_soon` | `0` | `0d 12h 59m 59s` (`expired: false`) |
| `-1` | `2026-12-09` | `closed` | `-1` | `0d 0h 0m 0s` (`expired: true`) |

- **Logic (`src/lib/deadlines.ts:16, 44-87`):** **PASS** — Closing soon starts at `<= 15` days (`CLOSING_SOON_DAYS = 15`).
- **UI Copy Defect (`src/components/DeadlineCountdownCard.tsx:70`):** **FAIL** — Displays `"Closing within 10 days"` even though it filters `classifyDeadline === "closing_soon"` (15 days)!

---

## 6. University / Application-Round Count Reconciliation

- **A. Unique universities in `universities.json`:** `47`
- **B. Unique `university_slug` in bundled `calls.json`:** `57` (`84` total calls; `16` universities with multiple rounds; `2` missing `open_date`; `30` missing `close_date`; `2` missing both)
- **C. Unique universities in D1:** **NOT VERIFIED** (no local `.sqlite` file present; production D1 not queried)
- **D–F. Live source / UI `/deadlines` rounds:** `83` live parsed calls (`3` Closing Soon + `8` Opened + `19` Opening Soon + `30` TBA + `23` Ended).
- **Root Cause of Slug Mismatch (24 unmatched slugs):** `calls.json` / `deadlines-sync.ts` contains degree-suffixed or alternate slugs (`venice-ca-foscari`, `university-of-bozen-bolzano`, `politecnico-di-milano-engineering`, `university-of-turin-bachelor`, etc.) that are NOT in `universities.json` (`47` slugs). Consequently, `bySlug(call.university_slug)` returns `undefined` for those calls, causing Region/City filters on `/deadlines` (`src/routes/deadlines.tsx:268-269`) and university links on `DeadlineCountdownCard` (`line 82`) to miss them.

---

## 7–9. Source Sync, Manual vs Automatic & Cloudflare Cron — **PARTIALLY VERIFIED (Code PASS / Production Cron FAIL)**

- **Pipeline State:** **3. Manually triggered source synchronization** + **live-read fallback** (scheduled cron is implemented in code, **not active in production**).
- **Sync Implementation (`src/lib/deadlines-sync.ts:248-280`, `src/lib/deadlines-store.ts:126-172`):** **PASS** — Fetches `DEADLINE_SOURCE_URL`, parses HTML, enforces `MIN_UNIVERSITIES_FOR_SYNC >= 20`, validates snapshot (`validateSnapshot`), upserts via `UPSERT_SQL`, deletes stale rows owned by `source_url`, logs to `deadline_sync_logs`, and preserves last good rows on failure.
- **Cloudflare Cron (`src/server.ts:335-365`, `scripts/prepare-deploy.mjs:17-20`, `.output/server/wrangler.json:22-27`):** **FAIL in Production** — `CLOUDFLARE-DEPLOYMENT-REPORT.md` (lines `44, 77-79`) documents that Cloudflare rejected registering `*/15 * * * *` and `0 */6 * * *` with **error code 10072** because the Workers Free account hit its **5-cron-trigger limit**. Therefore, automatic 6-hour deadline sync is **NOT** running in production.

---

## 10. Admin Source-Sync Control Inspection — **PASS (Manual Trigger)**

- `src/routes/admin.tsx:535-554` & `900-913` trigger `POST /api/admin/actions/sync-deadlines` (`src/lib/admin-api.ts:157-160`), which calls `syncDeadlinesFromSource(db)`.
- `src/lib/deadlines-api.ts:190-206` also exposes `POST /api/deadlines/sync` guarded by `ADMIN_TOKEN` / `CRON_SECRET` or staff session.
- **Gap:** The Admin UI does not show the hardcoded `DEADLINE_SOURCE_URL` (`abroadwithshariar.com`) or let the admin distinguish university count vs. call count in the toast (`Synced N calls!`).

---

## 11. Browser Audit (`/deadlines`) — **PARTIALLY VERIFIED (Visual Hero Defect Confirmed)**

- **Viewports Tested:** `1440x900`, `768x1024`, `390x844`, `360x800` — HTTP `200`, `0` horizontal overflow, `0` console errors, `0` failed requests (`audit-report.json`).
- **Screenshots:**
  - `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task07a\deadlines-desktop-top.png`
  - `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task07a\deadlines-desktop.png`
  - `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task07a\deadlines-tablet.png`
  - `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task07a\deadlines-mobile.png` (`390x35835` — exceeds 32,768px PNG viewer limit due to 83 unpaginated tall cards)
  - `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task07a\deadlines-mobile-360.png`
- **Confirmed UI Findings:**
  - Hero `motion.div` (`initial={{ opacity: 0, y: 20 }}`) rendered **completely blank** in `deadlines-desktop-top.png` when animations are disabled.
  - Search (`"Padua"` → `3` calls), empty state (`0` cards + `Reset`), `Group by Uni` (`29` headings), and mobile filter drawer (`Filters` → `Hide`) all functioned.

---

## 12. Existing Deadline Test Coverage — **PASS**

- `src/lib/deadlines.test.ts` (`28` tests): 5 states, exact 15-day calendar boundaries (`2026-11-24` `open` vs `2026-11-23` `closing_soon`), `sortCalls`, `getLiveUniversityFee`, `deadlineInstant`, `deadlineCountdown`.
- `src/lib/deadlines-sync.test.ts` (`22` tests), `src/lib/deadlines-sync-retry.test.ts` (`12` tests), `src/lib/deadlines-sync-regression.test.ts` (`11` tests), `src/lib/deadlines-api.test.ts` (`8` tests), `src/lib/deadlines-merge.test.ts` (`4` tests).

---

## 13. Confirmed Defects

1. **Production Cron Not Registered (Cloudflare Error 10072):** `0 */6 * * *` deadline sync is not running automatically on Workers Free plan.
2. **Hero Hidden at `opacity: 0` (`src/routes/deadlines.tsx:343-368`):** Entire `#0B1623` hero + stats tiles render blank with reduced/disabled animations.
3. **Countdown Copy Mismatch (`src/components/DeadlineCountdownCard.tsx:70`):** Says `"Closing within 10 days"` while using `CLOSING_SOON_DAYS = 15`.
4. **Legacy `/blog/$slug` Links (`src/components/DeadlineCountdownCard.tsx:84`, `src/components/CallCard.tsx`):** University links still point to `/blog/$slug` instead of `/universities/$slug`.
5. **24 Unmatched `university_slug`s in `calls.json` / `deadlines-sync.ts`:** `bySlug()` misses 24 slugs (e.g. `venice-ca-foscari`, `university-of-bozen-bolzano`, `politecnico-di-milano-engineering`), breaking Region/City filtering and university links for those calls.
6. **Hardcoded `"90+ Italian universities"` Copy (`src/routes/deadlines.tsx:358`):** Contradicts the actual `47` universities / `57` call slugs.
7. **Design-System Mismatch (`src/routes/deadlines.tsx`):** Uses cold `#0B1623` / cyan SaaS styling instead of Task 03 warm ivory (`#FAF9F6`) / terracotta (`#D96B27`) tokens.
8. **AnimatePresence Tab Lag & Mobile Scroll Height (`35,835px`):** `AnimatePresence mode="popLayout"` leaves exiting cards briefly during tab switches; 83 tall cards create excessive mobile scroll height.

---

## 14. Unverified Assumptions & Environment Limitations

- Production D1 `university_deadlines` and `deadline_sync_logs` row counts were **NOT VERIFIED** (no live production D1 query performed per read-only rules).
- Official university portal dates for all 83 rounds were **NOT VERIFIED** individually; the sync pipeline relies on the secondary `abroadwithshariar.com` HTML table.

---

## 15. Precise Implementation Plan for Task 07B

1. **Unify Slug Mapping (`src/lib/deadlines-sync.ts`):** Map all alternate/degree-suffixed source names (`venice-ca-foscari` → `ca-foscari`, `university-of-bozen-bolzano` → `unibz`, `politecnico-di-milano-*` → `polimi`, etc.) to canonical `universities.json` slugs where applicable, and preserve multi-round calls cleanly.
2. **Fix Countdown Copy & Detail Links (`DeadlineCountdownCard.tsx`, `CallCard.tsx`):** Change `"Closing within 10 days"` → `"Closing within 15 days"`, and point university links to `/universities/$slug` when `bySlug()` matches.
3. **Redesign `/deadlines` (`src/routes/deadlines.tsx`) with Task 03 Tokens:**
   - Replace `#0B1623`/cyan hero with warm ivory editorial header (`initial={false}` so hero is never invisible).
   - Remove hardcoded `"90+ Italian universities"` and display real synchronized counts (universities vs. application rounds).
   - Keep all 5 status filters (`Closing Soon`, `Opened`, `Opening Soon`, `TBA`, `Ended`) with synchronized counts, search, Region/City/Degree/Round/Fee filters, `Group by Uni`, compact mobile cards, and clear sync provenance.
4. **Verify in Playwright + Regression Suite:** Re-test all 5 status tabs, 15-day countdown, responsive viewports (`1440x900`, `768x1024`, `390x844`, `360x800`), `tsc`, `eslint`, `vitest`, and `npm run build`.
