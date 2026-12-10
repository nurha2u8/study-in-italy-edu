# TASK 11B.2A.2 — Production Canonical Host Alignment

**Date:** 2026-12-11
**Branch:** `recovery/task-11-canonical-host-alignment` (branched from `9c2ae34`)
**Base Commit:** `9c2ae34`

---

## 1. Confirmed Hosting Strategy

- **Production host:** `https://it.alii.uk`
- **Apex domain (`https://alii.uk`):** Intentionally left empty and not used to host the website.
- All public production SEO metadata (canonical links, Open Graph URLs, sitemap, and `robots.txt`) consistently uses `https://it.alii.uk`.

---

## 2. Previous Conflicting Canonical Behavior

1. **Apex domain regression in Guides (Task 11B.2A.1):**
   - `src/routes/guides.index.tsx` and `src/routes/guides.$slug.tsx` emitted `https://alii.uk/guides` and `https://alii.uk/guides/${g.slug}` for `og:url` and `<link rel="canonical">`.
2. **Duplicate & root-hardcoded canonicals in `__root.tsx`:**
   - `src/routes/__root.tsx` previously hardcoded `{ property: "og:url", content: "https://it.alii.uk/" }` and `{ rel: "canonical", href: "https://it.alii.uk/" }` unconditionally.
   - Because TanStack Router does not deduplicate `links` by `rel="canonical"`, routes defining their own `<link rel="canonical">` (`guides.index.tsx`, `guides.$slug.tsx`, `blog.index.tsx`, `blog.$slug.tsx`, `universities.$slug.tsx`, `privacy-policy.tsx`, `terms.tsx`) emitted two `<link rel="canonical">` tags, while routes without an explicit override (`/cities`, `/regions`, `/cost-calculator`, `/checklist`, etc.) inherited `https://it.alii.uk/` instead of their own path.

---

## 3. Corrected Canonical Origin & Architecture

- Added shared helper [seo.ts](file:///c:/Users/Asus/Music/study-in-italy-edu/src/lib/seo.ts):
  - `PRODUCTION_ORIGIN = "https://it.alii.uk"`
  - `buildCanonicalUrl(pathname)` normalizes pathnames, strips query/hash strings and trailing slashes (preserving `"/"`), and returns `https://it.alii.uk{path}`.
- Updated `src/routes/__root.tsx`:
  - `head: ({ matches }) => ...` resolves the deepest matched route's `pathname` and emits a single `{ rel: "canonical", href: canonicalUrl }` and default `{ property: "og:url", content: canonicalUrl }`.
- Updated `src/routes/guides.index.tsx` and `src/routes/guides.$slug.tsx`:
  - Switched `og:url` to `${PRODUCTION_ORIGIN}/guides` and `${PRODUCTION_ORIGIN}/guides/${g.slug}` (with fallback `${PRODUCTION_ORIGIN}/guides`).
  - Removed duplicate `rel: "canonical"` from child route `links` (`guides.index.tsx`, `guides.$slug.tsx`, `blog.index.tsx`, `blog.$slug.tsx`, `universities.$slug.tsx`, `privacy-policy.tsx`, `terms.tsx`) so `__root.tsx` is the single source of `<link rel="canonical">`.

---

## 4. Route-Level Browser Verification (Wrangler Worker Preview)

Verified in Chromium via Playwright against `npx wrangler dev --port 4173 --compatibility-date 2026-10-13` (`32/32` routes passed, `0` failures):

| Route | Final Path | Canonical (`rel="canonical"`) | `og:url` | Canonical Count | Duplicate SEO Tags |
|---|---|---|---|---|---|
| `/` | `/` | `https://it.alii.uk/` | `https://it.alii.uk/` | 1 | None |
| `/guides` | `/guides` | `https://it.alii.uk/guides` | `https://it.alii.uk/guides` | 1 | None |
| All 23 `/guides/$slug` | `/guides/{slug}` | `https://it.alii.uk/guides/{slug}` | `https://it.alii.uk/guides/{slug}` | 1 | None |
| `/cities` | `/cities` | `https://it.alii.uk/cities` | `https://it.alii.uk/cities` | 1 | None |
| `/regions` | `/regions` | `https://it.alii.uk/regions` | `https://it.alii.uk/regions` | 1 | None |
| `/cost-calculator` | `/cost-calculator` | `https://it.alii.uk/cost-calculator` | `https://it.alii.uk/cost-calculator` | 1 | None |
| `/checklist` | `/checklist` | `https://it.alii.uk/checklist` | `https://it.alii.uk/checklist` | 1 | None |
| `/blog` | `/blog` | `https://it.alii.uk/blog` | `https://it.alii.uk/blog` | 1 | None |
| `/universities/polimi` | `/universities/polimi` | `https://it.alii.uk/universities/polimi` | `https://it.alii.uk/universities/polimi` | 1 | None |
| `/student` (unauthenticated redirect) | `/login` | `https://it.alii.uk/login` | `https://it.alii.uk/login` | 1 | None |

---

## 5. Open Graph, Sitemap & Robots Checks

- **Open Graph & Twitter Cards:** All tested routes emit `og:url` on `https://it.alii.uk` with `descCount <= 1` and `twitterCardCount <= 1` (no conflicting apex URLs).
- **`/sitemap.xml` (HTTP `200`):** `114` `<loc>` entries all use `https://it.alii.uk/...`; zero `https://alii.uk` entries (`sitemapHasApex: false`, `sitemapHasProd: true`).
- **`/robots.txt` (HTTP `200`):** Declares `Sitemap: https://it.alii.uk/sitemap.xml`; zero `https://alii.uk` references (`robotsHasApex: false`).

---

## 6. Apex-Domain Handling

- No apex website, homepage, DNS change, Cloudflare change, or apex redirect was created.
- `https://alii.uk` is not used in any route canonical, `og:url`, sitemap, or `robots.txt` declaration.

---

## 7. Sequential Verification & Regression Tests

- Added [seo.test.ts](file:///c:/Users/Asus/Music/study-in-italy-edu/src/lib/seo.test.ts) and updated [guides-editorial.test.ts](file:///c:/Users/Asus/Music/study-in-italy-edu/src/lib/guides-editorial.test.ts):
  - `npx tsc --noEmit`: **PASS** (`0` errors)
  - `npm run lint`: **PASS** (`0` errors, `7` pre-existing warnings)
  - `npm test`: **PASS** (`33` test files, `334/334` tests passed)
  - `npm run build`: **PASS** (exit `0`)

---

## 8. Remaining Limitations

- All browser checks were run locally against the Wrangler production Worker preview (`http://localhost:4173`); live production deployment verification is out of scope and was not performed.
- Individual `/guides/$slug` pages are not yet enumerated individually in `public/sitemap.xml` (only `/guides` is listed in `sitemap.xml`), which was left unchanged as sitemap expansion was outside this host-alignment task.
