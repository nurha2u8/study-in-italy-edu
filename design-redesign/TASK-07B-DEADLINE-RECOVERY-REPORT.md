# TASK 07B — Deadline Tracker Recovery, Data Integrity & Editorial Redesign Report

- **Project:** `C:\Users\Asus\Music\study-in-italy-edu`
- **Branch:** `recovery/task-07-deadline-recovery`
- **Base Commit:** `b7928e0` (`recovery/task-07-deadline-audit`)
- **Scope:** Deadline Tracker, canonical university slug mapping, countdown & card links, sync diagnostics, and `/deadlines` editorial redesign

---

## 1. Confirmed Defects Addressed from Task 07A

1. **24 Unmatched Source Slugs:** **IMPLEMENTED AND VERIFIED** (19 mapped unambiguously via `SOURCE_SLUG_ALIASES`; 5 genuinely absent universities preserved without misleading links).
2. **Countdown Copy Mismatch (`Closing within 10 days`):** **IMPLEMENTED AND VERIFIED** (`Closing within 15 days` using `CLOSING_SOON_DAYS`).
3. **Legacy `/blog/$slug` Links in `DeadlineCountdownCard` & `CallCard`:** **IMPLEMENTED AND VERIFIED** (routed to `/universities/$slug` via `resolveCanonicalUniversitySlug`).
4. **Blank Hero at `opacity: 0` on `/deadlines`:** **IMPLEMENTED AND VERIFIED** (removed `motion.div initial={{ opacity: 0 }}`; `h1Opacity: "1"`).
5. **Hardcoded `"90+ Italian universities"` Copy:** **IMPLEMENTED AND VERIFIED** (replaced with dataset-derived counts).
6. **Cold `#0B1623`/Cyan Theme Mismatch:** **IMPLEMENTED AND VERIFIED** (rebuilt `/deadlines` with Task 03 warm ivory `#FAF9F6` / `#D96B27` editorial design).
7. **AnimatePresence Tab Lag:** **IMPLEMENTED AND VERIFIED** (removed `AnimatePresence mode="popLayout"` so tab counts match rendered cards 1:1).
8. **Production Cloudflare Cron (`0 */6 * * *`):** **BLOCKED** by Workers Free 5-cron account quota (`error 10072`).

---

## 2–4. Data Reconciliation, 83 vs 84 & Canonical Slug Mapping

- **83 Live vs 84 Bundled Reconciliation:**
  - Bundled `src/data/calls.json` contains `84` records; live `https://abroadwithshariar.com/italian-university-list/` currently parses `83` records (`52` canonical/unmatched university entities).
  - The exact `1` missing record is `id: "call-aws-6"` (`Marche Polytechnic University`, `4th Call`, `open_date: "2026-07-01"`, `close_date: "2026-07-31"`), which was removed/updated on the external source after the bundled snapshot was taken. All legitimate multi-round records remain individually preserved.
- **Canonical Slug Mapping (`src/lib/deadlines.ts` `SOURCE_SLUG_ALIASES` & `resolveCanonicalUniversitySlug`):**
  - Mapped **19** unambiguous source slugs (`venice-ca-foscari` → `ca-foscari`, `politecnico-di-milano-*` → `polimi`, `polytechnic-university-of-bari-*` → `poliba`, `university-of-basilicata-*` → `basilicata`, `university-of-bozen-bolzano` → `bolzano`, `university-of-campania-*` → `campania`, `university-of-cassino` → `cassino`, `university-of-eastern-piedmont-*` → `upo`, `university-of-foggia-*` → `foggia`, `university-of-modena` → `modena`, `university-of-naples-federico-ii-*` → `federico-ii`, `university-of-naples-parthenope-*` → `parthenope`, `university-of-perugia-*` → `perugia`, `university-of-teramo-*` → `teramo`, `university-of-tor-vergata-msc-biotechnology` → `tor-vergata`, `university-of-turin-bachelor`/`masters` → `turin`).
  - Preserved **5** genuinely uncatalogued universities (`university-of-cagliari`, `university-of-iulm`, `university-of-salento-direct-pre-enrollment-on-universitaly`, `university-of-salerno-direct-pre-enrollment-on-universitaly`, `university-of-udine`) with their original names and `"Directory dossier not yet published"` notice, without fabricating detail links.

---

## 5. Five-Filter Behavior — **IMPLEMENTED AND VERIFIED**

All five required user-facing states (`Closing Soon`, `Opened`, `Opening Soon`, `TBA`, `Ended`) plus `All Rounds` are selectable in `src/routes/deadlines.tsx` with synchronized counts (`Closing Soon: 3`, `Opened: 8`, `Opening Soon: 19`, `TBA: 30`, `Ended: 23`, `All Rounds: 83` on live feed) and mobile-safe grid layout.

