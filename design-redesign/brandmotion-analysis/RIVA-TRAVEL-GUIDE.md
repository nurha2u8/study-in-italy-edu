# RIVA — Slow-Travel Town Guide (Forensic Analysis)

## 1. Source URL
- **Brandmotion Store Page:** `https://brandmotion.dev/store/riva-travel-guide`
- **Public Preview Video Media:** `https://media.brandmotion.dev/previews/riva-travel-guide.mp4?v=34p2c`
- **Preview Poster:** `https://media.brandmotion.dev/previews/riva-travel-guide-card.webp?v=844`
- **Live Ungated HTML Demo:** None published (single-file HTML/CSS/JS source is behind paid checkout at $14.99; not purchased or bypassed).

## 2. Date Inspected
- **2026-12-12** (UTC `2026-12-12T19:09Z` / local `2026-12-13 01:09 +06:00`)

## 3. Browser and Viewport Information
- **Tooling:** REA MCP (`list_browser_targets`, `inspect_web_page`, `capture_web_screenshot`, `capture_browser_scenario`) + Headless Chrome `159.0.8154.6` via CDP 1.3.
- **Store Viewports Inspected (Exact measured):** `1440×900` (desktop), `1024×768` (laptop), `768×1024` (tablet), `390×844` (mobile).
- **Preview Video Resolution (Exact measured):** `1152×720` (`16:10` desktop aspect ratio), `18.5s` duration, `autoplay: true`, `loop: true`, `muted: true`, `controls: false`, `playsInline: true`.

## 4. Overall Visual Identity
RIVA is a **daylight-first Mediterranean editorial travel guide** built around warm limestone cream (`~#FFFDF5`), deep river-slate/teal dark bands (`~#082528` / `#0A2B2F`), bright Adriatic turquoise (`~#12999E`) for structural accents and water cues, and warm terracotta (`~#D95D29`) for primary CTAs and price badges. It alternates generous warm-cream editorial chapters with deep-teal contrast bands (Eat & Stay, Footer) and uses a single sunlit river-town photograph re-cropped across hero, cards, and booking banner.

## 5. Full Page Section Inventory (Observed from 18.5s Walkthrough)

