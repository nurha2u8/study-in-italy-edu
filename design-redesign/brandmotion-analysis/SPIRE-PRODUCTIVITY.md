# SPIRE — Deep-Work Productivity App (Forensic Analysis)

## 1. Source URL
- **Brandmotion Store Page:** `https://brandmotion.dev/store/spire-productivity`
- **Public Preview Video Media:** `https://media.brandmotion.dev/previews/spire-productivity.mp4?v=1quyi`
- **Preview Poster:** `https://media.brandmotion.dev/previews/spire-productivity-card.webp?v=5ks`
- **Live Ungated HTML Demo:** None published (single-file HTML/CSS/JS source is behind paid checkout at $14.99; not purchased or bypassed).

## 2. Date Inspected
- **2026-12-12** (UTC `2026-12-12T19:10Z` / local `2026-12-13 01:10 +06:00`)

## 3. Browser and Viewport Information
- **Tooling:** REA MCP + Headless Chrome `159.0.8154.6` via CDP 1.3.
- **Store Viewports Inspected (Exact measured):** `1440×900` (desktop), `1024×768` (laptop), `768×1024` (tablet), `390×844` (mobile).
- **Preview Video Resolution (Exact measured):** `1152×720` (`16:10`), `18.5s` duration, `autoplay: true`, `loop: true`, `muted: true`, `controls: false`, `playsInline: true`.

## 4. Overall Visual Identity
SPIRE is a **high-contrast, dark SaaS productivity launch site** built on pure carbon black (`~#050507`), warm ember-to-crimson gradients (`~#FF9A5A → #FF3B5C`), crisp geometric sans-serif display typography, and **CSS-built interactive product workspaces** (a live focus timer, a flickable task stack, and a 5-day deep-work calendar). Rather than relying on static screenshots, SPIRE embeds live interactive micro-widgets directly into the page flow, demonstrating product utility immediately.

## 5. Full Page Section Inventory (Observed from 18.5s Walkthrough)

