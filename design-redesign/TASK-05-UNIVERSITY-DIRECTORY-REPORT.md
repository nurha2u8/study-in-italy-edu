# TASK 05 — University Directory Redesign Report

- **Project:** `C:\Users\Asus\Music\study-in-italy-edu`
- **Branch:** `recovery/task-05-university-directory`
- **Base Commit:** `a21a95d` (`recovery/task-04-homepage`)
- **Scope:** `/universities` only (`src/routes/universities.index.tsx`)

---

## 1. Before and After Screenshots

### Before
- Desktop (`1440x900`): `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task05-before\universities-desktop.png`
- Tablet (`768x1024`): `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task05-before\universities-tablet.png`
- Mobile (`390x844`): `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task05-before\universities-mobile.png`
- Narrow Mobile (`360x800`): `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task05-before\universities-mobile-360.png`

### After
- Desktop Top (`1440x900`): `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task05-after\universities-desktop-top.png`
- Desktop Full (`1440x900`): `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task05-after\universities-desktop.png`
- Tablet Full (`768x1024`): `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task05-after\universities-tablet.png`
- Mobile Full (`390x844`): `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task05-after\universities-mobile.png`
- Narrow Mobile Full (`360x800`): `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task05-after\universities-mobile-360.png`
- Reduced Motion (`1440x900`): `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task05-after\universities-reduced-motion.png`
- Verification JSON: `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task05-after\after-report.json`

---

## 2. University Data Source & Record Count

- **Source:** `src/data/universities.ts` (wrapping `src/data/universities.json`) + live intake fee resolution via `getLiveUniversityFee(u.slug, u.fee, calls)` from `src/lib/deadlines.ts`.
- **Actual Record Count:** `47` Italian public universities across `18` regions (dynamically derived via `universities.length` and `byRegion().length`, with `16` campuses at `€0` application fee derived via `getLiveUniversityFee`).

---

## 3. Search & Filter Functionality

- **Search:** Matches across university `name`, `city`, `region`, `cgpa`, `english`, and programme names (`bachelors`, `masters`, `phd`).
- **Filters Preserved & Added:**
  - Region (`byRegion()`)
  - City (`byCity()`)
  - Application Fee (`all`, `free`, `low`, `high`)
  - English Proof (`all`, `moi`, `ielts`)
  - Quick-Filter Pills (`All`, `North`, `Central`, `South`, `Engineering`, `Business`, `Medicine`, `English-Taught`) — fixed the pre-existing bug where literal Tailwind class strings (`"text-white/75"` / `"text-[#4B5563]"`) rendered as visible text inside pills.
  - Saved-only toggle (`Saved (N)`)
  - Accessible mobile filter drawer (`Filters` / `Hide` with `aria-expanded`, `aria-controls="directory-filter-panel"`, and active filter count badge).
  - Clear-all action (`Clear all`) and helpful Empty State with `Reset All Filters`.

---

## 4. Sorting & Favourite Behavior

- **Sorting:** Added real data-backed sorting (`default` dataset order, `name-asc` alphabetical A–Z, `programmes-desc` total English programmes, `fee-asc` lowest application fee via `getLiveUniversityFee`).
- **Favourite / Bookmark:** `BookmarkButton` is positioned outside the card `<Link>` so toggling a bookmark never triggers navigation. Bookmarks persist locally in `localStorage` via `useBookmarkedUniversities` (`local-only` persistence; `Saved (1)` persisted across reload in Playwright with `savedFilteredCount: 1`).

---

## 5. University Card Design

- Removed `Tilt3DCard` and `Ambient3DBackdrop`.
- Replaced the cramped 4-column card grid and overlapping top-right pills with a clean `md:grid-cols-2 lg:grid-cols-3` editorial grid.
- Each card features a `16:10` campus photo (`getUniversityImage(u.slug)` with `/media/hero-poster.jpg` fallback), bottom-left `city, region` caption, restrained fee & degree-count row, `Master's Cutoff` and `Language Proof` `<dl>` rows, and `View Guide →` footer link.

---

## 6. Detail-Route Investigation

- Inspected `src/routes/universities.$slug.tsx` (lines 1–11) and `src/routes/blog.$slug.tsx` (lines 1–45).
- `src/routes/universities.$slug.tsx` intentionally redirects `/universities/$slug` → `/blog/$slug` (`beforeLoad: throw redirect({ to: "/blog/$slug", params: { slug: params.slug } })`), which matches `AGENTS.md` ("university names in lists and call cards link there; `/blog` redirects to `/universities`").
- `src/routes/blog.$slug.tsx` contains the full data-driven University Detail & Student Guide page (`bySlug(params.slug)`, `Requirements`, `CallCard`, `uniFacts`, `cityLife`, `ItalyMap`).
- Directory cards now link directly to `/blog/$slug` (`params={{ slug: u.slug }}`) to avoid an unnecessary redirect hop. Verified `/blog/padova` and browser back navigation to `/universities` in Playwright.