| # | Section | Purpose | Surface / Background | Key Layout & Elements | Observed Frames |
|---|---|---|---|---|---|
| 0 | **Header / Navigation** | Global nav & primary CTA | Transparent cream at `y=0`; morphs into floating frosted-white pill (`border-radius: 999px`) with soft drop shadow on scroll | Left: arch-over-waves emblem + serif `Riva`; Center: `Itinerary`, `Map`, `Eat & stay`, `When to go`; Right: terracotta pill `Plan a stay` | `01_0p0s.jpg`, `05_3p0s.jpg`, `07_5p0s.jpg` |
| 1 | **Hero — Giant Letter Cutout Reveal** | Editorial masthead + scroll-scrubbed entry into the town | Warm cream sheet (`~#FFFDF5`) masking a full-bleed bridge/river photograph | Top monospace metadata strip (`VOL. 03 A SLOW-TRAVEL GUIDE` · `VELA RIVA · 43.34° N · 17.81° E` · `EST. ON THE RIVER SINCE 1566`); centered giant serif `RIVA` SVG cutout showing bridge through letters; bottom-left 3-line editorial deck; bottom-right 3 pill tags (`The Old Arch`, `Tower Quarter`, `River Swims`). Scrolling zooms through the stem of the `I` into full-bleed photo | `01_0p0s.jpg` – `07_5p0s.jpg` |
| 2 | **01 — Editorial Manifesto & Stat Strip** | Establish local voice + town facts | Warm cream (`~#FFFDF5`) | 2-column split: left high-contrast serif headline with inline teal (`eleven bridges`) and terracotta (`slowly.`) accent words; right compact intro paragraph. Below a hairline horizontal rule: 4-column stat strip with vertical hairline dividers (`11`, `1566`, `19°C`, `42km`) | `10_8p0s.jpg` |
| 3 | **02 — Three-Day Itinerary** | Scroll-linked day-by-day schedule | White / warm cream split | Left sticky dark-teal summary card (`The river`, `WALK 6 km`, `BUDGET €70`, `SWIMS 1`); right vertical timeline with continuous warm-ochre rule, turquoise circular nodes, monospace timestamps (`19:45`), serif stop titles (`Watch the divers`), descriptions, and category/duration pills (`EVENING`, `45 MIN`) | `10_8p0s.jpg`, `13_11p0s.jpg` |
| 4 | **03 — Illustrated Town Map** | Interactive spatial orientation | Warm cream (`~#FFFDF5`) | Section eyebrow `03 ILLUSTRATED MAP` + serif `The town on one page.` (`one page.` in teal). 2-column split: left rounded SVG illustrated map (turquoise river, terracotta rooftops, contour lines, 8 numbered pins) with dark floating tooltip (`02 · VIEWPOINT / Torre Salina`); right synchronized 8-item numbered place list with active row tint and right-aligned teal category tags (`LANDMARK`, `VIEWPOINT`, `MARKET`, `SWIM`, `BAKERY`, `HIKE`, `EAT`, `STAY`) | `13_11p0s.jpg`, `14_12p0s.jpg` |
| 5 | **04 — Eat & Stay Cards** | Curated dining & lodging directory | Deep dark teal (`~#072023`) | Serif headline `Tables and rooms we love.` (`rooms` in bright teal) + right segmented pill toggle (`Where to eat` active white pill / `Where to stay` dark pill). 3-column card grid (`Osteria Ponte`, `Forno Bianchi`, `Terrazza Salina`) with rounded photo crops (all CSS-cropped from the single hero photo), top-left category pill, top-right terracotta price circle (`€`, `€€`, `€€€`), bottom star rating and hours | `16_14p0s.jpg`, `17_15p0s.jpg` |
| 6 | **05 — 12-Month Weather Strip** | Seasonal trip-planning data | Warm cream (`~#FFFDF5`) | Eyebrow `05 WHEN TO GO` + serif `Pick your season.` (`season.` in teal). 2-column split: left white summary card (`MONTH AT A GLANCE`, `October`, `GOOD` pill, 4-column tabular metrics `21° DAY`, `10° NIGHT`, `14° RIVER`, `9 RAIN DAYS`); right 12-month vertical bar chart (`10°`–`33°`) with teal/terracotta bars, active month white column highlight, and green optimal-season dots | `17_15p0s.jpg` |
| 7 | **06 — Booking Banner & Form** | Stay inquiry CTA | Rounded full-bleed river photo container on warm cream | Left editorial pitch over darkened river photo; right floating cream/white form card with full-width terracotta pill submit (`Check availability →`) and reassurance note (`Free cancellation up to 7 days before arrival.`) | `19_17p5s.jpg` |
| 8 | **Footer** | Newsletter + site links + oversized wordmark | Deep teal (`~#08434A`) | 4-column grid: brand mark + newsletter email input with inline terracotta `Subscribe` pill; `GUIDE`, `PRACTICAL`, `RIVA` link columns; cropped oversized low-contrast teal `Vela Riva` display wordmark anchoring the bottom edge | `19_17p5s.jpg` |

## 6. Typography Specification

### Store Page (Exact Measured via CDP)
- **Display H1:** `"Bricolage Grotesque"`, `60px` desktop (`36px` mobile), weight `700`, line-height `60px`, color `rgb(245, 245, 244)`.
- **Body:** `"Open Sans"`, `16px`, weight `400`, line-height `24px`.

### RIVA Template (Observed from 1152×720 Keyframes — Approximate Visual Estimates)
- **Display / Headings:** High-contrast editorial serif (Playfair Display / Fraunces / DM Serif class — exact font family **Unknown** due to paywall; store notes "Google Fonts with system fallbacks").
  - Hero cutout `RIVA`: ~260–320px equivalent display wordmark.
  - Section H2 (`The town on one page.`, `Pick your season.`): ~48–56px desktop, tight tracking, bold/semibold contrast with inline color accent on 1–2 key words.
  - Card H3 (`Osteria Ponte`, `Watch the divers`): ~20–24px serif.
- **Body & Controls:** Clean humanist/geometric sans-serif (~14–16px, line-height ~1.5–1.6).
- **Editorial Metadata & Coordinates:** Uppercase monospace (`VOL. 03`, `43.34° N · 17.81° E`, `19:45`, `03 ILLUSTRATED MAP`), ~11–12px with wide letter-spacing (~0.10–0.14em).
- **Numeric Treatment:** Large serif display numerals for KPIs (`11`, `1566`, `19°C`, `42km`, `21°`) and tabular monospace for times/coordinates.

## 7. Color Specification (Approximate Visual Estimates from Keyframes)