| # | Section | Purpose | Surface / Background | Key Layout & Elements | Observed Frames |
|---|---|---|---|---|---|
| 0 | **Header / Navigation** | Global nav + top progress bar | Transparent over crimson hero at `y=0`; morphs into a dark frosted floating pill (`border-radius: 999px`) on scroll, paired with a thin crimson top scroll-progress hairline | Left: twin-spire orange-red emblem + bold `Spire`; Center: `Product`, `Method`, `Integrations`, `Pricing`; Right: `Log in` + solid white pill `Start free` | `01_0p0s.jpg`, `07_5p0s.jpg`, `16_14p0s.jpg` |
| 1 | **Hero — 3-Slide Crimson Spires Carousel** | Atmospheric launch hero + live status widget | Full-bleed crimson desert rock spires (1 photo re-cropped & CSS-filter re-graded across 3 slides: `01 / 03 — DUSK`, `02 / 03 — EMBER`, `03 / 03`) | Top-right floating translucent dark widget: live ticking timer (`● IN FOCUS`, `SESSION 3/4`, `37:52` → `37:45`, `Draft the Q3 pricing memo`, 3 teammate dots `3 teammates deep right now`). Bottom-left: 3 glass pills (`● DEEP WORK APP`, `50-MIN BLOCKS`, `MAC · IOS · WEB`), 2-line bold display sans H1 (`Rise above.` white / `Go deep.` amber-crimson gradient; slide 2: `Mute noise.` / `Make work.`), subtitle, white pill `Start a session →` + dark ghost `See the app`. Bottom-right: `01 / 03 — DUSK` + circular `←` / `→` buttons | `01_0p0s.jpg`, `04_2p0s.jpg` |
| 2 | **Logo Marquee Strip** | Social proof | Pure black (`~#050507`) with hairline bottom border | `DEEP WORK AT` label + horizontal scrolling monochrome wordmarks (`Two Rivers`, `Lodestar`, `Northwind Labs`, `Halden`, `Quarry&Co`) | `07_5p0s.jpg` |
| 3 | **— THE APP (Interactive 3-Panel Workspace)** | Live product demonstration | Pure black (`~#050507`) with dark charcoal app window (`~#0D0C10`) | 2-column intro (`One summit at a *time.*` + right explanation). Below: macOS-chrome window (`SPIRE — TUESDAY, ASCENT 14` \| `● QUIET MODE ON`) containing 3 live CSS-built panels: **(1) FOCUS** (`BLOCK 2 OF 3`, circular tick-ring timer `31:24 PAUSED`), **(2) SUMMIT STACK** (`4 LEFT`, stacked task cards `WRITING / Rewrite onboarding email 3 / 25 min / ✓ Done`), **(3) THIS WEEK** (`FOCUS 18H · MEETINGS 6H`, 5-day calendar `MON 12–FRI 16` with bright amber-crimson focus blocks vs muted gray meeting blocks) | `07_5p0s.jpg` |
| 4 | **4-Column KPI Metric Strip** | Quantified outcomes | Pure black (`~#050507`) with vertical hairline dividers | `3.7h`, `−61%`, `12k`, `4.9★` (bold white tabular numerals with crimson unit/symbol suffixes + 2-line caption underneath) | `10_8p0s.jpg` |
| 5 | **— THE METHOD (5-Card Bento Grid)** | Feature breakdown with pointer glow | Pure black (`~#050507`) with dark hairline-bordered cards (`~#0B0A0E`) | Header `Built for the *long climb.*` + right copy. 2-over-3 bento grid: `01 Altitude ledger` (bar chart), `02 Focus blocks`, `03 Summit stack`, `04 Quiet shield`, `05 Calendar guard` (visible radial crimson hover glow on card 05) | `10_8p0s.jpg`, `12_10p0s.jpg` |
| 6 | **— INTEGRATIONS (Orbital Diagram)** | Ecosystem connections | Pure black (`~#050507`) | Left: `Everything orbits the work.`, 2-column hairline-divided list with crimson dots (`Calendars`, `Chat`, `Issues`, `Docs`, `Music`, `Mail`). Right: concentric hairline circles with glowing `Spire` summit mark at center and rotating app-icon nodes (`</> `, mail, calendar, check, music) | `12_10p0s.jpg`, `14_12p0s.jpg` |
| 7 | **Editorial Testimonial** | Customer proof | Pure black (`~#050507`) | Large centered sans-serif quote with dimmed middle sentence for visual emphasis + gradient avatar (`Ines Varga, Design lead, Halden`) | `14_12p0s.jpg` |
| 8 | **— PRICING (Pick Your Altitude)** | Tier comparison | Pure black (`~#050507`) | `Pick your *altitude.*` + right `Monthly \| Yearly -20%` pill toggle. 3-column dark cards: `Basecamp ($0 forever)`, highlighted `Summit ($12/month, MOST CHOSEN crimson pill, crimson top radial glow & CTA)`, `Expedition ($18/seat/month)` | `16_14p0s.jpg` |
| 9 | **Early-Access CTA & Footer** | Email capture + 3-col links | Dark crimson-tinted banner into `#050507` footer | Pill email input (`you@studio.com`) + glowing crimson `Get early access →` button; 4-column footer (`Spire` + `PRODUCT`, `COMPANY`, `SUPPORT`) + oversized low-contrast `Spire` wordmark at bottom | `19_17p5s.jpg` |

## 6. Typography Specification

### Store Page (Exact Measured via CDP)
- **Display H1:** `"Bricolage Grotesque"`, `60px` desktop (`36px` mobile), weight `700`, line-height `60px`.
- **Body:** `"Open Sans"`, `16px`, weight `400`, line-height `24px`.

### SPIRE Template (Observed from 1152×720 Keyframes — Approximate Visual Estimates)
- **Display / Headings:** Tight, bold geometric/grotesque sans-serif (Plus Jakarta Sans / Inter Display / Space Grotesk class — exact family **Unknown** due to paywall). Heavy weight (~700–800), tight negative tracking (`~-0.03em`), 2nd line highlighted with horizontal warm-amber-to-crimson gradient text (`background-clip: text`).
- **Body:** Crisp neutral sans-serif (~14–15px, muted cool-gray `#9CA3AF`).
- **Timers & Labels:** Tabular numerals (`37:52`, `37:45`, `31:24`, `3.7h`, `−61%`, `01 / 03`) and tracked uppercase monospace eyebrows (`— THE APP`, `— THE METHOD`, `FOCUS`, `SUMMIT STACK`, `THIS WEEK`).

