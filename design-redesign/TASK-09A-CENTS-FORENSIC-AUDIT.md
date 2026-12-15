# TASK 09A — CEnT-S Seat Tracker & WhatsApp Alert Forensic Audit

**Date:** 2026-12-10
**Branch:** `recovery/task-09-cents-audit` (branched from `recovery/task-08-scholarships`, commit `2ac5a41`)
**Mode:** READ-ONLY Forensic Audit

---

## 1. Git State

- **Branch:** `recovery/task-09-cents-audit` (created from `2ac5a41`).
- **Base Commit:** `2ac5a41` (`feat(scholarships): add DSU provenance model and warm ivory editorial /scholarships UI`).
- **Working Tree:** Clean aside from preserved untracked audit reports in `design-redesign/` (`TASK-01`, `TASK-02.1`, `TASK-02.3`, `TASK-03.1`, `TASK-06.1`, `TASK-07A`, `TASK-07C`, `TASK-08A`, `TASK-08C`).

---

## 2. Exact CEnT-S Route Inventory

- **Primary Route:** `/cents-seat-tracker` → `src/routes/cents-seat-tracker.tsx:37` (`createFileRoute("/cents-seat-tracker")`).
- **Server-Side Redirect Aliases (`src/server.ts:165-181`):** `/cents`, `/cents/`, `/cents-track`, `/cents-track/`, `/cents-tracker`, `/cents-tracker/`, `/cents-seat`, `/cents-seat/` all return **HTTP 301** redirecting to `/cents-seat-tracker`. Verified in Playwright: `/cents` resolved to `http://localhost:8080/cents-seat-tracker` (status `200`).
- **API Routes (`src/server.ts:242-252` → `src/lib/seat-alerts-api.ts`):**
  - `POST /api/seat-alerts/register`
  - `GET /api/seat-alerts/hook-check`
  - `POST|GET /api/seat-alerts/cron`

---

## 3. Data Source Architecture (`src/lib/cents.ts`)

1. **Primary Source (`OFFICIAL_CISIA_CALENDAR_URL`):** `https://testcisia.it/calendario.php?tolc=cents&lingua=inglese` (`src/lib/cents.ts:50`), parsed by `parseCisiaAtHomeSessions()` (`lines 302-337`) from `<table id="calendario">`, keeping only rows where `MODALITÀ` matches `/CASA/i` (`CENT@UNI` in-person rows excluded).
2. **Secondary Mirror (`SHAHRIAR_CENTS_API_URL`):** `https://abroadwithshariar.com/wp-json/cst/v1/board` (`line 52`), parsed by `parseShahriarBoardTables()` (`lines 340-369`), splitting before `<details>` so only the at-home table is used.
3. **Static Fallback (`OFFICIAL_SESSIONS`):** `7` hardcoded Nov/Dec 2026 baseline rows (`lines 372-391`) marked `ISCRIZIONI CONCLUSE`, `seats: 0`, `status: "closed"`.

---

## 4. Live Versus Fallback Behavior

- **UI Read Path (`loadLiveData`, `src/lib/cents.ts:405-438`):** Tries CISIA (`7000ms` timeout) → Shariar mirror (`7000ms` timeout) → `OFFICIAL_SESSIONS` (`source: "baseline"`, `fetchedAt: ""`).
- **Alerting Path (`fetchVerifiedLiveCentsSessions`, `src/lib/cents.ts:485-535`):** **Never** falls back to `OFFICIAL_SESSIONS`. If both CISIA and Shariar fail, returns `{ sessions: [], openSessions: [], source: "unavailable", fetchedAt: "" }`.
- **UI Distinction:** `cents-seat-tracker.tsx:233-241` sets `liveSource`, `liveCached`, and `liveError` when `result.source === "baseline"`.

---

## 5. Polling and Cache Behavior