| Role | Approximate Hex | Observed Usage |
|---|---|---|
| Primary Daylight Canvas | `~#FFFDF5` | Hero cutout sheet, manifesto, map, weather strip |
| Elevated Card Surface | `~#FFFFFF` | Floating scrolled nav pill, weather summary card, booking card |
| Dark Editorial Band | `~#072023` | Eat & Stay section, sticky itinerary day card, map tooltip |
| Footer Deep Teal | `~#08434A` | Footer background |
| Primary Ink | `~#121A1B` | Headings, serif KPIs, active pin |
| Secondary / Muted Ink | `~#5A6364` | Body paragraphs, subtitles, metadata |
| Brand Accent 1 (Terracotta) | `~#D95D29` | Primary CTA pills (`Plan a stay`, `Check availability`, `Subscribe`), price circles, `slowly.` accent |
| Brand Accent 2 (River Teal) | `~#12999E` | Inline headline accents, river vector, timeline dots, category labels, peak-season weather bars |
| Pin / Alert Coral | `~#E13F58` | Numbered map pins (1–8) |
| Hairline Dividers | `~rgba(18, 26, 27, 0.10)` | Stat-strip vertical rules, place-list row borders |

## 8. Layout and Spacing (Approximate Visual Estimates)
- **Container width:** ~1160–1240px centered within the 1152px preview frame (padded ~40–48px horizontally).
- **Rhythm:** Alternates full-bleed visual moments (Hero full-bleed photo, Dark Eat & Stay band, Dark Footer) with airy warm-cream 2-column editorial sections.
- **Floating Nav Inset:** Transitions from full-width flat header at `y=0` to a centered floating pill (~90% width, `top: 12px`, `border-radius: 999px`) during scroll.
- **Section Pacing:** Generous top padding above numbered section eyebrows (`02 ITINERARY`, `03 ILLUSTRATED MAP`, `05 WHEN TO GO`).

## 9. Component Inventory
1. **Morphing Floating Pill Navbar** (transparent at top → frosted white pill with shadow on scroll).
2. **SVG-Mask Giant Letter Hero** (`RIVA` cutout over full-bleed photo).
3. **4-Column Editorial Stat Strip** (hairline vertical rules, serif numerals + unit suffix).
4. **Sticky Day Summary Card + Vertical Timeline** (dark card paired with light timeline).
5. **Interactive SVG Illustrated Map + Synchronized Place List** (8 pins, dark tooltip, active row highlight).
6. **Segmented Toggle + 3-Column Photo Directory Cards** (`Where to eat` / `Where to stay`, CSS-cropped single hero photo).
7. **Interactive 12-Month Weather Bar Strip + Month-at-a-Glance Card**.
8. **Split Photo + Floating Form Card** (`Check availability →`).
9. **Deep-Teal Footer with Inline Newsletter Input + Cropped Oversized Wordmark**.

## 10. Interaction Behavior
> **Evidence boundary:** Live pointer/keyboard interaction inside the RIVA template HTML was **not** executed (source is gated behind paid checkout). Every behavior below is explicitly classified:
- **Giant-letter scroll reveal:** `OBSERVED` in video keyframes `01_0p0s.jpg` → `06_4p0s.jpg` → `07_5p0s.jpg` (forward scroll zooms through the stem of the `I` into the full-bleed bridge photo). Reversibility on upward scroll is `INFERRED`.
- **Itinerary day switching:** `ADVERTISED` on store page ("switch between three itinerary days"); Day 1 (`The river`) sticky card + timeline is `OBSERVED` in `13_11p0s.jpg`, while live tab switching is `UNKNOWN` (not shown in video).
- **Map pins, tooltips & list sync:** `OBSERVED` in `14_12p0s.jpg` (Pin `#2` highlighted in dark ink, dark tooltip `02 · VIEWPOINT / Torre Salina` open, list row `#2` highlighted). Hover/tap responsiveness across all 8 pins is `ADVERTISED`.
- **Eat/Stay toggle:** `OBSERVED` rendered control in `16_14p0s.jpg` (`Where to eat` active white pill vs `Where to stay` inactive dark pill); live card swap is `ADVERTISED`.
- **Weather strip:** `OBSERVED` in `17_15p0s.jpg` (`October` / `21°` column highlighted white, paired with `MONTH AT A GLANCE` card); clicking other months is `ADVERTISED`.
- **Booking form & validation:** Resting form UI `OBSERVED` in `19_17p5s.jpg`; live submission and validation error states are `UNKNOWN`.