---

## 7. Desktop / Tablet / Mobile Findings & Functional Tests

### Responsive & Visual Metrics (`after-report.json`)
| Viewport | Overflow (`scrollWidth / innerWidth`) | Cards | Broken Images | Console Errors | Failed Requests |
| --- | --- | --- | --- | --- | --- |
| Desktop (`1440x900`) | `1440 / 1440` (none) | `47` | `0 / 51` | `0` | `0` |
| Tablet (`768x1024`) | `768 / 768` (none) | `47` | `0 / 51` | `0` | `0` |
| Mobile (`390x844`) | `390 / 390` (none) | `47` | `0 / 51` | `0` | `0` |
| Narrow Mobile (`360x800`) | `360 / 360` (none) | `47` | `0 / 51` | `0` | `0` |
| Reduced Motion (`1440x900`) | `1440 / 1440` (none) | `47` | `0 / 51` | `0` | `0` |

### Functional Tests (Playwright)
- Initial count: `47`
- Search by name (`"Padua"`): `1` result (`University of Padua`)
- Search by city (`"Bologna"`): `1` result
- Clear all: restored `47` results
- Region filter (`Tuscany`): `3` results
- Combined filters (`Lombardy` + `free`): `1` result
- Sort (`name-asc`): first result `Ca' Foscari University of Venice`
- Empty state (`"zzznonexistent999"`): `"No matching universities found"` visible; `Reset All Filters` restored `47`
- Bookmark persistence: `beforeReload: "Saved (1)"`, `savedFilteredCount: 1` after reload (`localStorage`-only)
- Card navigation & back: `/universities` → `/blog/padova` → `/universities`
- Mobile filter drawer (`390x844`): `aria-expanded` toggled `"false"` → `"true"`

---

## 8. Accessibility & Reduced-Motion Findings

- Added `sr-only` `<label>` elements for search, region, city, fee, English proof, and sort controls.
- Added `aria-pressed` on quick-filter pills and the `Saved` button, and `aria-expanded` / `aria-controls` on the mobile filter drawer toggle.
- Verified `prefers-reduced-motion: reduce` renders all `47` cards and `51` images with zero errors or hidden content.

---

## 9. Browser Console & Network Results

- **Console / Page Errors:** `0` across all 5 viewports.
- **Failed Network Requests:** `0` across all 5 viewports.

---

## 10. Design-Reference Observations

- Inspected publicly accessible store pages in Playwright (HTTP `200`):
  - `https://brandmotion.dev/store/terrace-realty` (*Terrace — Modern Villa Real Estate*): informed calm ivory card framing, clean property-style metadata hierarchy, and restrained image-to-spec proportions.
  - `https://brandmotion.dev/store/riva-travel-guide` (*Riva — A Slow-Travel Town Guide*): informed Italian sense of place (`city, region` overlay on campus photography and editorial directory header).
- Private/paid template source code was not accessed.

---

## 11. Regression Verification Results

- `npx tsc --noEmit`: **Exit 0** (0 errors)
- `npm run lint`: **Exit 0** (0 errors, 8 pre-existing warnings in unrelated files)
- `npm test`: **Exit 0** (**28 test files passed, 309 tests passed**)
- `npm run build`: **Exit 0** (Vite client + Nitro SSR + `scripts/prepare-deploy.mjs` completed cleanly)

---

## 12. Files Changed

- `src/routes/universities.index.tsx`
- `design-redesign/TASK-05-UNIVERSITY-DIRECTORY-REPORT.md` (this report)

---

## 13. Remaining Defects & Limitations

- Saved/bookmarked universities are stored in browser `localStorage` only (`useBookmarkedUniversities`), not synced to a server account unless authenticated separately.
- `useBookmarkedUniversities` hydrates `bookmarks` in `useEffect` (starting as `[]` on initial SSR pass) to avoid hydration mismatches.
- The global `<PageHero>` banner in `__root.tsx` remains above `/universities` because Task 05 scope is limited to `src/routes/universities.index.tsx`.

---

## 14. Commit Hash & Branch Status

- **Branch:** `recovery/task-05-university-directory`
- **Commit:** Committed on `recovery/task-05-university-directory` (see git output).
