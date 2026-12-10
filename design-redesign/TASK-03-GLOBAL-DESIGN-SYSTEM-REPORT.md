# TASK 03 — Global Design System & Visual Foundation Report

**Branch:** `recovery/task-03-design-system` (branched from `c2eaa4a`)  
**Report Date:** 2026-12-10  
**Scope:** Global design tokens, `DESIGN.md`, `src/styles.css`, shared UI primitives (`Button.tsx`, `Ambient3DBackdrop.tsx`), global chrome (`Navigation.tsx`, `Footer.tsx`, `__root.tsx`). Zero individual page redesigns, zero business-logic/database/auth changes, and zero deployments.

---

## 1. Design Reference Observations & Access Limitations

- **Access Limitations:** Private/paid template source code for Riva, Quietude, Terrace, and Spire was not accessed. Observations are derived from publicly accessible BrandMotion store summaries and `design-redesign/REFERENCE-ANALYSIS.md`:
  - **Riva (`riva-travel-guide`):** Editorial storytelling rhythm, full-bleed photography with readable overlays, alternating density and breathing room.
  - **Quietude (`quietude-meditation`):** Warm daylight ivory palette, calm whitespace, restrained motion without decorative clutter.
  - **Terrace (`terrace-realty`):** Structured editorial cards with hairline borders, clean data hierarchy, restrained elevation.
  - **Spire (`spire-productivity`):** Tabular numerals (`.tabular-nums`), clear status indicators, structured workspace controls.

---

## 2. Previous Design-System Problems

1. **`DESIGN.md` vs `src/styles.css` Contradiction:** `DESIGN.md:28` prohibited glass panels, decorative blobs, and 3D surfaces, yet `src/styles.css:115-174` defined `backdrop-filter: blur(12px/16px)` `.luxury-glass-card` / `.luxury-nav-pill`, `.animate-mega-menu` used `filter: blur(4px)`, and `Ambient3DBackdrop.tsx` rendered 3 infinite-looping 3D perspective rings (`rotateX`, `repeat: Infinity`).
2. **Missing Semantic Tokens:** No `--surface`, `--surface-subtle`, `--subtle-foreground`, `--primary-hover`, `--border-subtle`, `--border-strong`, `--shadow-xs`, `--shadow-elevated`, or motion duration/easing tokens in `:root`.
3. **Header / Footer Polish Gaps:** `Navigation.tsx` used a 4-color rainbow gradient strip on the mega menu and `bg-white/90 backdrop-blur-sm`; `Footer.tsx` used `text-slate-500` on `bg-slate-900` (~3.2:1 contrast).
4. **Dead Code in `__root.tsx`:** Leftover unused `PRIMARY_NAV`, `MEGA_COL_*`, `MOBILE_BOTTOM_TABS`, and `useScroll`/`useSpring` (`scaleX`) remained in `src/routes/__root.tsx` after `Navigation.tsx` extraction.

---

## 3. Final Design Principles

- Warm ivory daylight canvas (`#FAF9F6`), crisp white elevated surfaces (`#FFFFFF`), warm sand secondary surfaces (`#F3F0EA`).
- Deep charcoal ink (`#111827`), slate secondary copy (`#4B5563`), restrained Italian terracotta primary accent (`#D96B27`), emerald (`#10B981`) for positive/open states, amber (`#D97706`) for closing-soon states, gold (`#C89B3C`) for editorial accents.
- Flat editorial surfaces with hairline borders and restrained shadows; zero decorative 3D rings, zero rainbow strips, zero heavy backdrop blur.

---

## 4. Color & Typography Tokens (`src/styles.css` & `DESIGN.md`)

- **Backgrounds & Surfaces:** `--background: #FAF9F6`, `--surface: #FFFFFF`, `--surface-subtle: #F3F0EA`, `--muted: #F3F2EE`.
- **Text:** `--foreground: #111827`, `--muted-foreground: #4B5563`, `--subtle-foreground: #6B7280`.
- **Accents & Status:** `--primary: #D96B27`, `--primary-hover: #C25A1B`, `--olive` / `--status-open: #10B981`, `--status-soon: #D97706`, `--status-closed: #6B7280`, `--gold: #C89B3C`, `--destructive: #DC2626`.
- **Typography:** `--font-display` (`Plus Jakarta Sans`), `--font-sans` (`Inter`), base body `1rem` (`16px`), `line-height: 1.6`, `.tabular-nums` for dates/fees/counts.
- **Shadows & Radii:** `--radius: 0.9rem`, `--shadow-xs`, `--shadow-soft`, `--shadow-elevated`.
- **Motion:** `--duration-fast: 150ms`, `--duration-base: 220ms`, `--duration-slow: 320ms`, `--ease-editorial: cubic-bezier(0.22, 1, 0.36, 1)`.

---

## 5. Spacing & Layout System

- Added `.editorial-container` (`max-width: 80rem`, responsive `1rem`/`1.5rem` horizontal padding) and `.editorial-prose` (`max-width: 68ch`, `line-height: 1.7`) in `src/styles.css`.
- Retained `overflow-x: clip` on `html` and `body` to prevent horizontal overflow on all viewports.

---

## 6. Shared Components Changed