## 11. Responsive Behavior

### Brandmotion Store Page (Exact Measured via CDP)
| Viewport | `innerWidth` | `scrollWidth` | Overflow X | Header Height | H1 Size | Rendered Video Size | Screenshot |
|---|---|---|---|---|---|---|---|
| Desktop `1440×900` | 1440px | 1425px | `false` | 64px | `60px` | `934×583` | `evidence/RIVA/store-desktop-1440x900.jpg` |
| Laptop `1024×768` | 1024px | 1009px | `false` | 64px | `60px` | `797×497` | `evidence/RIVA/store-laptop-1024x768.jpg` |
| Tablet `768×1024` | 768px | 753px | `false` | 64px | `60px` | `705×440` | `evidence/RIVA/store-tablet-768x1024.jpg` |
| Mobile `390×844` | 390px | 390px | `false` | 64px | `36px` | `357×222` | `evidence/RIVA/store-mobile-390x844.jpg` |

### RIVA Template Responsive Behavior
- **Template mobile/tablet (`390px`, `768px`, `1024px`):** `UNKNOWN` — do **not** infer template responsive behavior from the Brandmotion store-page screenshots above; the public walkthrough video only renders `1152×720` desktop.

## 12. Loading Behavior
- **Observed in `01_0p0s.jpg`:** No full-screen blocking preloader or splash spinner appears in the preview; the cream cutout hero renders immediately with the photograph already visible through the `RIVA` letters and the top navigation already present.
- **Store page video load:** Uses `<video autoplay loop muted playsinline poster="...riva-travel-guide-card.webp?v=844">` so the poster image paints immediately before MP4 frames stream.

## 13. Complete Motion Inventory

### Motion 1 — Giant `RIVA` SVG-Mask Scroll Zoom
```text
Animation name: Giant Letter Cutout Portal Reveal
Reference: RIVA — Slow-Travel Town Guide
Element: Cream SVG-masked overlay containing giant "RIVA" text over hero photograph
Trigger: Vertical page scroll within pinned hero container
Initial state: Cream sheet covers viewport; photo visible only through R-I-V-A letterforms; metadata strip & caption visible (0.0s–3.0s)
Intermediate states: At 4.0s (06_4p0s.jpg), mask scales aggressively around the stem of the "I", forming a tall vertical photo portal flanked by cream panels
Final state: At 5.0s (07_5p0s.jpg), cream mask completely clears viewport; stone bridge photo is 100% full-bleed
Duration: Scroll-driven (~2.0s traversal in walkthrough video, 3.0s–5.0s; approximate)
Easing: Scroll-scrubbed (likely ease-in power curve on scale so zoom accelerates smoothly through the letter stem; approximate)
Transform: scale(1) → scale(18–25) centered on "I" stem (approximate)
Opacity: Masthead metadata and bottom caption fade out as zoom begins (opacity 1 → 0)
Clip-path / Mask: SVG <mask> / inverted letter cutout (ADVERTISED in store "Under the hood"; visual cutout OBSERVED)
Scroll behavior: Forward scroll zoom OBSERVED; pinned/sticky & backward reversibility INFERRED
Direction: Z-axis zoom into center-left ("I") (OBSERVED)
Layering: Background photo (z-0) < SVG cream mask (z-10) < Hero text/pills (z-20) < Floating Nav (z-50) (INFERRED)
Responsive behavior: UNKNOWN (desktop 1152×720 only observed)
Reduced-motion alternative: Skip zoom pin; render full-bleed photo with crisp serif title immediately
Browser evidence: evidence/RIVA/frames/01_0p0s.jpg, 05_3p0s.jpg, 06_4p0s.jpg, 07_5p0s.jpg
Implementation notes: Use a sticky 100svh viewport inside a ~220–260vh scroll wrapper; drive SVG transform/scale from normalized scroll progress [0..1] via requestAnimationFrame or Motion useScroll/useTransform
Confidence: High (visual keyframes + official "Under the hood" confirmation)
```