- **Server Cache (`src/lib/cents.ts:166, 440-479`):** `LIVE_TTL_MS = 2 * 60 * 1000` (2 minutes) stored on `globalThis[Symbol.for("eurobangla.cents.liveCache")]` with in-flight deduplication. `refreshLiveCentsData()` bypasses cache (`force = true`). If a forced/expired fetch falls back to `baseline` while a prior non-baseline cache exists, it returns the prior cache with `cached: true`.
- **Client Polling (`src/routes/cents-seat-tracker.tsx:265-280`):** Calls `fetchLiveCentsData()` on mount, every **60,000ms (60s)** when `!document.hidden`, and on `visibilitychange` when tab becomes visible.
- **D1 Cache (`cents_sessions_cache`, `src/lib/seat-alerts-api.ts:1185-1330`):** Used by `/api/seat-alerts/hook-check` and `syncCisiaSeatsAndNotify()`, filtering out past `Europe/Rome` dates.

---

## 6. Seat Bookability Rules (`src/lib/cents.ts:121-164`)

`isTrulyBookableCasaSession(session, now)` enforces **all five** conditions:
1. `session.mode === "at-home"` (`@CASA` only).
2. `session.status === "available"` (derived from CISIA `STATO`: `DISPONIBILI`/`AVAILABLE`/`OPEN`).
3. `typeof session.seats === "number" && session.seats > 0`.
4. `isDateStrictlyAfterRomeToday(session.testDate, now)` — exam date strictly greater than today in `Europe/Rome` (`toYmdNum(parsed) > rome.ymdNum`).
5. `isRegDeadlineOpenInRome(session.regCloseDate, now)` — registration close date `> today` in `Europe/Rome`, or same day before `14:00` (`2:00 PM`) CET/CEST when `2:00 PM` / `14:00` is present.

- **Gap:** `buildSession()` (`lines 270-277`) maps unrecognized `STATO` strings to `"full"` instead of `"unknown"`, and `SessionItem.status: "unknown"` is never emitted by the parser.

---

## 7. University and Session Coverage

- **Live/Parser Coverage (`normaliseUniversity`, `src/lib/cents.ts:230-251`):** Maps `13` known university substrings to canonical slugs and auto-slugifies any other university name (`name.toLowerCase().replace(/[^a-z0-9]+/g, "-")`), so new CISIA `@CASA` universities auto-appear in the session list.
- **Baseline Snapshot (`OFFICIAL_SESSIONS`):** `7` sessions across `5` universities (`Sapienza`, `Politecnico di Milano`, `Padova`, `Teramo`, `Ca' Foscari`); `0` open sessions, `7` closed.

---

## 8. Hardcoded Validator Findings (`src/routes/cents-seat-tracker.tsx:59-74`)

- **CONFIRMED DEFECT:** `TARGET_UNIVERSITIES` is a hardcoded array of **14 universities** with static `minScore` strings (e.g., `"18.00 / 40.00"`), disconnected from the `47`-university directory in `src/data/universities.json` and `src/data/requirements.json`.

---

## 9. Complete Alert Registration Flow

`cents-seat-tracker.tsx:316-407` → `POST /api/seat-alerts/register` (`src/lib/seat-alerts-api.ts:1782-1960`):
1. Client checks `alertHoneypot`, `alertConsent === true`, and `normalizeSeatAlertPhone(alertPhone)`.
2. Server enforces `2KB` max body (`413`), JSON parse (`400`), `normalizeSeatAlertPhone` (`400 INVALID_PHONE`), IP rate limit (`checkProxyIpRateLimit`), `consent === true` (`400 CONSENT_REQUIRED`), optional email regex (`400 INVALID_EMAIL`), and XSS-strips `name`.
3. Persists subscriber (`active = 1`, `preferred_lang = "en"`).
4. Dispatches confirmation via Meta Cloud API (falling back to `WACRM` if Meta fails/unconfigured) and checks `fetchVerifiedLiveCentsSessions()` for immediate open `@CASA` seats.
5. Returns `{ ok: true, phone, whatsappSent, deliveryProvider, metaMessageId, deliveryError }` — UI explicitly states `"delivery is unconfirmed"` (`lines 373-375`).

