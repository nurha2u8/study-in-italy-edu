# TERRACE — Modern Villa Real Estate (Forensic Analysis)

## 1. Source URL
- **Brandmotion Store Page:** `https://brandmotion.dev/store/terrace-realty`
- **Public Preview Video Media:** `https://media.brandmotion.dev/previews/terrace-realty.mp4?v=2f7uz`
- **Preview Poster:** `https://media.brandmotion.dev/previews/terrace-realty-card.webp?v=ino`
- **Live Ungated HTML Demo:** None published (single-file HTML/CSS/JS source is behind paid checkout at $14.99; not purchased or bypassed).

## 2. Date Inspected
- **2026-12-12** (UTC `2026-12-12T19:09Z` / local `2026-12-13 01:09 +06:00`)

## 3. Browser and Viewport Information
- **Tooling:** REA MCP + Headless Chrome `159.0.8154.6` via CDP 1.3.
- **Store Viewports Inspected (Exact measured):** `1440×900` (desktop), `1024×768` (laptop), `768×1024` (tablet), `390×844` (mobile).
- **Preview Video Resolution (Exact measured):** `1152×720` (`16:10`), `18.5s` duration, `autoplay: true`, `loop: true`, `muted: true`, `controls: false`, `playsInline: true`.

## 4. Overall Visual Identity
TERRACE is a **daylight-first architectural real-estate editorial experience** pairing a warm alabaster/white canvas (`~#FDFCF9`) with crisp architectural photography, refined high-contrast serif typography (Cormorant, explicitly named in store metadata), a coral-rose primary accent (`~#F43F5E`), and one deliberate high-contrast charcoal island (`~#141318`) for the interactive mortgage calculator. It excels at **search-bar utility in the hero**, **clean 3-column property cards with favourite hearts**, and **live financial visualization (sliders + SVG donut chart)**.

## 5. Full Page Section Inventory (Observed from 18.5s Walkthrough)