### Motion 2 — Morphing Floating Pill Navigation
```text
Animation name: Header-to-Floating-Pill Transition
Reference: RIVA — Slow-Travel Town Guide
Element: Global <header> / <nav>
Trigger: Scroll past top threshold (y > ~24px)
Initial state: Full-width transparent bar flush with cream canvas (01_0p0s.jpg)
Intermediate states: Inset horizontal margins appear; translucent white pill background and subtle shadow fade in (05_3p0s.jpg)
Final state: Centered floating pill (border-radius: 999px) with frosted light surface staying legible over both full-bleed photography and dark-teal sections (07_5p0s.jpg, 16_14p0s.jpg)
Duration: ~220–300ms (approximate)
Easing: ease-out / cubic-bezier(0.22, 1, 0.36, 1) (approximate)
Transform: Subtle vertical inset / width contraction
Opacity: Background alpha 0 → ~0.92 + backdrop-filter blur
Clip-path / Mask: border-radius 0 → 999px
Scroll behavior: Threshold-triggered state toggle (sticky/fixed)
Direction: Inward contraction
Layering: Fixed top z-50 above all page sections
Responsive behavior: Unknown on mobile
Reduced-motion alternative: Instant background/border swap without width transition
Browser evidence: evidence/RIVA/frames/01_0p0s.jpg, 05_3p0s.jpg, 07_5p0s.jpg, 16_14p0s.jpg
Implementation notes: Toggle a data-scrolled attribute on scroll > 24px; transition background-color, box-shadow, and backdrop-filter only
Confidence: High (directly observed across frames)
```

### Motion 3 — Sticky Itinerary Summary + Timeline Scroll
```text
Animation name: Sticky Day Card with Scroll-Linked Timeline
Reference: RIVA — Slow-Travel Town Guide
Element: Left dark-teal day summary card + right vertical timeline stops
Trigger: Vertical scroll through Section 02 (Itinerary)
Initial state: Section header + Day 1 summary card aligned with first stop
Intermediate states: Left dark summary card stays sticky while right-hand timeline stops (08:30 → 19:45) scroll past along the vertical ochre rule (13_11p0s.jpg)
Final state: Unpins at bottom of itinerary section before Section 03 (Map)
Duration: Scroll-driven
Easing: Native sticky scroll
Transform: position: sticky; top: 96px (approximate)
Opacity: 1
Clip-path / Mask: None
Scroll behavior: Sticky left rail, scrolling right content
Direction: Vertical
Layering: Below floating pill navbar
Responsive behavior: Stack single-column on mobile (recommended adaptation; template mobile unknown)
Reduced-motion alternative: Identical sticky behavior (safe under reduced motion)
Browser evidence: evidence/RIVA/frames/10_8p0s.jpg, 13_11p0s.jpg
Implementation notes: Pure CSS position: sticky inside a 2-column CSS grid (align-items: start)
Confidence: High
```

## 14. Timestamped Video Frame Analysis (`riva-travel-guide.mp4`, 1152×720, 18.5s)

| Timestamp | Frame | Visual State | Subject Movement | Camera / Composition | Transition |
|---|---|---|---|---|---|
| `0.0s` | `evidence/RIVA/frames/01_0p0s.jpg` | Cream hero with giant `RIVA` cutout over stone bridge; flat transparent header | Static hero resting state | Centered typographic cutout, 3 metadata labels top, 3 pills bottom-right | Loop start |
| `1.0s` | `evidence/RIVA/frames/03_1p0s.jpg` | Same hero resting state | Minimal/none | Static | Hold |
| `3.0s` | `evidence/RIVA/frames/05_3p0s.jpg` | Scroll begins; header morphs into floating white pill | Slight downward scroll | Header contracts into rounded pill with shadow | Header morph |
| `4.0s` | `evidence/RIVA/frames/06_4p0s.jpg` | Mid-zoom through the stem of the letter `I` | Rapid mask expansion | Tall vertical slice of bridge framed by cream sides | Portal zoom |
| `5.0s` | `evidence/RIVA/frames/07_5p0s.jpg` | Full-bleed photograph of river town & stone arch bridge | Mask fully cleared | Edge-to-edge daylight photography under floating nav | Zoom complete |
| `8.0s` | `evidence/RIVA/frames/10_8p0s.jpg` | Editorial manifesto + 4-column KPI strip (`11`, `1566`, `19°C`, `42km`) + `02 ITINERARY` | Vertical scroll | Warm cream 2-col editorial + 4-col hairline stat row | Photo → Editorial |
| `11.0s` | `evidence/RIVA/frames/13_11p0s.jpg` | Sticky dark-teal `The river` card + `19:45 Watch the divers` timeline + `03 ILLUSTRATED MAP` | Vertical scroll | 2-column asymmetric split transitioning to Map header | Itinerary → Map |
| `12.0s` | `evidence/RIVA/frames/14_12p0s.jpg` | Illustrated SVG map with active Pin #2 (`Torre Salina`) tooltip + 8-item list | Tooltip open & row #2 highlighted | 60/40 map-to-list split | Interactive map focus |
| `14.0s` | `evidence/RIVA/frames/16_14p0s.jpg` | Dark teal `Tables and rooms we love.` + `Where to eat / Where to stay` + 3 cards | Vertical scroll into dark band | 3-column dark photo directory cards | Cream → Dark teal |
| `15.0s` | `evidence/RIVA/frames/17_15p0s.jpg` | `05 WHEN TO GO — Pick your season.` + October card + 12-month bar chart | Vertical scroll out of dark band | 35/65 summary card + vertical bar strip | Dark teal → Cream |
| `17.5s` | `evidence/RIVA/frames/19_17p5s.jpg` | Booking card (`Check availability →`) over river photo + deep-teal footer + `Vela Riva` wordmark | End of walkthrough scroll | Rounded photo CTA banner into 4-col dark footer | Page conclusion |