## 7. Color Specification (Approximate Visual Estimates from Keyframes)

| Role | Approximate Hex | Observed Usage |
|---|---|---|
| Primary Canvas | `~#050507` | Main dark background & footer |
| Elevated Card / App Shell | `~#0D0C10` | App mockup window, bento cards, pricing cards |
| Primary Text | `~#FFFFFF` | Display headlines, KPIs, active nav/buttons |
| Secondary / Muted Text | `~#9CA3AF` | Body descriptions, inactive tabs, dimmed testimonial line |
| Brand Gradient (Ember → Crimson) | `~#FF9A5A → #FF3B5C` | Accent headline lines, calendar focus blocks, timer ring arc |
| Primary Crimson Accent | `~#FF3B5C` | `Climb with Summit`, `Get early access →`, `MOST CHOSEN`, dots, top scroll bar |
| Hairline Borders | `~rgba(255, 255, 255, 0.09)` | Bento cards, pricing cards, floating nav pill, calendar grid |

## 8. Layout and Spacing (Approximate Visual Estimates)
- **App-First Hierarchy:** Directly beneath the hero + logo strip, the interactive 3-column workspace (`FOCUS | SUMMIT STACK | THIS WEEK`) spans the full container width (~1100px), proving the tool's density and clarity before any feature marketing copy.
- **Bento Grid:** Asymmetric 2-wide top row (`01`, `02`) over 3-equal bottom row (`03`, `04`, `05`) with consistent ~16–20px gutters and ~16px card radii.

## 9. Component Inventory
1. **3-Slide Full-Bleed Hero Carousel** (CSS-filter re-graded crops, live status widget, slide counter, circular prev/next arrows, progress indicator).
2. **Morphing Floating Dark Pill Navbar + Top Scroll Progress Hairline**.
3. **Interactive 3-Panel App Workspace** (circular SVG tick-ring timer, stacked card queue with `✓ Done`, 5-day time-block calendar).
4. **4-Column Tabular KPI Strip** (vertical hairline dividers, colored unit suffixes).
5. **5-Card Pointer-Glow Bento Grid** (numbered `01`–`05`, radial hover spotlight).
6. **Rotating Concentric Integrations Orbit**.
7. **3-Tier Pricing Grid with Monthly/Yearly Switch**.

## 10. Interaction Behavior
> **Evidence boundary:** Live clicking/swiping/keyboard input inside the SPIRE template HTML was **not** executed (source gated behind paid checkout). Every behavior below is explicitly classified:
- **Hero Carousel & Live Timer:** Slide transition `01 / 03 — DUSK` (`01_0p0s.jpg`) → `02 / 03 — EMBER` (`04_2p0s.jpg`) with re-cropped/re-graded background and live hero timer ticking (`37:52` → `37:45`) is `OBSERVED`. Swipe, keyboard navigation, and progress-bar scrubbing are `ADVERTISED` (untested directly).
- **Focus Timer, Task Stack, Calendar:** Rendered 3-panel workspace (`31:24 PAUSED`, `Rewrite onboarding email 3 / ✓ Done`, `MON 12–FRI 16` focus blocks) is `OBSERVED` in `07_5p0s.jpg`. Interactive timer run/pause and flicking tasks off the stack are `ADVERTISED`; calendar click interaction is `UNKNOWN`.
- **Feature Card Pointer Glow:** Crimson radial glow on card `05 Calendar guard` is `OBSERVED` in `12_10p0s.jpg`; pointer-coordinate tracking is `ADVERTISED` / `INFERRED`.
- **Pricing Toggle:** Toggle UI (`Monthly` \| `Yearly -20%`) is `OBSERVED` in `16_14p0s.jpg`; live price swap is `ADVERTISED`.

## 11. Responsive Behavior