| # | Section | Purpose | Surface / Background | Key Layout & Elements | Observed Frames |
|---|---|---|---|---|---|
| 0 | **Header / Navigation** | Primary navigation & dual CTAs | Transparent white-text over hero photo at `y=0`; transitions to **solid white full-width sticky header** with hairline bottom border (`1px`) on scroll | Left: 3-bar architectural mark + serif `Terrace`; Center: `Homes`, `Calculator`, `Agents`, `Our approach`; Right: ghost pill `Sell with us` + solid coral-rose pill `Book a viewing` | `01_0p0s.jpg`, `07_5p0s.jpg`, `10_8p0s.jpg` |
| 1 | **Hero — Dusk-Dial Villa & Search Bar** | Atmospheric showcase + immediate property search | Full-bleed cantilevered cliffside villa photo with live CSS color-grading | Bottom-left: `FEATURED · VILLA ARENAL, CAP DE FORMENTOR`, serif H1 `Find the terrace you'll *grow old on.*`. Bottom-right: dark frosted **Dusk Dial** widget (`19:20` \| `GOLDEN HOUR`, sky-to-night gradient track `15:00` → `23:00` labeled `Drag to see it at any hour`). Bottom full-width white pill **Search Bar**: `LOCATION (Mallorca)` \| `SETTING (Any)` \| `BUDGET (€2M – €5M)` \| coral-rose `Search homes Q` button | `01_0p0s.jpg`, `05_3p0s.jpg` |
| 2 | **01 — Since 2009 (Editorial Manifesto & Counters)** | Brand authority & trust metrics | Warm alabaster (`~#FDFCF9`) | Asymmetric 12-col layout: left rail `01 — SINCE 2009`; right large editorial serif statement (`We represent homes that were designed, not merely built... *visited by our own architects*`). Below hairline rule: 3-column counter strip (`1,280`, `140+`, `52 days`) with subtle vertical dividers | `07_5p0s.jpg` |
| 3 | **02 — Featured Homes** | Filterable property directory with favourites | Warm alabaster (`~#FDFCF9`) | 3-column property cards (`Jardim Leste €2.45M`, `Casa Lume €3.75M`, `Villa Nísos €2.9M`) with rounded architectural photos (cropped & re-graded from one source photo), top-left status pills (`PRICE REDUCED`, `OPEN SAT`, bottom-left `3D TOUR`), top-right circular white favourite heart button, serif title + right-aligned price, location subtitle, and hairline specs row (`beds · baths · m²`) | `10_8p0s.jpg` |
| 4 | **03 — Our Approach** | Architectural process | Warm alabaster (`~#FDFCF9`) | 2-column split: left rounded architectural photo; right `03 — OUR APPROACH` + `Architecture...` | `10_8p0s.jpg` (bottom) |
| 5 | **04 — Mortgage Calculator** | Live financial modeling with sliders & donut chart | Dark charcoal rounded container (`~#141318`, `border-radius: ~24px`) set inside alabaster page | Eyebrow `04 — MORTGAGE CALCULATOR`, serif `What it costs, *month to month.*`, right disclaimer (`An estimate with today's average cross-border rates...`). 2-column interactive body: left coral-red range sliders (`PROPERTY PRICE €3,200,000`, `DEPOSIT 30%`, plus term/rate); right elevated dark card with 2-segment SVG **donut chart** (coral vs white) + large serif `ESTIMATED MONTHLY €11,700` + `on a loan of €2,240,000` | `13_11p0s.jpg` |
| 6 | **05 — Regional Lead Agents** | Human trust & regional expertise | Warm alabaster (`~#FDFCF9`) | `People who *live there.*` + right subtitle. 4-column white cards (`Marta Coll`, `Tomás Ferreira`, `Céline Aubert`, `Nikos Varela`) with soft architectural gradient monogram squares (`M`, `T`, `C`, `N`), region subtitle, language code chips (`ES CA EN DE`), listing count, and coral `Message →` link | `16_14p0s.jpg` |
| 7 | **06 — Pull-Quote Testimonial** | Client endorsement | Warm alabaster (`~#FDFCF9`) | Centered large serif quote with coral italic emphasis (`*We signed the next morning*`) + attribution (`Hanne & Felix Brandt · Villa Arenal, 2025`) | `18_16p0s.jpg` |
| 8 | **07 — Private Viewing Form** | Conversion / booking form | Rounded dark-photo banner on alabaster | Left: `07 — PRIVATE VIEWING`, `See it at *the right hour.*`, description; Right: floating white rounded card (`Book a viewing`: Full name, Email, Villa select, Time select `At sunset`, Mode select `In person`, coral pill `Request viewing`, reassurance note `No fees for buyers. We reply within one working day.`) | `18_16p0s.jpg`, `19_17p5s.jpg` |
| 9 | **Footer** | Site directory & contact | Warm alabaster (`~#FDFCF9`) | Clean 4-column light footer (`Terrace` + office locations, `BUY`, `SELL`, `CONTACT` with email/phone) + subtle pale watermark monogram at bottom | `19_17p5s.jpg` |

## 6. Typography Specification

### Store Page (Exact Measured via CDP)
- **Display H1:** `"Bricolage Grotesque"`, `60px` desktop (`36px` mobile), weight `700`, line-height `60px`.
- **Body:** `"Open Sans"`, `16px`, weight `400`, line-height `24px`.

### TERRACE Template (Observed from Keyframes + Store Metadata)
- **Display / Headings:** **Cormorant** (confirmed by store "Under the hood: split-word Cormorant reveals") — refined, tall, light-weight editorial serif with expressive italic contrast (`*grow old on.*`, `*month to month.*`, `*live there.*`).
  - Hero H1: ~64–72px (approximate visual estimate).
  - Section H2: ~44–54px (approximate).
  - Card titles & prices: ~20–24px serif.