*(Additional captured intermediate frames stored in `evidence/RIVA/frames/`: `02_0p5s.jpg`, `04_2p0s.jpg`, `08_6p0s.jpg`, `09_7p0s.jpg`, `11_9p0s.jpg`, `12_10p0s.jpg`, `15_13p0s.jpg`, `18_16p0s.jpg`.)*

## 15. Screenshots and Evidence Paths
- **Responsive store views:**
  - `design-redesign/brandmotion-analysis/evidence/RIVA/store-desktop-1440x900.jpg`
  - `design-redesign/brandmotion-analysis/evidence/RIVA/store-laptop-1024x768.jpg`
  - `design-redesign/brandmotion-analysis/evidence/RIVA/store-tablet-768x1024.jpg`
  - `design-redesign/brandmotion-analysis/evidence/RIVA/store-mobile-390x844.jpg`
- **Timestamped video keyframes (19 frames):** `design-redesign/brandmotion-analysis/evidence/RIVA/frames/01_0p0s.jpg` through `19_17p5s.jpg`.

## 16. Implementation Patterns (for Study in Italy React/TanStack Stack)
- **Single-image CSS crop reuse:** RIVA proves one high-resolution editorial photograph can supply hero, directory cards, and CTA banner via `object-position` / `background-position` crops without loading 15 heavy assets.
- **Editorial stat strip:** A 4-column hairline-divided stat row (`border-t`, vertical `divide-x`) communicates key verified facts cleanly without wrapping every metric in a heavy card box.
- **Sticky summary + timeline:** Directly adaptable to Study in Italy's admissions steps, visa checklists, and university application phases using pure CSS `sticky` on desktop.
- **Synchronized map + list:** Directly informs `/map` and `/cities` (`ItalyMap.tsx`) — hovering or tapping either the SVG region/city pin or the adjacent list row highlights both and reveals a compact dark-ink popover.
- **12-month seasonal bar strip:** Directly adaptable to Study in Italy's `/deadlines` annual intake calendar (Jan–Dec call volume bars synced with a "Month at a Glance" summary card).

## 17. Accessibility Observations
- **Strong daylight contrast:** Dark ink on warm cream (`~#FFFDF5`) and white text on deep teal (`~#072023` / `#08434A`) maintain clear readability.
- **Potential caution:** Small uppercase monospace labels (`VOL. 03`, `43.34° N`) and pale-gray subtitles on cream should be kept ≥12px and ≥4.5:1 contrast in production.
- **Motion safety:** A full-viewport SVG letter-zoom pin MUST be bypassed under `@media (prefers-reduced-motion: reduce)` so users are not trapped in a scroll-jacked zoom.

## 18. Unknowns and Limitations
- Exact Google Font family names, exact CSS pixel/rem values, exact easing curves, mobile responsive breakpoints of the RIVA template itself, keyboard focus styles, and booking form validation messages are **Unknown** because the HTML/CSS/JS source is gated behind paid checkout.
- Video framerate (`fps`) was not exposed via standard HTMLVideoElement properties (**Unknown**).

## 19. Confidence Rating
- **Store page DOM, video metadata, responsive stats:** **High (Exact measured via REA + CDP).**
- **Template layout, visual palette, section order, and scroll/map/weather structure:** **High (Directly observed across 19 timestamped 1152×720 keyframes + official store metadata).**
- **Template exact CSS measurements, mobile breakpoints, and form validation copy:** **Low / Unknown (Gated behind paid download).**