### Brandmotion Store Page (Exact Measured via CDP)
| Viewport | `innerWidth` | `scrollWidth` | Overflow X | Header Height | H1 Size | Rendered Video Size | Screenshot |
|---|---|---|---|---|---|---|---|
| Desktop `1440×900` | 1440px | 1425px | `false` | 64px | `60px` | `934×583` | `evidence/SPIRE/store-desktop-1440x900.jpg` |
| Laptop `1024×768` | 1024px | 1009px | `false` | 64px | `60px` | `797×497` | `evidence/SPIRE/store-laptop-1024x768.jpg` |
| Tablet `768×1024` | 768px | 753px | `false` | 64px | `60px` | `705×440` | `evidence/SPIRE/store-tablet-768x1024.jpg` |
| Mobile `390×844` | 390px | 390px | `false` | 64px | `36px` | `357×222` | `evidence/SPIRE/store-mobile-390x844.jpg` |

### SPIRE Template Responsive Behavior
- **Template mobile/tablet (`390px`, `768px`, `1024px`):** `UNKNOWN` — do **not** infer template mobile behavior from the Brandmotion store-page captures above; the public preview video renders `1152×720` desktop only.

## 12. Loading Behavior
- **Observed in `01_0p0s.jpg`:** Immediate render of Slide 01 (`01 / 03 — DUSK`) with the live countdown widget already ticking (`37:52`); no blocking splash loader. A crisp crimson top scroll-progress bar appears at the viewport top during scroll (`07_5p0s.jpg`).

## 13. Complete Motion Inventory

### Motion 1 — 3-Slide CSS-Filter Hero Carousel & Split-Word Reveal
```text
Animation name: Re-Graded Hero Carousel + Split-Word Headline Reveal
Reference: SPIRE — Deep-Work Productivity App
Element: Hero background image layer + H1 headline words + slide index (01 / 03)
Trigger: Autoplay interval, prev/next arrow click, swipe, keyboard ArrowLeft/ArrowRight
Initial state: Slide 01 — DUSK ("Rise above. Go deep."), warm crimson desert crop (01_0p0s.jpg)
Intermediate states: Crossfade + CSS filter shift (hue/contrast/crop) while new headline words reveal upward
Final state: Slide 02 — EMBER ("Mute noise. Make work."), tighter spires crop (04_2p0s.jpg)
Duration: ~500–700ms slide transition; ~2–3s autoplay cadence in preview video (approximate)
Easing: cubic-bezier(0.22, 1, 0.36, 1) (approximate)
Transform: Subtle background scale/pan + translateY(100% → 0%) on masked headline words (documented "split-word headline reveals")
Opacity: 0 → 1 crossfade on slide copy
Clip-path / Mask: overflow: hidden line masks on split-word reveals
Scroll behavior: Independent interactive/autoplay carousel (not scroll-linked)
Direction: Horizontal slide index / vertical word reveal
Layering: Photo (z-0) < Dark bottom scrim (z-10) < Copy + Live timer card + Controls (z-20)
Responsive behavior: Unknown on mobile
Reduced-motion alternative: Pause autoplay; instant crossfade without slide pan or word-clip motion
Browser evidence: evidence/SPIRE/frames/01_0p0s.jpg, 04_2p0s.jpg
Implementation notes: One optimized image asset with CSS object-position + filter per slide avoids downloading 3 hero images; pause autoplay on hover/focus and under prefers-reduced-motion
Confidence: High (observed across Slide 01 → Slide 02 + official metadata)
```