- **Body & UI Controls:** Clean sans-serif (~13–15px) for body copy, form inputs, and property specs.
- **Eyebrows & Labels:** Uppercase monospace/small-caps (`01 — SINCE 2009`, `04 — MORTGAGE CALCULATOR`, `PROPERTY PRICE`, `ESTIMATED MONTHLY`), ~11px tracked out.

## 7. Color Specification (Approximate Visual Estimates from Keyframes)

| Role | Approximate Hex | Observed Usage |
|---|---|---|
| Primary Daylight Canvas | `~#FDFCF9` | Main editorial background & footer |
| Elevated Card Surface | `~#FFFFFF` | Sticky header, search bar, agent cards, viewing form card |
| Dark Financial Island | `~#141318` | Mortgage calculator container |
| Dark Calculator Sub-Card | `~#1C1B22` | Donut chart + monthly readout card |
| Primary Ink | `~#18181B` | Headings, prices, active nav links |
| Secondary / Muted Ink | `~#6B7280` | Descriptions, specs, labels |
| Primary Accent (Coral Rose) | `~#F43F5E` | `Book a viewing`, `Search homes`, `Request viewing`, `OPEN SAT`, slider active tracks, donut interest arc, italic accents |
| Soft Peach Italic (on Dark) | `~#F6B092` | `*month to month.*`, `*the right hour.*` on dark surfaces |
| Hairline Dividers | `~rgba(24, 24, 27, 0.08)` | Header border, card spec dividers, stat-row rules |

## 8. Layout and Spacing (Approximate Visual Estimates)
- **Hero Search Bar:** Anchored cleanly at the bottom of the hero viewport (floating white pill bar with 3 segmented fields + right-aligned coral CTA), making discovery immediate above the fold.
- **Editorial Asymmetry:** Section 01 uses a ~30% empty left rail holding only `01 — SINCE 2009` and a ~70% right content column — creating calm architectural whitespace.
- **Card Grid Density:** 3-up for property listings (balanced photo aspect ~4:3), 4-up for regional agents.

## 9. Component Inventory
1. **Transparent-to-Solid White Sticky Header** (dual CTA: ghost + solid coral).
2. **Hero Dusk-Dial Lighting Widget** (`15:00`–`23:00` gradient slider + live clock/phase label).
3. **Hero Multi-Field Pill Search Bar** (Location, Setting, Budget, Submit).
4. **Property Discovery Card** (status badge, circular heart favourite toggle, price, specs row).
5. **Interactive Mortgage Calculator** (4 range sliders + live 2-segment SVG donut chart + monthly payment card).
6. **Regional Agent Card** (gradient monogram avatar, language badges, listing count, contact link).
7. **Floating Split Viewing Form Card** (2-col inputs, selects, full-width coral CTA, trust note).

## 10. Interaction Behavior
> **Evidence boundary:** Live dragging/clicking inside the TERRACE template HTML was **not** executed (source gated behind paid checkout). Every behavior below is explicitly classified:
- **Dusk Dial:** Resting widget at `19:20 · GOLDEN HOUR` (`15:00`–`23:00` track) is `OBSERVED` in `01_0p0s.jpg` and `05_3p0s.jpg`. Live 15:00→23:00 CSS-filter re-grading, sinking sun, and stars are `ADVERTISED` (not scrubbed in the walkthrough video; exact CSS filter math is `UNKNOWN`).
- **Property filters & favourites:** 3-column property cards, status pills, and circular heart buttons are `OBSERVED` in `10_8p0s.jpg`. Live filtering by setting and saving/unsaving favourites are `ADVERTISED`.
- **Mortgage calculator sliders & donut chart:** Rendered calculator UI (`€3,200,000`, `30%`, 2-segment SVG donut, `€11,700` on `€2,240,000` loan) is `OBSERVED` in `13_11p0s.jpg`. Live 4-slider recalculation and SVG arc updates are `ADVERTISED` / `INFERRED`.
- **Viewing form & validation:** Resting form fields are `OBSERVED` in `18_16p0s.jpg` and `19_17p5s.jpg`. Form validation is `ADVERTISED`; exact error states/copy are `UNKNOWN`.

