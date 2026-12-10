# TASK 09C — CEnT-S Tracker: Experience Redesign Report

**Date:** 2026-12-10
**Branch:** `recovery/task-09-cents-experience` (branched from `recovery/task-09-cents-security`, commit `ba733e2`)
**Predecessor Reports:** `design-redesign/TASK-09A-CENTS-FORENSIC-AUDIT.md`, `design-redesign/TASK-09B.1-CENTS-ACCEPTANCE-REPORT.md`, `design-redesign/TASK-09B.2-CENTS-REGISTRATION-RELIABILITY-REPORT.md`

---

## 1. Before-and-After Screenshots

- **Before (`screenshots-task09a/`):**
  - `cents-desktop-top.png`, `cents-desktop.png`, `cents-tablet.png`, `cents-mobile.png`, `cents-mobile-360.png`, `cents-reduced-motion.png`
- **After (`screenshots-task09c/`):**
  - `cents-desktop-top.png`, `cents-desktop.png`, `cents-tablet.png`, `cents-mobile.png`, `cents-mobile-360.png`, `cents-reduced-motion.png`

---

## 2. Design Decisions & Reference Observations

- **Spire (Dashboard Structure):** Organized above-the-fold into a 4-metric KPI strip (`Supported @CASA Sessions`, `Bookable Sessions`, `Available Seats`, `Session Universities`) paired with a compact Data Source & Freshness bar and multi-filter session discovery.
- **Riva & Quietude (Warm Daylight Atmosphere & Photography):** Replaced `Ambient3DBackdrop` and `animate-bounce` / continuous `animate-ping` badges with the Task 03 warm ivory canvas, serif headings, generous spacing, and `EDITORIAL_IMAGES.centsExam` (`eurobangla-cents-exam.webp`).
- **Terrace (Restrained Session Cards):** Replaced oversized gradient cards with clean editorial session cards showing `@CASA` date, university (linked to `/universities/$slug` where matched), city, seat count (`tabular-nums`), registration closing deadline, truthful status badge, and `"Book on CISIA"` CTA only when `isTrulyBookableCasaSession(session)` is `true`.

---

## 3. Session Data & Source Labels

- Preserved `fetchLiveCentsData()` and `refreshLiveCentsData()` (`src/lib/cents.ts`) without modifying backend fetching, caching (`2` min), or polling (`60s`).
- Replaced misleading `"LIVE"` claims with truthful source labels: `"Official CISIA Calendar"`, `"Official CISIA Calendar (Cached Snapshot)"`, `"Secondary Mirror Source"`, `"Checking Official CISIA Source…"`, and `"Offline Baseline Schedule"`.

---

## 4. Dashboard Metric Definitions

- **Supported `@CASA` Sessions:** `officialSessions.length` (`7` in baseline; `5` when live/mirror returns 5 sessions).
- **Bookable Sessions:** `filterOpenSessions(officialSessions).length` (strictly `isTrulyBookableCasaSession`).
- **Available Seats:** Sum of `seats > 0` across `availableSessions` only.
- **Session Universities:** Distinct `session.university` count in `officialSessions`.

---

## 5. Search & Filter Functionality

- Combined filters on `officialSessions`: text search (`university`, `city`, `testDate`), University `<select>`, City `<select>`, and Status pills (`All`, `Seats Available`, `Fully Booked`, `Registration Closed`, `TBA / Unverified`) with synchronized counts, `"Reset filters"`, and empty state.
- Separated the `47`-university directory lookup (`VALIDATOR_UNIVERSITIES`) into its own `"Academic Information Lookup"` section, explicitly noting that directory inclusion does not confirm CEnT-S acceptance or live `@CASA` sessions.

---

## 6. Bookability & Registration-State Behavior

- `deriveSessionStatus()` uses `isTrulyBookableCasaSession()`, `isDateStrictlyAfterRomeToday()`, and `isRegDeadlineOpenInRome()` directly from `@/lib/cents`.
- `"Book on CISIA"` primary button renders **only** when `isTrulyBookableCasaSession(session)` returns `true`; closed/full/past sessions show `"View on CISIA"`.

---

## 7. Alert Registration & `503` Handling

- Preserved `POST /api/seat-alerts/register` and `unsubscribe` flow.
- No `phone`, `name`, or `email` is persisted in `localStorage`.
- Mocked `503 PERSISTENCE_UNAVAILABLE` leaves `alertSubmitted` false, `eb_cents_subscriber` `null`, and displays the retry-later error.
- Mocked `200` durable success displays `"Subscription Active"` with API-acceptance-vs-delivery distinction and `0` automatic WhatsApp popups.

---

## 8. Production Notification Limitation & Truthful UI Wording

- Added an explicit warning banner in `#alerts`: automated background cron monitoring in production is unconfirmed due to Cloudflare account cron quota limits, and a saved subscription does not guarantee continuous background checks or handset delivery—students are advised to check the official CISIA calendar directly.

---

## 9–12. Playwright Browser, Responsive, Accessibility & Network Results

| Viewport | ScrollWidth / InnerWidth | Overflow | `h1` Opacity | Broken Imgs | Console Errors |
|---|---|---|---|---|---|
| `1440×900` (`desktop`) | `1440 / 1440` | `false` | `"1"` | `0` | `0` unexpected (`1` intentional mocked `503` test) |
| `768×1024` (`tablet`) | `768 / 768` | `false` | `"1"` | `0` | `0` |
| `390×844` (`mobile`) | `390 / 390` | `false` | `"1"` | `0` | `0` |
| `360×800` (`mobile-360`) | `360 / 360` | `false` | `"1"` | `0` | `0` |
| `1440×900` (`reduced-motion`) | `1440 / 1440` | `false` | `"1"` | `0` | `0` |

- `/cents` → `301` redirect to `http://localhost:8080/cents-seat-tracker` (`200`).
- Search `"Sapienza"` → `2` sessions; `"Seats Available"` → `0` + empty state; `"Reset all filters"` restores all sessions.
- Visual inspection of `cents-desktop-top.png` and `cents-mobile.png` confirmed crisp terracotta `var(--primary)` CTA buttons, single `<h1>`, `eurobangla-cents-exam.webp`, and zero clipping or overlap.

---

## 13. TypeScript, Lint, Full Tests & Build Results

- `npx tsc --noEmit`: **PASS** (exit code `0`).
- `npm run lint`: **PASS** (exit code `0`, `0` errors, `8` pre-existing warnings in unrelated files).
- `npm test`: **PASS** (`29` test files, **322 / 322** passed, `0` failures).
- `npm run build`: **PASS** (exit code `0`).

---

## 14–15. Files Modified & Remaining Limitations

- **Files Modified:** `src/routes/cents-seat-tracker.tsx`, `design-redesign/TASK-09C-CENTS-EXPERIENCE-REPORT.md`.
- **Unchanged Backend/Config:** `cents.ts`, `seat-alerts-api.ts`, `seat-alert-delivery.ts`, `d1/migrations/`, `scripts/prepare-deploy.mjs`, and auth logic were not modified.
- **Remaining Production Limitation:** `*/15 * * * *` scheduled monitoring remains blocked in production by Cloudflare account cron quota.
