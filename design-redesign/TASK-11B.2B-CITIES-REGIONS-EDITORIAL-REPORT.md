# TASK 11B.2B — Italian Cities & Regions Editorial Redesign

**Date:** 2026-12-11
**Branch:** `recovery/task-11-cities-regions-editorial` (branched from `a43fc60`)
**Starting Commit:** `a43fc60` (with `9c2ae34`, `a857fcb`, `0d0bfcc`, `a02263d`, `0549332` in ancestry)

---

## 1. Git Preflight & Starting Commit

- Repository root: `C:\Users\Asus\Music\study-in-italy-edu`
- Starting branch: `recovery/task-11-canonical-host-alignment` (`a43fc60`)
- Created branch: `recovery/task-11-cities-regions-editorial`
- Preserved all existing untracked audit reports in `design-redesign/`.

---

## 2. Route & Component Inventory

| File | Role | Status |
|---|---|---|
| `src/routes/cities.tsx` | Italian University Cities directory (`/cities`) | Redesigned |
| `src/routes/regions.tsx` | Italian Regions & DSU Agencies (`/regions`) | Redesigned |
| `src/lib/cities-regions.ts` | Shared derivation, filtering, and canonical slug helpers | Created |
| `src/lib/cities-regions.test.ts` | Regression tests for city/region mapping, provenance, and SEO | Created |
| `src/routes/__root.tsx` | Added `/cities` and `/regions` to `PageVideoHero` skip list | Updated |
| `src/data/city-life.json` | 5-city student-life dataset | Preserved read-only |
| `src/data/universities.json` | 47 public universities dataset | Preserved read-only |
| `src/data/scholarships.json` | 21 regional DSU agency records | Preserved read-only |

No `/cities/$slug` or `/regions/$slug` sub-routes existed in `src/routes/`.

---

## 3. Original & Final City Coverage Counts

Recalculated dynamically from `src/data/universities.json` and `src/data/city-life.json`:
- **Universities:** `47` public universities
- **Unique University Cities:** `40`
- **Unique Regions:** `18`
- **City-Life Profiles Available (`city-life.json`):** `5` (`Milan`, `Rome`, `Bologna`, `Padua`, `Turin` — all 5 match `universities.json`)
- **Cities Without City-Life Profiles:** `35` (explicitly marked `"City profile not yet covered"` instead of fabricating data)

---

## 4. City & Region Data Architecture