### Motion 2 — Interactive Focus Timer Ring, Task Stack & Calendar
```text
Animation name: Live CSS Workspace Micro-Interactions
Reference: SPIRE — Deep-Work Productivity App
Element: Circular SVG timer progress arc, flickable Summit Stack cards, weekly calendar blocks
Trigger: User click ("Done" / timer play-pause) + 1s interval tick
Initial state: Timer at 31:24 PAUSED with partial crimson arc; 4 cards stacked; 5-day calendar populated (07_5p0s.jpg)
Intermediate states: Arc stroke-dashoffset advances smoothly; completing top card flicks/translates it out and promotes next card upward
Final state: Updated remaining count ("3 LEFT") and elapsed timer
Duration: ~200–300ms card flick; 1000ms timer tick (approximate)
Easing: cubic-bezier(0.23, 1, 0.32, 1) (approximate)
Transform: translateX/translateY + scale(0.96 → 1) on promoted stack card
Opacity: Outgoing card 1 → 0
Clip-path / Mask: None
Scroll behavior: Not scroll-linked; direct user interaction
Direction: Outward swipe/dismiss + upward stack promotion
Layering: Stacked z-index cards inside app shell
Responsive behavior: Stack 3 workspace panels vertically on mobile (recommended adaptation)
Reduced-motion alternative: Instant state swap without flick translation
Browser evidence: evidence/SPIRE/frames/07_5p0s.jpg
Implementation notes: Use tabular-nums on all timer digits so layout never jitters horizontally on tick
Confidence: Medium-High (static rendered workspace + live hero timer tick directly observed; interactive flick documented on store page)
```

### Motion 3 — Rotating Integrations Orbit & Bento Pointer Glow
```text
Animation name: Concentric Orbital Loop + Card Radial Pointer Glow
Reference: SPIRE — Deep-Work Productivity App
Element: Concentric integration icon rings (14_12p0s.jpg) and 5 bento cards (12_10p0s.jpg)
Trigger: Continuous ambient loop (orbit) / pointermove (bento glow)
Initial state: Icons distributed along 2 concentric circles around central Spire mark; dark cards at rest
Intermediate states: Rings rotate slowly (icons counter-rotate to stay upright); hovering card 05 illuminates a soft crimson radial gradient centered on pointer coordinates
Final state: Continuous smooth loop / glow fades out on pointerleave
Duration: ~25–40s per full orbit revolution (approximate); instant pointer tracking
Easing: linear (orbit)
Transform: rotate(0deg → 360deg) on ring, rotate(0deg → -360deg) on child icons
Opacity: Glow overlay 0 → 1 on hover
Clip-path / Mask: overflow: hidden on rounded cards
Scroll behavior: Ambient / hover-triggered
Direction: Clockwise/counter-clockwise rotation
Layering: Card background < Radial glow pseudo-element < Card content
Responsive behavior: Disable pointer glow on @media (pointer: coarse)
Reduced-motion alternative: Freeze orbital rotation at static balanced layout; disable ambient spin
Browser evidence: evidence/SPIRE/frames/12_10p0s.jpg, 14_12p0s.jpg
Implementation notes: Update --mx / --my CSS variables on pointermove gated to hover-capable pointers only
Confidence: High (both orbit & card-05 glow visually captured)
```

## 14. Timestamped Video Frame Analysis (`spire-productivity.mp4`, 1152×720, 18.5s)

| Timestamp | Frame | Visual State | Subject Movement | Camera / Composition | Transition |
|---|---|---|---|---|---|
| `0.0s` | `evidence/SPIRE/frames/01_0p0s.jpg` | Slide `01 / 03 — DUSK`: crimson desert spires, `Rise above. Go deep.`, live timer `37:52` | Timer ticking | Full-bleed dark-crimson hero + floating status card | Loop start |
| `2.0s` | `evidence/SPIRE/frames/04_2p0s.jpg` | Slide `02 / 03 — EMBER`: re-graded spires, `Mute noise. Make work.`, live timer `37:45` | Slide switched + timer ticked `-7s` | Tighter spire crop, updated pills & headline | Carousel slide 1 → 2 |
| `5.0s` | `evidence/SPIRE/frames/07_5p0s.jpg` | Floating dark pill nav + top crimson scroll bar + logo marquee + `One summit at a time.` + 3-panel interactive app window | Vertical scroll | Full-width 3-column workspace mockup | Hero → App workspace |
| `8.0s` | `evidence/SPIRE/frames/10_8p0s.jpg` | 4-col KPI strip (`3.7h`, `−61%`, `12k`, `4.9★`) + `Built for the long climb.` + bento top row (`01`, `02`) | Vertical scroll | Tabular KPI row into 2-col bento top | Workspace → Method |
| `10.0s` | `evidence/SPIRE/frames/12_10p0s.jpg` | Bento bottom row (`03`, `04`, `05 Calendar guard` with crimson radial glow) + `INTEGRATIONS` start | Vertical scroll + hover glow | 3-col bento cards | Method → Integrations |
| `12.0s` | `evidence/SPIRE/frames/14_12p0s.jpg` | `Everything orbits the work.` + rotating concentric orbit + high-contrast quote (`Ines Varga`) | Vertical scroll + orbital spin | 50/50 list-to-orbit split into centered quote | Integrations → Quote |
| `14.0s` | `evidence/SPIRE/frames/16_14p0s.jpg` | `Pick your altitude.` + `Monthly / Yearly -20%` toggle + 3 pricing cards (`Summit` highlighted) | Vertical scroll | 3-col SaaS pricing grid | Quote → Pricing |
| `17.5s` | `evidence/SPIRE/frames/19_17p5s.jpg` | Early-access email pill + 4-col dark footer + oversized `Spire` wordmark | End of walkthrough | CTA banner into minimal dark footer | Page conclusion |