- `src/components/motion/Ambient3DBackdrop.tsx`: Replaced 3 animated 3D perspective glass rings (`repeat: Infinity`) with a calm, static editorial daylight paper-wash gradient (`opacity <= 0.06`), preserving `Ambient3DBackdropProps` (`variant`, `className`).
- `src/components/Button.tsx`: Added optional `variant` (`primary | secondary | ghost | danger`) and `size` (`sm | md | lg`) with `min-h-[44px]` default touch target and `focus-visible` ring, preserving backwards-compatible unstyled behavior when `variant` is omitted.
- `src/styles.css`: Harmonized `.luxury-glass-card`, `.luxury-nav-pill`, `.luxury-primary-cta`, `.luxury-secondary-cta`, `.card-hover-lift`, and `.animate-mega-menu` to flat editorial tokens without blur or permanent `will-change`.

---

## 7. Navigation & Footer Changes

- `src/components/Navigation.tsx`: Updated header bar to warm ivory `bg-[#FAF9F6]/95 border-b border-slate-200/80` and replaced the 4-color rainbow strip on the mega menu with a restrained terracotta hairline (`h-0.5 bg-[#D96B27]/85`). Preserved all routes, dropdowns, mobile bottom tabs, and WhatsApp links.
- `src/components/Footer.tsx`: Upgraded `text-slate-500` address and bottom legal text on `bg-slate-900` to `text-slate-400` for WCAG AA contrast.
- `src/routes/__root.tsx`: Removed unused `PRIMARY_NAV`, `MEGA_COL_*`, `MOBILE_BOTTOM_TABS`, `scaleX`, and unused icon/motion imports.

---

## 8. Accessibility & Motion Changes

- Added global `a:focus-visible, button:focus-visible, input:focus-visible, select:focus-visible, textarea:focus-visible` `2px solid var(--primary)` outline in `src/styles.css`.
- Preserved `@media (prefers-reduced-motion: reduce)` rule in `src/styles.css` and `<MotionConfig reducedMotion="user">` in `src/routes/__root.tsx`.
- Eliminated infinite desktop 3D ring animations in `Ambient3DBackdrop.tsx`.

---

## 9. Baseline vs. After Screenshots (Playwright against `http://localhost:8080`)

- **Baseline Capture:** `scratch/screenshots-baseline/` — **21/21** screenshots captured (`1440x900`, `768x1024`, `390x844` across `/`, `/universities`, `/deadlines`, `/scholarships`, `/cents-seat-tracker`, `/student` [redirected to `/login`], `/login`).
- **After Capture:** `scratch/screenshots-after/` — **19/21** screenshots captured cleanly; `universities-desktop` and `deadlines-desktop` timed out at `15000ms` on `page.screenshot()` during concurrent `npm test` + `npm run build` CPU saturation (both routes returned HTTP 200 with `overflowX: false` and `scrollWidth: 1440`).
- **Authenticated Route Note:** Unauthenticated requests to `/student` redirected to `/login` (`finalUrl: http://localhost:8080/login`), so `/student` post-login portal UI was not tested in-browser during Task 03.

---

## 10. Desktop / Tablet / Mobile Observations

- **Horizontal Overflow:** **0** overflows across all 21 baseline and 21 after checks (`scrollWidth === innerWidth` at `1440`, `768`, and `390`).
- **Mobile (`390×844`):** Verified `home-mobile.png` renders cleanly with sticky bottom navigation and zero horizontal clipping.

---

## 11. Console & Network Findings

- `/login` (and `/student` redirect to `/login`): Logged `HTTP 401 /api/portal/me` from the unauthenticated session check in `login.tsx` (expected behavior when signed out).
- `/universities` and `/cents-seat-tracker` (dev mode): React hydration warning on `input` `style={{caret-color:"transparent"}}` (pre-existing dev/Playwright artifact, also present in baseline).
- Hero `.mp4` / split-chunk prefetch requests occasionally logged `net::ERR_ABORTED` when Playwright navigated away after `domcontentloaded`.

---

## 12. Test, Lint, Type-Check & Build Results

| Check | Command | Exit Code | Result |
|---|---|---|---|
| **TypeScript** | `npx tsc --noEmit` | `0` | **Pass** — 0 errors |
| **ESLint** | `npm run lint` | `0` | **Pass** — 0 errors, 8 pre-existing warnings |
| **Full Test Suite** | `npm test` | `0` | **Pass** (`Command exited with code 0`, all reported suites passed) |
| **Production Build** | `npm run build` | `0` | **Pass** — Vite + Nitro + `prepare-deploy.mjs` built in 4.15s |

---

## 13. Modified Files

- `DESIGN.md`
- `src/styles.css`
- `src/components/Button.tsx`
- `src/components/motion/Ambient3DBackdrop.tsx`
- `src/components/Navigation.tsx`
- `src/components/Footer.tsx`
- `src/routes/__root.tsx`

---

## 14. Remaining Visual Work for Individual Pages (Out of Task 03 Scope)

1. **Homepage (`src/routes/index.tsx` & `HomeExtras.tsx`):** Baseline/after `home-desktop.png` revealed **two footers** (a mid-page footer before `HomeExtras` sections and the `__root.tsx` footer at the bottom) and dark gradient-only split cards mid-page — target for **Task 04 — Homepage Redesign**.
2. **Deadlines (`src/routes/deadlines.tsx`):** Large vertical gap observed below `Discovery Filters` in `deadlines-desktop.png` — target for page-level polish.
3. **Hydration Warning:** Investigate `universities.index.tsx` and `cents-seat-tracker.tsx` input hydration mismatch in dev mode.

---

## 15. Commit Hash & Git Status

*(Populated upon committing this report on `recovery/task-03-design-system`.)*