- Implemented in [cities-regions.ts](file:///c:/Users/Asus/Music/study-in-italy-edu/src/lib/cities-regions.ts):
  - `buildCityDirectory()` groups all `47` universities by canonical `city` (`40` cities), sorts universities alphabetically, and joins `city-life.json` profiles (`null` when absent).
  - `filterCityDirectory()` supports case-insensitive search (city, region, university name, slug), region filter, and `"Profile available (5)"` toggle.
  - `buildRegionDirectory()` groups all `47` universities across `18` regions, computes unique city counts per region, and matches **all** regional DSU agencies from `scholarships.json` (fixing the previous `.find()` bug that dropped extra agencies in Lombardy and Sicily).
  - `resolveUniversityRouteSlug()` resolves every university link through `resolveCanonicalUniversitySlug()` + `bySlug()`.

---

## 5. City-Life Profile Provenance & Limitations

Audited all `5` entries in `src/data/city-life.json` (`Milan`, `Rome`, `Bologna`, `Padua`, `Turin`):
- **Supported official sources (`sources[]`):** Each of the 5 entries cites 3 official URLs:
  - Municipal transit operator (`atm.it`, `atac.roma.it`, `tper.it`, `busitaliaveneto.it`, `gtt.to.it`)
  - Regional Agenzia delle Entrate (`agenziaentrate.gov.it`)
  - Local Questura (`questure.poliziadistato.it`)
- **Provenance limitations:**
  - `rent_range`, `sim_cards`, `health_insurance`, and `trc_permesso` fee lists in `city-life.json` lack per-claim source URLs and verification dates.
  - Therefore, `/cities` surfaces the officially linked transit operator, `Agenzia delle Entrate`, `Questura`, national legal limits (`D.Lgs. 286/98`, 8-working-day `Permesso` deadline), and clickable `sources[]` links, qualifies `transit.student_pass` with a prompt to verify current academic-year fares on the operator portal, and omits unsourced `rent_range` euro amounts in favor of linking to `/guides/accommodation`.

---

## 6. Cities Design Changes (`/cities`)

- Warm ivory editorial layout (`#FAF7F2` / `#F4EFE6`, terracotta `#B4532A`, `EDITORIAL_IMAGES.studentCityExploration`).
- Removed `Tilt3DCard`, `Ambient3DBackdrop`, and `PageVideoHero` duplication.
- Added search input, region `<select>` filter, `"Profile available (5)"` toggle, live result counter, reset button, and empty-state recovery.
- Expandable `"City-life profile available (official contacts)"` drawer on the 5 covered cities; honest `"City profile not yet covered"` notice on the 35 uncovered cities.

---

## 7. Regions Design Changes (`/regions`)

- Editorial hero (`EDITORIAL_IMAGES.italianTownSunset`) with dynamic counts (`18` regions, `47` universities, `40` cities) and cross-links to `/cities` and `/scholarships`.
- Search bar with reset and empty state.
- Displays all regional DSU agencies per region (preserving multi-agency regions like Lombardy and Sicily) with agency name, verification badge (`Official source linked` vs `Call unverified`), academic year when present, and official portal link.
- Never repeats removed `€8,500` or `€7,400–€8,500` cash grant promises.

---

## 8. University Link & Slug Verification

- Every university link in `/cities` and `/regions` targets `/universities/$slug` via `resolveUniversityRouteSlug(u.slug)`.
- Verified `/universities/polimi` navigation in Playwright (`uniDestPath: "/universities/polimi"`).
- Zero `/blog/$slug` links exist in either route.

---

## 9. SEO & Canonical Verification

- Uses `PRODUCTION_ORIGIN` (`https://it.alii.uk`) from [seo.ts](file:///c:/Users/Asus/Music/study-in-italy-edu/src/lib/seo.ts).
- `/cities`: single `<link rel="canonical" href="https://it.alii.uk/cities">` and `og:url = https://it.alii.uk/cities`.
- `/regions`: single `<link rel="canonical" href="https://it.alii.uk/regions">` and `og:url = https://it.alii.uk/regions`.
- Zero `https://alii.uk` references and zero duplicate canonical tags.

---

## 10. Screenshots & Responsive Results

Captured against Wrangler production preview (`http://localhost:4173`) with `hasOverflow: false`, `brokenImgs: []`, and `h1s: 1` on all viewports:
- `/cities`:
  - Desktop (`1440×900`): `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task11b2b\cities-desktop-1440.png`
  - Tablet (`768×1024`): `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task11b2b\cities-tablet-768.png`
  - Mobile (`390×844`, `reducedMotion: true`): `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task11b2b\cities-mobile-390.png`
- `/regions`:
  - Desktop (`1440×900`): `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task11b2b\regions-desktop-1440.png`
  - Tablet (`768×1024`): `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task11b2b\regions-tablet-768.png`
  - Mobile (`390×844`, `reducedMotion: true`): `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task11b2b\regions-mobile-390.png`

---

## 11. Accessibility & Interaction Checks

- Single `<h1>` on `/cities` and `/regions`.
- `prefers-reduced-motion: reduce` verified in Playwright mobile viewport pass (`0` console/page errors).
- Interactive Playwright checks passed:
  - `/cities`: `Showing 40 of 40 cities` → search `"Milan"` (`Showing 1 of 40 cities`) → expanded Milan profile (`ATM Milano` visible) → nonexistent search empty state → `Reset filters` (`Showing 40 of 40 cities`) → region `"Lombardy"` (`Showing 5 of 40 cities`) → `"Profile available (5)"` (`Showing 1 of 40 cities`) → university link navigation to `/universities/polimi`.
  - `/regions`: `Showing 18 of 18 regions` → search `"Lombardy"` (`Showing 1 of 18 regions`) → `Reset` visible.

---

## 12. Test & Build Results

- `npx tsc --noEmit`: **PASS** (`0` errors)
- `npm run lint`: **PASS** (`0` errors, `7` pre-existing warnings)
- `npm test`: **PASS** (`34` test files, `339/339` tests passed)
- `npm run build`: **PASS** (exit `0`)

---

## 13. Remaining Unsupported Data & Limitations

1. **35 of 40 university cities** have no entry in `src/data/city-life.json` and remain marked as `"City profile not yet covered"`.
2. **No verification dates** exist in `city-life.json`, and `rent_range` / `sim_cards` / `trc_permesso` fee lists lack per-claim source citations, so unsourced rent ranges are omitted from `/cities`.
3. Browser verification ran locally against the Wrangler production Worker preview (`http://localhost:4173`), not live production.