---

## 10. D1 / Supabase / In-Memory Persistence Findings (`src/lib/seat-alerts-api.ts:1878-1905`)

- **Primary:** Cloudflare D1 (`env.DB` → `upsertSubscriberInD1`, `seat_alert_subscribers` table, `d1/migrations/0003_seat_alerts_notified_sessions.sql`).
- **Secondary Fallback:** Supabase (`SEAT_ALERTS_SUPABASE_URL` + `SEAT_ALERTS_SUPABASE_SERVICE_KEY` → `upsertSubscriberInSupabase`).
- **Last-Resort Fallback:** Volatile in-memory `MEM_SUBSCRIBERS` `Map` (`line 1901`) when neither D1 nor Supabase is configured (lost on Worker isolate recycle).

---

## 11. Exact WhatsApp Notification Triggers

| Event | Sends Meta/WACRM Server Message? | Evidence |
|---|---|---|
| Page view / 60s client polling | **NO** | `cents-seat-tracker.tsx:219-280` (UI toast only) |
| Manual "Send Alert" button | **NO** (opens `wa.me` link) | `cents-seat-tracker.tsx:439-468` (`window.open(BRAND.whatsappUrl + "?text=...")`) |
| `POST /api/seat-alerts/register` (with `consent: true`) | **YES** (confirmation + immediate open-seat alert if live `@CASA` seat open) | `seat-alerts-api.ts:1908-1960` |
| Scheduled Worker cron (`*/15 * * * *`) | **YES** (calls `syncCisiaSeatsAndNotify`) | `src/server.ts:354-358` |
| Protected `POST /api/seat-alerts/cron` (`CRON_SECRET`) | **YES** (calls `syncCisiaSeatsAndNotify`) | `seat-alerts-api.ts` |

---

## 12. Meta API Request Versus Delivery Status

- **Acceptance vs. Delivery (`src/lib/seat-alert-delivery.ts:1-64`):** Comment at line `1` states: *"A provider acknowledgement records acceptance, not delivery to the handset."*
- `seat_alert_attempts` tracks `(phone, session_id)` across `"pending" | "accepted" | "failed" | "unknown"` (max `3` attempts, `60_000ms` retry delay).
- **No Meta delivery-status webhook** exists in the codebase; `wamid` confirms Meta API acceptance only, never handset delivery.

---

## 13. Cron / Scheduled Job Status

- **Implemented in Code:** **PASS** (`src/server.ts:354-358` dispatches `DEADLINES_SYNC_CRON_15MIN` → `syncCisiaSeatsAndNotify()`).
- **Configured in Source:** **PASS** (`scripts/prepare-deploy.mjs:19` sets `crons: ['*/15 * * * *', '0 */6 * * *']`).
- **Production Execution:** **BLOCKED / NOT VERIFIED** — blocked by the same Cloudflare account cron quota identified in Task 07A/07C.

---

## 14. Privacy & Security Findings

- **PASS:** Strict `consent === true` check, `2KB` payload cap, rate limiting, `unsubscribe` action clearing `active = 0` & `notified_sessions = '[]'`, `CRON_SECRET` constant-time auth on `/api/seat-alerts/cron`.
- **DEFECT (`GET /api/seat-alerts/hook-check`, `src/lib/seat-alerts-api.ts:1334-1370`):** Unauthenticated public `GET` endpoint exposes `env.phoneNumberId`, `env.wabaId`, `env.wacrmApiUrl`, `meta.phone`, `meta.allTemplates`, and `wacrm.account` details. Subscriber phone numbers are NOT exposed, but internal provider IDs and account metadata should require admin/cron auth.

---