## 11. Responsive Behavior

### Brandmotion Store Page (Exact Measured via CDP)
| Viewport | `innerWidth` | `scrollWidth` | Overflow X | Header Height | H1 Size | Rendered Video Size | Screenshot |
|---|---|---|---|---|---|---|---|
| Desktop `1440×900` | 1440px | 1425px | `false` | 64px | `60px` | `934×583` | `evidence/TERRACE/store-desktop-1440x900.jpg` |
| Laptop `1024×768` | 1024px | 1009px | `false` | 64px | `60px` | `797×497` | `evidence/TERRACE/store-laptop-1024x768.jpg` |
| Tablet `768×1024` | 768px | 753px | `false` | 64px | `60px` | `705×440` | `evidence/TERRACE/store-tablet-768x1024.jpg` |
| Mobile `390×844` | 390px | 390px | `false` | 64px | `36px` | `357×222` | `evidence/TERRACE/store-mobile-390x844.jpg` |

### TERRACE Template Responsive Behavior
- **Template mobile/tablet (`390px`, `768px`, `1024px`):** `UNKNOWN` — do **not** infer template mobile behavior from the Brandmotion store-page captures above; the public preview video renders `1152×720` desktop only.

## 12. Loading Behavior
- **Observed in `01_0p0s.jpg`:** Immediate full-bleed hero paint with Dusk Dial and Search Bar ready above the fold; no blocking preloader.

## 13. Complete Motion Inventory

### Motion 1 — Dusk Dial Live CSS Filter Re-Grading
```text
Animation name: Dusk Dial Time-of-Day Re-Grading
Reference: TERRACE — Modern Villa Real Estate
Element: Full-bleed hero villa photo + warm window-glow overlay + sky/star layer + Dusk Dial slider
Trigger: Pointer drag / input change on Dusk Dial slider (15:00 to 23:00)
Initial state: 19:20 GOLDEN HOUR — warm amber sunset sky, illuminated interior windows (01_0p0s.jpg)
Intermediate states: Continuous interpolation across afternoon (15:00), golden hour (19:20), dusk (20:30), blue night (23:00)
Final state: Deep blue night sky with stars while interior villa windows remain warmly lit (documented on store page)
Duration: Immediate 1:1 pointer-scrubbed (0ms lag on drag; approximate)
Easing: Linear mapping to slider value
Transform: None on base photo; sun position translates along arc (documented)
Opacity: Star layer & warm window-light mask opacity interpolate with hour value
Clip-path / Mask: None
Scroll behavior: Not scroll-linked; direct user-controlled slider
Direction: Horizontal slider → atmospheric lighting state
Layering: Base photo (z-0) < CSS filter / twilight tint (z-10) < Window glow mask (z-20) < UI/Dial (z-30)
Responsive behavior: Unknown on mobile
Reduced-motion alternative: Discrete time-of-day preset buttons without continuous glow animation
Browser evidence: evidence/TERRACE/frames/01_0p0s.jpg, 05_3p0s.jpg + store "Under the hood"
Implementation notes: Drive CSS custom properties (--dusk-progress) from <input type="range"> to update filter: brightness() saturate() hue-rotate() and overlay opacities cleanly on GPU
Confidence: Medium-High (dial UI & golden-hour state directly observed; full scrub range confirmed by store metadata)
```

