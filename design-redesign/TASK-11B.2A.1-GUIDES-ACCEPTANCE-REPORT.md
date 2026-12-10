# TASK 11B.2A.1 — Guides Browser Acceptance, Hydration & Canonical SEO Verification

**Date:** 2026-12-11
**Branch:** `recovery/task-11-guides-editorial-acceptance` (branched from `a857fcb` on `recovery/task-11-guides-editorial`)
**Ancestry Verified:** `0d0bfcc` (Task 11B.1.2), `a02263d` (Task 11B.1.1), `0549332` (Task 11B.1), `65541a3` (Task 11A)

---

## 1. Search & Category Filter — Real Browser Test Results

Tested in Chromium via Playwright against the production Wrangler Worker preview (`npx wrangler dev --port 4173 --compatibility-date 2026-10-13`, `http://localhost:4173/guides`):

| Check | Scenario | Observed Result | Status |
|---|---|---|---|
| 1 | Initial load on `/guides` | `Showing 23 of 23 guides` | PASS |
| 2 | Search `"CIMEA"` | `Showing 3 of 23 guides`; `"What is CIMEA"` guide card visible (`whatIsCimeaVisible: true`) | PASS |
| 3 | Search nonexistent term | `Showing 0 of 23 guides`; empty state visible (`emptyStateVisible: true`) | PASS |
| 4 | Clear search input | Restored to `Showing 23 of 23 guides` | PASS |
| 5 | Select `Visa` category | `Showing 4 of 23 guides` | PASS |
| 6 | Combine `Visa` category + search filter | `Showing 1 of 23 guides` | PASS |
| 7 | Reset filters | Restored to `Showing 23 of 23 guides` | PASS |
| 8 | Mobile filtering (`390×844`) | Selected `Arriving` category → `Showing 5 of 23 guides` | PASS |
| 9 | Client-side interactivity without reload | All filter transitions updated DOM live without full-page reload | PASS |

---

## 2. React Hydration Diagnostics & Final Status

- **Vite Dev Server (`npm run dev`):** During dev-mode inspection, `/guides` rendered SSR HTML via `virtual:tanstack-start-dev-client-entry` without completing interactive React event binding within 3 seconds.
- **Production Wrangler Worker Preview (`npx wrangler dev --port 4173 --compatibility-date 2026-10-13` serving `.output/server/index.mjs` + `.output/public`):** React hydration completed cleanly with zero hydration warnings, and all search, category, empty-state, and mobile-filter interactions worked live.
- **Status:** **PASS** on production Worker preview; dev-server SSR client-entry timing limitation documented below.

---

## 3. Canonical Domain Verification (`https://alii.uk`)

Updated route canonical/OpenGraph metadata from staging `it.alii.uk` to production `https://alii.uk`:
- `src/routes/guides.index.tsx`: `og:url` and `<link rel="canonical">` set to `https://alii.uk/guides`.
- `src/routes/guides.$slug.tsx`: `canonical` (used for both `og:url` and `<link rel="canonical">`) set to `https://alii.uk/guides/${g.slug}` (with fallback `https://alii.uk/guides`).
- `src/lib/guides-editorial.test.ts`: Updated canonical URL unit assertions to match `https://alii.uk/guides` and `https://alii.uk/guides/${g.slug}`.

### All 23 Guide Detail Route Checks (Wrangler Preview)

Every one of the 23 guide slugs rendered in the production Worker preview emitted:
- `https://alii.uk/guides/{slug}` in `<link rel="canonical">`
- `https://alii.uk/guides/{slug}` in `og:url`
- `h1Count: 1`

### Shared `__root.tsx` Canonical Note

`src/routes/__root.tsx` (line 57) emits a global `{ rel: "canonical", href: "https://it.alii.uk/" }` in root `head()`. Consequently, child routes emit a second `<link rel="canonical" href="https://alii.uk/guides..." />`. This shared root-head configuration was left untouched to stay within Task 11B.2A.1 scope and is recorded under Remaining Limitations.

---

## 4. Verification Wording & Unsupported Claim Findings

Corrected unsupported verification/completeness wording without altering guide architecture:
- `src/lib/page-hero-defaults.ts`: Changed `/guides` hero `eyebrow` from `"Verified Playbooks · 2026/27"` to `"Student Guides · 2026/27"`.
- `src/data/guides.ts` (line 314): Replaced `"Recommendation: Almost all 47 Italian public universities accept CIMEA..."` with `"Guidance: Many Italian public universities accept CIMEA, though individual university or programme calls may require either DOV or CIMEA—always check your target university's official instructions before applying."`.

---

## 5. Shared Root Layout (`__root.tsx` `PageVideoHero`) Regression Results

Verified in the production Worker preview across representative routes:

| Route | `h1Count` | `hasVideoHero` | Expected | Status |
|---|---|---|---|---|
| `/` | 1 | `true` | `PageVideoHero` present | PASS |
| `/cities` | 1 | `true` | `PageVideoHero` present | PASS |
| `/regions` | 1 | `true` | `PageVideoHero` present | PASS |
| `/cost-calculator` | 1 | `true` | `PageVideoHero` present | PASS |
| `/student` (redirects to `/login`) | 1 | `true` | `PageVideoHero` present | PASS |
| `/guides` | 1 | `false` | `PageVideoHero` skipped | PASS |
| `/guides/student-visa` | 1 | `false` | `PageVideoHero` skipped | PASS |

---

## 6. Screenshots & Responsive Viewport Checks

Captured on `/guides` against `http://localhost:4173` with `hasOverflow: false` across all three viewports:
- Desktop (`1440×900`): `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task11b2a1\guides-desktop-1440.png` (`hasOverflow: false`)
- Tablet (`768×1024`): `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task11b2a1\guides-tablet-768.png` (`hasOverflow: false`)
- Mobile (`390×844`): `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task11b2a1\guides-mobile-390.png` (`hasOverflow: false`)

---

## 7. Sequential Verification Checks (After Final Edits)

All checks ran sequentially after the final code/test edits:
- `npx tsc --noEmit` — **PASS** (exit `0`, `0` errors)
- `npm run lint` — **PASS** (exit `0`, `0` errors, `7` pre-existing warnings)
- `npm test` — **PASS** (exit `0`, `32` test files passed, `331/331` tests passed)
- `npm run build` — **PASS** (exit `0`, client + SSR `.output/server/index.mjs` + `.output/server/wrangler.json` built cleanly)

---

## 8. Remaining Limitations

1. **`src/routes/__root.tsx` root canonical (`https://it.alii.uk/`):** `src/routes/__root.tsx:57` still emits `{ rel: "canonical", href: "https://it.alii.uk/" }` globally, producing two `<link rel="canonical">` tags on child routes. Updating `__root.tsx` global canonical behavior should be handled in a dedicated root-SEO pass.
2. **`vite dev` hydration timing:** In `npm run dev` (`vite dev`), `/guides` rendered SSR HTML via `virtual:tanstack-start-dev-client-entry` without completing interactive hydration within 3 seconds, whereas the production Wrangler Worker build (`.output/server/index.mjs` + `.output/public`) hydrated cleanly with zero warnings and full interactivity.
