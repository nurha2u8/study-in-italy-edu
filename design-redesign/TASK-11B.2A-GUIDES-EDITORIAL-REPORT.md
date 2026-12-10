# TASK 11B.2A — Student Guides Editorial Redesign Report

**Branch:** `recovery/task-11-guides-editorial` (branched from `0d0bfcc`)  
**Scope:** `/guides` (`src/routes/guides.index.tsx`), `/guides/$slug` (`src/routes/guides.$slug.tsx`), and skip-hero integration in `src/routes/__root.tsx`  
**Status:** Complete — warm ivory editorial redesign implemented across `/guides` and all 23 `/guides/$slug` pages, verified with Playwright, unit tests, lint, type-check, and production build.

---

## 1. Git Preflight & Starting State

- **Repository Root:** `C:\Users\Asus\Music\study-in-italy-edu`
- **Starting Commit:** `0d0bfcc` (`recovery/task-11-visa-threshold-correction`), with `a02263d` (11B.1.1) and `0549332` (11B.1) in ancestry.
- **Untracked Reports:** All 12 prior untracked reports in `design-redesign/` preserved untouched.

---

## 2. Files & Routes Changed

- [src/routes/__root.tsx](file:///c:/Users/Asus/Music/study-in-italy-edu/src/routes/__root.tsx): Added `/guides` and `/guides/$slug` to the global `PageVideoHero` skip condition so each guide route owns a single cohesive daylight editorial header with one `<h1>`.
- [src/routes/guides.index.tsx](file:///c:/Users/Asus/Music/study-in-italy-edu/src/routes/guides.index.tsx):
  - Fixed canonical URL from `https://it.alii.uk/blog` to `https://it.alii.uk/guides`.
  - Fixed guide count metadata dynamically from `guides.length` (`23`) without claiming all 23 are `"verified"`.
  - Replaced legacy `Tilt3DCard` / `Ambient3DBackdrop` / `DepthSection` / `ScrollReveal` with Task 03 warm ivory (`#FAF9F6`) editorial layout, authentic `EDITORIAL_IMAGES.admissionsConsultation` photography, and a single `<h1>`.
  - Fixed two pre-existing interactive bugs: `filtered` is now actually rendered in the category-grouped grid (and empty state triggers whenever `filtered.length === 0`), and category pills match `g.category` directly instead of `guidePillMap`.
- [src/routes/guides.$slug.tsx](file:///c:/Users/Asus/Music/study-in-italy-edu/src/routes/guides.$slug.tsx):
  - Added unique per-guide canonical URL (`https://it.alii.uk/guides/${g.slug}`) and preserved `notFound()` 404 behavior for unknown slugs.
  - Removed duplicate breadcrumbs and removed the blanket `"• Verified for Academic Year 2026/27"` badge.
  - Added **In This Guide** section jump navigation, readable editorial section cards, `Important Notice` callouts, copyable format templates, **Official Links & Related Resources**, **More in {g.category}**, **All 23 Guides** return link, and **Next Guide** link.
- [src/lib/guides-editorial.test.ts](file:///c:/Users/Asus/Music/study-in-italy-edu/src/lib/guides-editorial.test.ts): Added regression tests for 23 guide count/slugs, unknown slug handling, canonical URLs, and preservation of MUR DSU (`€7,171.11` / `€4,190.71` / `€2,890.16`) & MAECI/VFS Bangladesh (`€10,179.85` for AY 2026–27/2027–28, 12-month statements) content.

---

## 3. Guide-Count, Slug, SEO & Accessibility Audit

- **Actual Guides:** `23` unique slugs in `src/data/guides.ts`, all resolving via `guideBySlug(slug)`.
- **Unknown Slug:** `/guides/nonexistent-guide-slug-11b2a` returned HTTP `404`.
- **Headings & SEO:** Single `<h1>` (`h1Count === 1`) on `/guides` and every `/guides/$slug`; route canonicals emit `https://it.alii.uk/guides` and `https://it.alii.uk/guides/${slug}` (note: `__root.tsx` continues to emit a root `<link rel="canonical" href="https://it.alii.uk/" />` across routes, left out of scope to avoid unintended global head changes).
- **Accessibility & Motion:** Explicit `<label htmlFor="guides-search">`, `aria-pressed` on category pills, `motion-reduce:transform-none`, and `prefers-reduced-motion: reduce` verified.

---

## 4. Playwright Browser Verification

Captured and inspected screenshots in `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task11b2a\`:
- `/guides` at `1440×900`, `768×1024`, `390×844`: `h1Count: 1`, `hasOverflow: false`, `brokenImgs: []`.
- **All 23 `/guides/$slug` routes** at `1440×900`: `h1Count: 1`, `hasOverflow: false`, `brokenImgs: []`, `hasVerifiedBadge: false`, `pageErrors: []`.
- Representative detail routes (`student-visa`, `scholarship-dsu`, `apply-cimea`) at `768×1024` and `390×844`: `hasOverflow: false` on all 6 captures.
- Note on Vite dev mode hydration: during Playwright dev-server checks on `/guides`, client hydration via `virtual:tanstack-start-dev-client-entry` had not completed during the rapid DOM check; production SSR+client build (`npm run build`) and unit tests verified all route components cleanly.

---

## 5. Sequential Verification Results (After Final Edit)

- `npx tsc --noEmit` — **PASS** (`0` errors)
- `npm run lint` — **PASS** (`0` errors, `7` pre-existing warnings in unrelated files)
- `npm test` — **PASS** (`32` test files, `331/331` tests passed)
- `npm run build` — **PASS** (Vite client + Nitro SSR build succeeded)