---

## 6. 15-Day Countdown & Boundary Tests — **IMPLEMENTED AND VERIFIED**

- `DeadlineCountdownCard.tsx` now displays `Closing within {CLOSING_SOON_DAYS} days` (`15` days) and links to `/universities/$slug`.
- `src/lib/deadlines.test.ts` verifies `16` days (`open`), `15` days (`closing_soon`), `14`–`0` days (`closing_soon`), and `-1` (`closed`), plus DST transitions and ISO offset handling.

---

## 7. University vs. Application-Round Counts — **IMPLEMENTED AND VERIFIED**

`/deadlines` displays separate counts: `47` directory universities, `52` universities in the live feed, `83` application rounds, `3` Closing Soon (`≤15d`), and `8` Opened.

---

## 8–11. Source Ingestion, Manual Sync, Cron & Admin UI

- **Source Ingestion (`src/lib/deadlines-sync.ts`):** **IMPLEMENTED AND VERIFIED** — `SyncOutcome` now reports `matchedUniversities` and `unmatchedUniversities` alongside `universities` and `calls`.
- **Manual Sync (`src/routes/admin.tsx`, `src/lib/admin-api.ts`):** **IMPLEMENTED AND VERIFIED** — Admin UI displays the configured source (`abroadwithshariar.com/italian-university-list/`), notes manual vs. blocked cron status, and reports separate round, university, matched, and unmatched counts on sync. (Not executed against production.)
- **Automatic Cloudflare Cron (`0 */6 * * *`):** **BLOCKED** — Workers Free account 5-cron-trigger limit (`CLOUDFLARE-DEPLOYMENT-REPORT.md`, error `10072`). No fake scheduler was added.

---

## 12–15. Screenshots, Reduced Motion, Browser & Console Results

- **Before (Task 07A):** `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task07a\deadlines-desktop-top.png` (blank hero)
- **After (Task 07B):**
  - `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task07b-after\deadlines-desktop-top.png`
  - `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task07b-after\deadlines-desktop.png`
  - `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task07b-after\deadlines-tablet.png`
  - `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task07b-after\deadlines-mobile.png`
  - `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task07b-after\deadlines-mobile-360.png`
  - `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task07b-after\deadlines-reduced-motion.png`
  - Metrics JSON: `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task07b-after\after-report.json`
- **All 5 Viewports (`1440x900`, `768x1024`, `390x844`, `360x800`, `reduced-motion`):** `h1Opacity: "1"`, `horizontalOverflow: false`, `brokenImgCount: 0`, `consoleErrors: []`, `failedRequests: []`.
- **Functional Playwright Checks:** All 5 status tabs matched rendered counts 1:1; `Ca' Foscari` resolved to `/universities/ca-foscari`; `Cagliari` showed `"Directory dossier not yet published"`; empty state + `Reset All Filters` restored `83` rounds; `Group by University` rendered `52` university headings.

---

## 16. Type-Check, Lint, Test & Build Results

- `npx tsc --noEmit`: **Exit 0** (0 errors)
- `npm run lint`: **Exit 0** (0 errors, 8 pre-existing warnings in unrelated files)
- `npm test`: **Exit 0** (**28 test files passed (28), 312 tests passed (312)** — including 3 new canonical-slug & alias-fee regression tests in `src/lib/deadlines.test.ts`)
- `npm run build`: **Exit 0**

---

## 17. Modified Files

- `src/lib/deadlines.ts`
- `src/lib/deadlines-sync.ts`
- `src/lib/deadlines.test.ts`
- `src/components/DeadlineCountdownCard.tsx`
- `src/components/CallCard.tsx`
- `src/routes/deadlines.tsx`
- `src/routes/universities.$slug.tsx`
- `src/routes/admin.tsx`
- `design-redesign/TASK-07B-DEADLINE-RECOVERY-REPORT.md`

---

## 18–19. Remaining Data-Quality Risks & Owner Production Steps

- **Secondary Source Dependency:** `abroadwithshariar.com/italian-university-list/` remains a secondary source; individual round dates should be periodically spot-checked against official university portals.
- **Owner Action Required for Automatic Cron:** Free 2 cron slots on the Cloudflare Workers Free account (or upgrade plan) and redeploy so `0 */6 * * *` and `*/15 * * * *` register without error `10072`.

---

## 20. Git Commit & Branch Status

- **Branch:** `recovery/task-07-deadline-recovery`
- **Commit:** Committed on `recovery/task-07-deadline-recovery`.