*(Additional captured frames stored in `evidence/SPIRE/frames/`: `02_0p5s.jpg`, `03_1p0s.jpg`, `05_3p0s.jpg`, `06_4p0s.jpg`, `08_6p0s.jpg`, `09_7p0s.jpg`, `11_9p0s.jpg`, `13_11p0s.jpg`, `15_13p0s.jpg`, `17_15p0s.jpg`, `18_16p0s.jpg`.)*

## 15. Screenshots and Evidence Paths
- **Responsive store views:** `evidence/SPIRE/store-{desktop-1440x900,laptop-1024x768,tablet-768x1024,mobile-390x844}.jpg`
- **Timestamped video keyframes (19 frames):** `evidence/SPIRE/frames/01_0p0s.jpg` through `19_17p5s.jpg`.

## 16. Implementation Patterns (for Study in Italy React/TanStack Stack)
- **Floating Live Status / Deadline Pill in Hero:** Spire's top-right compact translucent live-session widget (`37:52` + status dot + concise label) is the exact architectural pattern Study in Italy needs for a **compact upcoming-deadline highlight** in the homepage hero (solving the oversized Messina countdown panel problem while keeping live urgency visible!).
- **Top Scroll / Route Progress Hairline:** Already aligned with Study in Italy's `GlobalRouteLoader` (`src/components/ui/route-loader.tsx`), using a `2.5px` terracotta-to-gold bar instead of crimson.
- **3-Panel Operational Workspace:** Directly informs Study in Italy's **Student Portal** (`/student`) and **CEnT-S Seat Tracker** (`/cents-seat-tracker`) + **Admin Dashboard** (`/admin`) — grouping (1) Readiness/Countdown Ring, (2) Next-Action Task Stack (`✓ Done`), and (3) Weekly/Monthly Deadline Schedule into one unified daylight-mode workspace frame.
- **Tabular KPI Strip with Colored Units:** Clean 4-column metric strip (`47` universities, `€0–€8k` DSU, `Live` deadlines) with vertical hairline dividers and zero box clutter.

## 17. Accessibility Observations
- High contrast on white headlines over `#050507`, but muted gray body text and the dimmed middle sentence of the testimonial quote should be checked for ≥4.5:1 contrast.
- Carousel autoplay MUST pause on hover/focus and disable automatically under `prefers-reduced-motion: reduce`.
- Live ticking timers must not announce every second to screen readers (avoid `aria-live="assertive"` on per-second ticks).

## 18. Unknowns and Limitations
- Exact CSS font families, carousel swipe thresholds, keyboard focus rings, live task-stack flick animation, and mobile responsive breakpoints of the SPIRE template itself are **Unknown** (paid source gated).

## 19. Confidence Rating
- **Store page telemetry & video metadata:** **High (Exact measured).**
- **Template hero carousel, live timer tick, 3-panel app workspace, bento glow, orbital diagram, pricing:** **High (Directly observed across 19 keyframes + official metadata).**
- **Exact CSS rules & mobile layout:** **Low / Unknown (Gated).**