### Motion 2 — Transparent-to-White Sticky Header & Counter Reveal
```text
Animation name: Sticky Header Surface Swap + KPI Counter Reveal
Reference: TERRACE — Modern Villa Real Estate
Element: Global <header> + Section 01 stat numerals (1,280 / 140+ / 52 days)
Trigger: Scroll past hero viewport into Section 01
Initial state: Transparent white-text header over hero photo (01_0p0s.jpg); KPI counters start at low/zero state
Intermediate states: At 5.0s (07_5p0s.jpg), header is crisp solid white with dark ink and hairline border; KPI numerals are mid-reveal/animating in
Final state: Full solid white sticky header persists through all lower sections
Duration: ~200–250ms header swap; ~600–900ms counter ramp (approximate)
Easing: ease-out (approximate)
Transform: Subtle translateY on reveal
Opacity: 0 → 1 on section numerals
Clip-path / Mask: None
Scroll behavior: Threshold-triggered once (counters) / reversible threshold (header)
Direction: Vertical
Layering: Sticky top z-50
Responsive behavior: Unknown on mobile
Reduced-motion alternative: Render final KPI numbers immediately; instant header color swap
Browser evidence: evidence/TERRACE/frames/01_0p0s.jpg, 07_5p0s.jpg, 10_8p0s.jpg
Implementation notes: IntersectionObserver once for editorial reveals; avoid hiding critical numbers at opacity 0 if JS fails
Confidence: High
```

### Motion 3 — Live SVG Donut Chart & Slider Recalculation
```text
Animation name: Interactive Mortgage Slider & SVG Donut Update
Reference: TERRACE — Modern Villa Real Estate
Element: 4 range inputs + 2-segment SVG <circle> donut chart + tabular monthly estimate
Trigger: Input event on Property Price / Deposit / Term / Rate sliders
Initial state: €3,200,000 price, 30% deposit → €11,700/mo on €2,240,000 loan (13_11p0s.jpg)
Intermediate states: Donut stroke-dasharray / stroke-dashoffset smoothly adjusts ratio between principal (white) and interest (coral-rose) as sliders move
Final state: Settled monthly figure & proportional donut ring
Duration: ~180–250ms CSS transition on stroke-dashoffset (approximate)
Easing: cubic-bezier(0.22, 1, 0.36, 1) (approximate)
Transform: None (SVG stroke-dashoffset)
Opacity: 1
Clip-path / Mask: None
Scroll behavior: Not scroll-linked; direct user interaction
Direction: Radial arc sweep
Layering: Single dark card surface
Responsive behavior: Stack sliders above donut card on mobile (recommended adaptation)
Reduced-motion alternative: Instant stroke-dashoffset update (transition-duration: 0ms)
Browser evidence: evidence/TERRACE/frames/13_11p0s.jpg
Implementation notes: Use pure SVG <circle> with stroke-dasharray = circumference and tabular-nums on the currency readout; zero charting library needed
Confidence: High
```

## 14. Timestamped Video Frame Analysis (`terrace-realty.mp4`, 1152×720, 18.5s)

| Timestamp | Frame | Visual State | Subject Movement | Camera / Composition | Transition |
|---|---|---|---|---|---|
| `0.0s` | `evidence/TERRACE/frames/01_0p0s.jpg` | Full-bleed dusk villa hero + `Find the terrace you'll grow old on.` + Dusk Dial (`19:20`) + bottom white search bar | Resting state | Full-bleed architecture, anchored bottom utility bar | Loop start |
| `3.0s` | `evidence/TERRACE/frames/05_3p0s.jpg` | Hero held with Dusk Dial & search bar | Subtle atmospheric hold | Full-bleed hero | Hold |
| `5.0s` | `evidence/TERRACE/frames/07_5p0s.jpg` | Solid white sticky header + `01 — SINCE 2009` editorial statement + 3-col KPI counters | Vertical scroll; KPIs animating | Asymmetric 30/70 editorial layout | Hero → Manifesto |
| `8.0s` | `evidence/TERRACE/frames/10_8p0s.jpg` | `02 — FEATURED HOMES` 3-col property cards (`Jardim Leste`, `Casa Lume`, `Villa Nísos`) + `03 — OUR APPROACH` | Vertical scroll | 3-up card grid with hearts & badges | Manifesto → Listings |
| `11.0s` | `evidence/TERRACE/frames/13_11p0s.jpg` | Dark rounded `04 — MORTGAGE CALCULATOR` with coral sliders + SVG donut (`€11,700`) | Vertical scroll | 50/50 sliders-to-donut split inside dark island | Light → Dark island |
| `14.0s` | `evidence/TERRACE/frames/16_14p0s.jpg` | `People who live there.` + 4-col regional agent cards with gradient monograms & language chips | Vertical scroll | 4-up light card grid | Dark island → Agents |
| `16.0s` | `evidence/TERRACE/frames/18_16p0s.jpg` | Centered serif pull-quote testimonial + top of `07 — PRIVATE VIEWING` | Vertical scroll | Centered editorial quote into dark banner | Agents → Quote |
| `17.5s` | `evidence/TERRACE/frames/19_17p5s.jpg` | `See it at the right hour.` + floating white viewing form + 4-col light footer | End of walkthrough | Split photo/form banner into alabaster footer | Page conclusion |

