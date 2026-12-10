# TASK 04 — Homepage Redesign Report

- **Project:** `C:\Users\Asus\Music\study-in-italy-edu`
- **Branch:** `recovery/task-04-homepage`
- **Base Commit:** `38ec6ab` (`recovery/task-03-design-system`)
- **Scope:** Homepage only (`src/routes/index.tsx` and `src/components/ScrollHero.tsx`)

---

## 1. Homepage Before / After Screenshots

### Baseline (Before)
- Desktop (`1440x900`): `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-baseline\home-desktop.png`
- Tablet (`768x1024`): `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-baseline\home-tablet.png`
- Mobile (`390x844`): `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-baseline\home-mobile.png`

### Redesigned (After)
- Desktop Hero (`1440x900`): `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task04\home-desktop-hero.png`
- Desktop Full (`1440x900`): `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task04\home-desktop.png`
- Tablet Full (`768x1024`): `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task04\home-tablet.png`
- Mobile Full (`390x844`): `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task04\home-mobile.png`
- Narrow Mobile Full (`360x800`): `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task04\home-mobile-360.png`
- Reduced Motion (`1440x900`, `prefers-reduced-motion: reduce`): `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task04\home-reduced-motion.png`
- Raw Metrics JSON: `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task04\report.json`

---

## 2. Design Decisions & Defects Fixed

1. **Removed Duplicate Mid-Page Footer:** `src/routes/index.tsx` previously rendered a hardcoded `<footer className="bg-[#111827]...">` with placeholder contact details mid-page, duplicating the global `<Footer />` in `src/routes/__root.tsx`. Removed it so the homepage ends cleanly in a single global footer (`footerCount === 1`).
2. **Fixed Broken Split Editorial Cards:** Previously, `ImageReveal` blocks sat inline above dark-gradient text layers instead of side-by-side, producing broken grey/dark gradient boxes. Replaced with a crisp 2-column warm daylight split for **Regional DSU Scholarships & Tuition Waivers** and a clean 2-column **Consultation** spread.
3. **Activated `ScrollHero` with Explicit Task 04 CTAs & Mobile/Reduced-Motion Guards:** Replaced the inline hero duplicate in `src/routes/index.tsx` with `<ScrollHero />`, configured Primary CTA (`Explore Universities` → `/universities`), Secondary CTA (`Explore Deadlines (11 Open)` → `/deadlines`), and Consultation CTA (`Book Free Consultation` → `/consultation`), disabled heavy video download on `<640px` mobile, `saveData` connections, and `prefers-reduced-motion: reduce`, and removed permanent `will-change: transform`.
4. **Eliminated Repetitive Card-Grid Stacking:** Consolidated the two stacked 2×2 university photo grids into one featured 4-university photo showcase (`padova`, `bologna`, `sapienza`, `polimi`) plus a compact regional quick-access strip (`florence`, `pisa`, `turin`, `milan`) linking directly to `/blog/$slug`.
5. **Verified Data Only:** Trust metrics use live dataset counts (`47` public universities from `src/data/universities.ts`, `83` tracked intake calls and `11` open rounds from `callsQuery` + `getCallStatusDetail`). Zero fabricated student counts, ratings, or admission guarantees.

---

## 3. Reference Patterns Adapted

- **Riva:** Full-bleed Italian town hero with warm scrim, oversized display typography (`font-display`), and editorial storytelling rhythm for Student Life in Italy.
- **Quietude:** Warm ivory daylight canvas (`#FAF9F6`), generous section breathing room, restrained typography reveals without hiding content (`h1Opacity: "1"`).
- **Terrace:** Refined editorial card proportions (`aspect-[16/10]`), subtle borders (`border-[#111827]/10`), and clear hierarchy across Universities, DSU, and Guides.
- **Spire:** Interactive sticky 6-step admissions roadmap (`JourneyShowcaseSection`) with live stage progress bar and functional planning tool links.

---

## 4. Actual Assets Reused

All imagery and video are served from existing local assets defined in `src/data/editorial-assets.ts` and `src/data/university-images.ts`:
- Hero video & poster: `HERO_MEDIA.videoUrl` (`/media/editorial/eurobangla-italy-hero.mp4`) and `HERO_MEDIA.poster` (`eurobangla-italy-hero.webp`)
- DSU Scholarship spread: `EDITORIAL_IMAGES.scholarshipFinancialPlanning`
- Student Life stories: `EDITORIAL_IMAGES.campusLifeOutdoor`, `EDITORIAL_IMAGES.studentAccommodation`, `EDITORIAL_IMAGES.italianTownSunset`, `EDITORIAL_IMAGES.studentTransport`
- Consultation spread: `EDITORIAL_IMAGES.admissionsConsultation`
- Featured universities: `UNIVERSITY_IMAGES` for `padova`, `bologna`, `sapienza`, `polimi`

---

## 5. Homepage Section Inventory

