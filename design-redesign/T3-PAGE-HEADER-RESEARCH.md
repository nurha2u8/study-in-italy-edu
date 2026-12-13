# T3 — Secondary Page Header: Research & Decision

**Date:** 2026-12-13 · **Scope:** `src/components/PageVideoHero.tsx` (rendered from `src/routes/__root.tsx`).
**Sources:** existing `design-redesign/brandmotion-analysis/*` and `T2-NAVIGATION-RESEARCH.md` (read first, not repeated), plus a live check of the three store pages on 2026-12-13. Labels: `OBSERVED`, `INFERRED`, `UNKNOWN`.

---

## 1. New findings

| Question | Finding | Label |
|---|---|---|
| Do RIVA, QUIETUDE or TERRACE have secondary pages to copy? | No. Each store page describes the template as one self-contained `index.html` (a single page: nav, hero, sections, CTA, footer). There is no inner-page header to copy, so the pattern has to come from their **section headers**. | `OBSERVED` |
| RIVA section header | Small tracked uppercase kicker with a terracotta number (`05 WHEN TO GO`), then a large display line with one accent word (`Pick your *season.*`). Generous space above, content starts directly below. Frame `RIVA/17_15p0s`. | `OBSERVED` |
| TERRACE section header | Two columns: heading on the left, a short muted explanation on the right, aligned to the heading's baseline (`People who *live there.*`, frame `TERRACE/16_14p0s`). Image plates are framed rounded rectangles, never full-bleed behind text. | `OBSERVED` |
| Header motion | Store copy: QUIETUDE uses "split-line headline reveals" and TERRACE "split-word … reveals". Both are short, entry-only text rises; nothing loops. | `OBSERVED` (copy) / timing `INFERRED` |
| Brandmotion's own product page (a real secondary page) | Back link (`← Back to store`), category chips, one H1, one-line description, then the content. The page purpose is clear in about 200px. | `OBSERVED` |
| Template mobile section headers | The previews are desktop only. | `UNKNOWN` |

## 2. Problems in the current `PageVideoHero`

1. Dark `#111827` banner with a dark scrim on 12 daylight pages (`/finder`, `/subjects`, `/map`, `/checklist`, `/eligibility`, `/erasmus`, `/reviews`, `/consultation`, `/visitors`, `/login`, `/privacy-policy`, `/terms`); the only dark block left between the T2 header and the ivory page.
2. 210–460px tall before any useful content; on 390px the page's own form/tool starts below the fold.
3. A looping background video on every secondary page, even on phones (data cost) and behind text (contrast depends on the frame).
4. The poster `alt` repeats the title, so screen readers hear it twice.
5. Unpublished/notice states are also dark or amber-on-dark.

## 3. Decision

**A daylight "page opener", not a banner.** It borrows RIVA's kicker and display line, TERRACE's framed image plate and Brandmotion's product-page brevity. It deliberately avoids the homepage's full-bleed photo with ivory veil.

- **Surface:** ivory `--background` → faint `--surface-subtle` wash, closed by a hairline. It reads as the top of the page, not a separate band.
- **Text column:** breadcrumb (`Home / {label}`, from 640px; omitted where the page has its own, and on phones where the logo and tab bar already lead home) → terracotta kicker with a short rule (CMS eyebrow) → display title (28 → 44px, `text-balance`) → muted subtitle (max 2 lines' width) → optional notice → one **outlined** CTA. The nav already shows the solid "Free consultation" pill, so a second solid pill would compete.
- **Image plate (≥1024px only):** the CMS poster in a rounded 3:2 frame on the right; the CMS video plays inside it only on ≥1024px and without reduced motion. At 768px a plate pushed titles to three lines, so tablets get the text column alone. Phones download neither (`<picture>` media source + JS gate). The plate is decorative (`alt=""`).
- **Height:** ≈200–260px on phones, ≈300px on desktop, set by content, not `min-height`.
- **Motion:** one CSS entry rise (opacity + 10px, 60ms stagger, `--ease-editorial`) replayed per route; no motion under `prefers-reduced-motion`. CSS rather than JS, so server-rendered text is never hidden waiting for hydration.
- **Kept:** every CMS field (`eyebrow`, `title`, `subtitle`, `poster_url`, `video_url`, `video_enabled`, `cta_label/href`, `custom_notice`, `is_published`, `compact`), `headingAs`, `children` and the route list in `__root.tsx`.