*(Additional captured frames stored in `evidence/TERRACE/frames/`: `02_0p5s.jpg`–`04_2p0s.jpg`, `06_4p0s.jpg`, `08_6p0s.jpg`, `09_7p0s.jpg`, `11_9p0s.jpg`, `12_10p0s.jpg`, `14_12p0s.jpg`, `15_13p0s.jpg`, `17_15p0s.jpg`.)*

## 15. Screenshots and Evidence Paths
- **Responsive store views:** `evidence/TERRACE/store-{desktop-1440x900,laptop-1024x768,tablet-768x1024,mobile-390x844}.jpg`
- **Timestamped video keyframes (19 frames):** `evidence/TERRACE/frames/01_0p0s.jpg` through `19_17p5s.jpg`.

## 16. Implementation Patterns (for Study in Italy React/TanStack Stack)
- **Hero Search Bar:** Directly informs Study in Italy's Homepage & `/universities` discovery flow — a clean white pill bar anchored at the base of the hero (`Region / City` | `Degree Level` | `Tuition / DSU` | terracotta `Search universities`).
- **Property Card Pattern → University Card:** Terrace's 3-column card anatomy (4:3 campus photo, single status pill top-left, circular bookmark button top-right, title + right-aligned key figure, location subtitle, 3-item hairline specs row) maps 1:1 to `UniversityPhotoCard` + `BookmarkButton`.
- **Mortgage Calculator → Cost Calculator (`/cost-calculator`):** Replace static tables/inputs with Terrace's clean range sliders + zero-dependency SVG donut chart breaking down **Rent / Food / Transport / Tuition** with live EUR monthly total in `tabular-nums` (rendered in Study in Italy's daylight palette, not necessarily dark charcoal, or as a warm-sand/white split with clear disclaimer).
- **Regional Agent Cards → Admissions Advisors / Regional DSU Guides:** Clean 4-up cards with language badges and direct inquiry links.

## 17. Accessibility Observations
- High daylight contrast across alabaster sections and dark calculator island.
- Ensure `<input type="range">` sliders carry explicit `aria-label`, `aria-valuetext` (e.g., `"€3,200,000"`), and keyboard step increments.
- Ensure the white-text-over-photo hero uses a subtle bottom gradient scrim so headlines remain ≥4.5:1 regardless of Dusk Dial brightness.

## 18. Unknowns and Limitations
- Exact CSS filter values for the 15:00–23:00 Dusk Dial, live favourite counter persistence, live form validation copy, and mobile responsive breakpoints of the template itself are **Unknown** (paid source gated).

## 19. Confidence Rating
- **Store page telemetry & video metadata:** **High (Exact measured).**
- **Template layout, search bar, cards, mortgage sliders/donut, viewing form, footer:** **High (Directly observed across 19 keyframes + official metadata).**
- **Exact Dusk Dial CSS filter math & live mobile layout:** **Low / Unknown (Gated).**