1. **A. Cinematic Hero (`ScrollHero`)** — Headline, value proposition, Explore Universities / Explore Deadlines / Book Free Consultation CTAs, 4-pillar trust strip.
2. **B. Discovery & Verified Trust Strip** — `UniversalSearchBar`, `LivePulseStrip`, and 4-column verified metrics (`47` Public Universities, `83` Tracked Intake Calls / `11` Open, `Up to 100%` DSU Tuition Waiver, `IELTS 6.0` Dhaka Visa Track).
3. **C. Admissions Journey (`JourneyShowcaseSection`)** — Sticky 6-step roadmap linking to `/eligibility`, `/guides/declaration-of-value-dov`, `/checklist`, `/scholarships`, `/cents-seat-tracker`, `/guides`.
4. **D. Live Deadline Discovery** — `DeadlineCountdownCard` + 6-card `CallCard` grid sorted by `sortCalls(data)` (`src/lib/deadlines.ts`) → `/deadlines`.
5. **E. University Discovery** — 4 featured `UniversityPhotoCard` items + 4 quick-access campus links → `/blog/$slug` and `/universities`.
6. **F. DSU Scholarships & PhD Pathway** — 2-column warm daylight DSU spread (→ `/scholarships`, `/cost-calculator`) + PhD `Dottorato di Ricerca` summary (→ `/guides/phd-in-italy`).
7. **G. Student Life in Italy** — 4-card editorial story grid covering Campus, Accommodation, Italian Cities, and Transport/Settlement (→ `/universities`, `/cost-calculator`, `/cities`, `/guides`).
8. **H. Admissions Tools, Verified Guides & Pathways** — 5-tile Planning Suite (`/deadlines`, `/cents-seat-tracker`, `/finder`, `/cost-calculator`, `/map`), 6 live `guides` cards (`/guides/$slug`), and `HomeExtras` (Eligibility Pathways, Reviews banner, FAQ accordion).
9. **I. Consultation & Conversion** — 2-column Consultation spread (manual WhatsApp click + `/consultation`) + `ConsultationForm`, flowing into the single global `Footer`.

---

## 6. Functional Interactions Tested (Playwright)

| CTA Label | Expected Path | Actual Path | Result |
| --- | --- | --- | --- |
| Explore Universities | `/universities` | `/universities` | PASS |
| Explore Deadlines | `/deadlines` | `/deadlines` | PASS |
| Explore Regional DSU Portals | `/scholarships` | `/scholarships` | PASS |
| Book Free Consultation | `/consultation` | `/consultation` | PASS |

---

## 7. Desktop / Tablet / Mobile Observations

| Viewport | Overflow (`scrollWidth / innerWidth`) | Broken Images | Footers | Console Errors |
| --- | --- | --- | --- | --- |
| Desktop (`1440x900`) | `1440 / 1440` (none) | `0 / 14` | `1` | `0` |
| Tablet (`768x1024`) | `768 / 768` (none) | `0 / 14` | `1` | `0` |
| Mobile (`390x844`) | `390 / 390` (none) | `0 / 14` | `1` | `0` |
| Narrow Mobile (`360x800`) | `360 / 360` (none) | `0 / 14` | `1` | `0` |
| Reduced Motion (`1440x900`) | `1440 / 1440` (none) | `0 / 14` | `1` | `0` |

---

## 8. Accessibility & Reduced-Motion Findings

- `prefers-reduced-motion: reduce` disables hero background video playback and renders the high-priority WebP poster immediately.
- Hero heading and CTAs render with `initial={false}` (`h1Opacity: "1"`), ensuring zero content is hidden while waiting for JavaScript.
- Narrow viewports (`<640px`) and `navigator.connection.saveData` skip background video download and display the poster image.
- Touch targets on primary/secondary CTAs and quick-access links meet `min-h-[40px]`–`min-h-[48px]`.

---

## 9. Console & Network Results

- **Console / Page Errors:** `0` across all 5 tested browser contexts.
- **Network Requests:** All 14 images, CSS, and JS bundles loaded with HTTP 200. The only aborted request logged by Playwright was `/media/editorial/eurobangla-italy-hero.mp4` (`net::ERR_ABORTED`) when the headless test context closed while the looping video range stream was open.

---

## 10. Performance Observations

- Removed permanent `will-change: transform` from `[data-hero-section]`.
- Hero poster uses `fetchPriority="high"` and `decoding="sync"` with `srcSet`; below-the-fold editorial images use `loading="lazy"`.
- Mobile `<640px` avoids downloading the hero `.mp4` video.

---

## 11. Type-Check, Lint, Test & Build Results

- `npx tsc --noEmit`: **Exit 0** (0 errors)
- `npm run lint`: **Exit 0** (0 errors, 8 pre-existing warnings in unrelated files)
- `npm test`: **Exit 0** (**28 test files passed, 309 tests passed**)
- `npm run build`: **Exit 0** (Vite client + Nitro SSR + `scripts/prepare-deploy.mjs` completed cleanly)

---

## 12. Modified Files

- `src/components/ScrollHero.tsx`
- `src/routes/index.tsx`
- `design-redesign/TASK-04-HOMEPAGE-REDESIGN-REPORT.md` (this report)

No backend, authentication, database, migration, or unrelated route files were modified.

---

## 13. Remaining Limitations

- Individual inner pages (`/universities`, `/deadlines`, `/scholarships`, `/student`, etc.) were intentionally not redesigned in Task 04 and remain scheduled for subsequent tasks.
- A pre-existing cookie consent banner (`CookieConsent`) appears in the bottom-left corner on first visit until dismissed.

---

## 14. Git Branch & Commit Information

- **Branch:** `recovery/task-04-homepage`
- **Commit:** Committed on `recovery/task-04-homepage` (see final git status output).