## 15. Browser Screenshots & Functional Observations (Playwright)

- **Viewports Checked:** `1440×900`, `768×1024`, `390×844`, `360×800`, `1440×900` (`reduced-motion`).
- **Metrics:** `0` horizontal overflow, `0` console errors, `0` failed requests, `0` broken images across all 5 viewports.
- **Visual & Functional Defects Observed (`cents-desktop-top.png`, `cents-mobile.png`):**
  1. Missing `<h1>` (`h1Text: null`); page opens with `"CHECKING CISIA CALENDAR..."` pill instead of an editorial hero.
  2. Unverified claims visible above the fold: `"100% Recognized across all Italian public universities"` and `LivePulseStrip` `"DSU €7,000+ Grant"` + `"38 Open Calls"`.
  3. Uses legacy `Ambient3DBackdrop` + `emerald` gradient card + `animate-bounce` toast rather than Task 03 warm ivory editorial design.

---

## 16. Test Coverage & Existing Failures

- `src/lib/cents.test.ts`: **11 / 11 passed**.
- `src/lib/seat-alert-delivery.test.ts`: **4 / 4 passed**.
- `src/lib/seat-alerts-api.test.ts`: **28 / 30 passed, 2 pre-existing date-sensitive failures** (lines `551` & `657`, hardcoded `FINE = 10/12/2026` matching `2026-12-10` — confirmed identical on base commit `2b6cbc1` in Task 08C).

---

## 17. Confirmed Defects Summary

1. **Public metadata exposure on `GET /api/seat-alerts/hook-check`** (`phoneNumberId`, `wabaId`, `wacrm.account`).
2. **Hardcoded 14-university `TARGET_UNIVERSITIES` validator** with unverified static `minScore` thresholds (`cents-seat-tracker.tsx:59-74`).
3. **Missing `<h1>` and unverified claims** (`"100% Recognized across all Italian public universities"`, `LivePulseStrip` `"DSU €7,000+ Grant"`).
4. **Legacy UI styling** (`Ambient3DBackdrop`, `animate-bounce`, inconsistent with Task 03 warm ivory editorial system).
5. **Parser `status: "unknown"` dead branch** (`buildSession` maps unknown `STATO` to `"full"`).
6. **Pre-existing date-sensitive test fixtures** in `seat-alerts-api.test.ts:525, 604` (`10/12/2026`).

---

## 18. Unverified Production Behavior

- **NOT VERIFIED / BLOCKED:** Live Cloudflare D1 `seat_alert_subscribers` persistence, production `*/15 * * * *` cron execution (blocked by Cloudflare cron quota), and real Meta WhatsApp Cloud API handset delivery (no delivery webhook).

---

## 19. Recommended Recovery & Redesign Plan (Task 09B)

1. **Security & Data:** Gate sensitive `hook-check` diagnostics (`env`, `meta`, `wacrm.account`) behind admin/cron auth while keeping public `cents` status safe; fix `buildSession` `"unknown"` status handling; replace hardcoded `10/12/2026` dates in `seat-alerts-api.test.ts` with relative future dates.
2. **Validator & Honesty:** Replace the 14-university hardcoded `TARGET_UNIVERSITIES` list with dynamic `universities.json` + `requirements.json` data (marking unverified CEnT-S cutoffs honestly), and remove `"100% Recognized..."` / `"DSU €7,000+ Grant"` claims.
3. **Editorial Redesign:** Add a Task 03 warm ivory editorial hero with a clear `<h1>`, `EDITORIAL_IMAGES.centsExam`, transparent live/mirror/baseline source & cron status notice, and clean alert subscription & session directory cards.
4. **Acceptance Criteria:** `0` console/overflow/broken-image errors across all 4 viewports + reduced-motion, `hook-check` redaction verified by unit test, `seat-alerts-api.test.ts` 30/30 passing, `tsc`, `eslint`, `npm test`, and `npm run build` green.
