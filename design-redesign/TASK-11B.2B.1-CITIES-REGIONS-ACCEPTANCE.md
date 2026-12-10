# TASK 11B.2B.1 — Cities & Regions Data Provenance and Browser Acceptance

**Date:** 2026-12-11
**Branch:** `recovery/task-11-cities-regions-acceptance` (branched from `d6debd2`)
**Starting Commit:** `d6debd2`

---

## 1. Agency Records & Region Mapping Results

Audited all `21` records in `src/data/scholarships.json` against the `18` regions derived from `src/data/universities.json`:
- Every one of the `21` records maps to a real region in `universities.json` (`inUniRegions: true` for `21/21`).
- Zero duplicate agency names exist across the dataset.
- Multi-agency regions are preserved cleanly:
  - **Lombardy (`7` universities):** `EDiSU Pavia`, `DSU PoliMi`
  - **Sicily (`3` universities):** `ERSU Catania`, `ERSU Palermo`, `ERSU Messina`
- Single-agency regions (`16` remaining regions) each map `1` agency record.

---

## 2. Exact Evidence Behind Each Status Label & Corrected Badge Wording

In `src/data/scholarships.json`, all `21` records currently have:
- `verification_status: "unverified"`
- `academic_year: null`
- `official_url: null`

### Evidence & Corrected Wording in `src/routes/regions.tsx`
- **Previous wording:** `"Call unverified"` (and `"Official source linked"` if `officially_verified`).
- **Updated wording in [regions.tsx](file:///c:/Users/Asus/Music/study-in-italy-edu/src/routes/regions.tsx):**
  - `ag.verificationStatus === "officially_verified" && Boolean(ag.officialUrl)` → `"Official call verified"`
  - `ag.officialUrl` present (unverified call) → `"Agency contact available · Call not confirmed"`
  - Default (all `21` current records) → `"Agency listed · Official details not yet verified"`
- Verified in the rendered production Wrangler preview that `21` badges render `"Agency listed · Official details not yet verified"`, and `0` badges render `"Official source linked"` or `"Official call verified"`.

---

## 3. City Profile Provenance Results (`src/data/city-life.json`)

Audited all `5` entries (`Milan`, `Rome`, `Bologna`, `Padua`, `Turin`):
- All `5` entries match canonical cities in `src/data/universities.json`.
- Each entry includes `sources[]` with `>= 3` official institutional URLs:
  - **Milan:** `atm.it`, `agenziaentrate.gov.it/.../lombardia`, `questure.poliziadistato.it/it/Milano`
  - **Rome:** `atac.roma.it`, `agenziaentrate.gov.it/.../lazio`, `questure.poliziadistato.it/it/Roma`
  - **Bologna:** `tper.it`, `agenziaentrate.gov.it/.../emilia-romagna`, `questure.poliziadistato.it/it/Bologna`
  - **Padua:** `busitaliaveneto.it`, `agenziaentrate.gov.it/.../veneto`, `questure.poliziadistato.it/it/Padova`
  - **Turin:** `gtt.to.it`, `agenziaentrate.gov.it/.../piemonte`, `questure.poliziadistato.it/it/Torino`
- Unsourced `rent_range`, `sim_cards`, and `trc_permesso` cost figures remain omitted from `/cities`.
- The remaining `35` of `40` university cities display `"City profile not yet covered"` while keeping all university links discoverable.

---

## 4. Search & Filter Interaction Results

Verified against Wrangler Worker preview (`http://localhost:4173`):
- `/cities`: `40` unique cities discoverable; search (`"Milan"` → `1`), empty state + `Reset filters` (`40`), region filter (`Lombardy` → `5`), profile-available filter (`5`), combined region + profile filter (`1`), university link navigation (`/universities/polimi`), and truthful missing-profile notice.
- `/regions`: `18` regions discoverable; search (`"Lombardy"` → `1`), reset, multi-agency display (`EDiSU Pavia`, `DSU PoliMi`, `ERSU Catania`, `ERSU Palermo`, `ERSU Messina`), and `21` honest agency status badges.

---

## 5. Three-Viewport Screenshots

Captured in Playwright against `http://localhost:4173` with `hasOverflow: false`, `brokenImgs: 0`, and `h1s: 1` across all 3 viewports:
- `/cities`:
  - Desktop (`1440×900`): `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task11b2b1\cities-desktop-1440.png`
  - Tablet (`768×1024`): `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task11b2b1\cities-tablet-768.png`
  - Mobile (`390×844`): `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task11b2b1\cities-mobile-390.png`
- `/regions`:
  - Desktop (`1440×900`): `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task11b2b1\regions-desktop-1440.png`
  - Tablet (`768×1024`): `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task11b2b1\regions-tablet-768.png`
  - Mobile (`390×844`): `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task11b2b1\regions-mobile-390.png`

---

## 6. Canonical & Root-Layout Regression Results

| Route | `h1s` | Canonical (`rel="canonical"`) | `og:url` | `hasVideoHero` | Status |
|---|---|---|---|---|---|
| `/` | 1 | `https://it.alii.uk/` | `https://it.alii.uk/` | `true` | PASS |
| `/guides` | 1 | `https://it.alii.uk/guides` | `https://it.alii.uk/guides` | `false` | PASS |
| `/guides/student-visa` | 1 | `https://it.alii.uk/guides/student-visa` | `https://it.alii.uk/guides/student-visa` | `false` | PASS |
| `/cities` | 1 | `https://it.alii.uk/cities` | `https://it.alii.uk/cities` | `false` | PASS |
| `/regions` | 1 | `https://it.alii.uk/regions` | `https://it.alii.uk/regions` | `false` | PASS |

Zero `https://alii.uk` canonicals and zero duplicate canonical tags.

---

## 7. Test & Build Results

- `npx tsc --noEmit`: **PASS** (`0` errors)
- `npm run lint`: **PASS** (`0` errors, `7` pre-existing warnings)
- `npm test`: **PASS** (`34` test files, `341/341` tests passed)
- `npm run build`: **PASS** (exit `0`)

---

## 8. Remaining Data Limitations

1. All `21` records in `src/data/scholarships.json` have `verification_status: "unverified"`, `academic_year: null`, and `official_url: null`.
2. `35` of `40` university cities lack entries in `src/data/city-life.json` and remain marked as not yet covered.
3. All browser checks ran locally against the Wrangler Worker preview (`http://localhost:4173`), not live production.
