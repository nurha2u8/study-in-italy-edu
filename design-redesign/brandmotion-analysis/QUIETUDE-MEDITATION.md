# QUIETUDE — Meditation & Focus App (Forensic Analysis)

## 1. Source URL
- **Brandmotion Store Page:** `https://brandmotion.dev/store/quietude-meditation`
- **Public Preview Video Media:** `https://media.brandmotion.dev/previews/quietude-meditation.mp4?v=26orf`
- **Preview Poster:** `https://media.brandmotion.dev/previews/quietude-meditation-card.webp?v=b3a`
- **Live Ungated HTML Demo:** None published (single-file HTML/CSS/JS source is behind paid checkout at $14.99; not purchased or bypassed).

## 2. Date Inspected
- **2026-12-12** (UTC `2026-12-12T19:09Z` / local `2026-12-13 01:09 +06:00`)

## 3. Browser and Viewport Information
- **Tooling:** REA MCP + Headless Chrome `159.0.8154.6` via CDP 1.3.
- **Store Viewports Inspected (Exact measured):** `1440×900` (desktop), `1024×768` (laptop), `768×1024` (tablet), `390×844` (mobile).
- **Preview Video Resolution (Exact measured):** `1152×720` (`16:10`), `18.5s` duration, `autoplay: true`, `loop: true`, `muted: true`, `controls: false`, `playsInline: true`.

## 4. Overall Visual Identity
QUIETUDE is a **calm, nocturnal, low-stimulation wellness landing page** built on deep midnight obsidian (`~#060812`), soft dawn-blush pink (`~#F7C6CC`) as the warm focal glow/CTA accent, subtle slate-navy card surfaces (`~#0C111E`), and high-contrast editorial serif typography paired with whisper-quiet sans-serif body copy. Its signature visual metaphor is a **train window framing the Dolomites at sunrise** that opens to full screen as you scroll.

## 5. Full Page Section Inventory (Observed from 18.5s Walkthrough)

| # | Section | Purpose | Surface / Background | Key Layout & Elements | Observed Frames |
|---|---|---|---|---|---|
| 0 | **Header / Navigation** | Minimal top nav | Transparent on midnight navy at `y=0`; contracts into a dark frosted floating pill (`border-radius: 999px`, hairline light border) on scroll | Left: rounded-square mountain line icon + serif `Quietude`; Center: `Breathe`, `Journeys`, `The app`, `Pricing`; Right: soft-glowing blush-pink pill `Get the app` | `01_0p0s.jpg`, `06_4p0s.jpg`, `11_9p0s.jpg` |
| 1 | **Hero — Pinned Train Window Reveal** | Atmospheric entry & scroll-driven aperture opening | Midnight navy frame (`~#060812`) with rounded-rectangle train window aperture (`border-radius: ~36px`) over Dolomite sunrise photo | Inside window: uppercase eyebrow `MEDITATION & FOCUS · FOR RESTLESS MINDS`, centered serif H1 `Let the noise *pass by* the window.` (`pass by` in blush italic), subtitle, 2 pill CTAs (`Start a free journey →` blush solid, `Take one breath` glass outline). Below window: carriage metadata strip (`CARRIAGE 03 · SEAT 12A` \| `SCROLL TO OPEN THE WINDOW` \| `06:12 · 1,842 M`). On scroll, aperture opens to full-bleed Dolomites, then reveals bottom-left `NOW PLAYING · FIRST LIGHT · 12 MIN` + `Breathe in. The view is *yours*.` | `01_0p0s.jpg`, `06_4p0s.jpg`, `08_6p0s.jpg` |
| 2 | **01 — Why Quietude** | Anti-noise product manifesto | Midnight navy (`~#060812`) | Eyebrow `01 WHY QUIETUDE`; 2-column split: left serif `Most apps want your attention. *Quietude* gives it back.`; right calm 3-line explanation | `08_6p0s.jpg` |
| 3 | **02 — Try It Now (Breathing Orb)** | Interactive breathwork tool directly on landing page | Midnight navy (`~#060812`) | Left column: `02 TRY IT NOW`, `Breathe with the *light*.`, 3 selectable pattern pills (`Calm 4·4·6` active white, `Box 4·4·4·4`, `Sleep 4·7·8`), 3-column tabular counter (`CYCLE 0 / 5`, `ELAPSED 0:00`, `PACE 4·4·6`). Right column: radial-glowing blush-gold breathing orb inside a fine circular tick-mark ring (`Ready / PRESS START`) + `▶ Start breathing` blush pill & `Reset` dark pill | `10_8p0s.jpg` |
| 4 | **03 — Journeys (Mood-Filtered Library)** | Filterable session catalog | Midnight navy (`~#060812`) | Eyebrow `03 JOURNEYS`, `Every session is a *short trip.*` + right pill filter bar (`All` active white, `Morning`, `Focus`, `Calm`, `Sleep`). 4-column card grid (`First Light`, `The Single Task`, `Unclench`, `Night Train to Sleep`) with generated layered SVG mountain-silhouette artwork in 4 time-of-day palettes, category badge top-left, circular play button bottom-right of art, duration + guide name footer | `11_9p0s.jpg` |
| 5 | **04 — 21-Day Route & App Preview** | Product screens & progression | Midnight navy (`~#060812`) | `Designed to be *put down.*` + subtitle; 3 staggered CSS-built iPhone mockups showing: (1) Morning home + 5-day streak pills (`Good morning, Ana.`), (2) Active `Night Train to Sleep` glowing orb player, (3) Weekly `Calm score 82 +6` bar chart + `MINUTES 94` / `SLEEP 7h 12` | `14_12p0s.jpg` |
| 6 | **05 — Testimonials** | Social proof | Midnight navy (`~#060812`) | Dark bordered cards with pastel monogram avatars (`P`, etc.) | `17_15p0s.jpg` (top edge) |
| 7 | **06 — Tickets (Pricing)** | Subscription plans with train-ticket theme | Midnight navy (`~#060812`) | Centered `06 TICKETS`, `Pick your *seat.*`, segmented pill toggle (`Monthly` active white \| `Yearly -44%` crimson pill). 3-column dark cards: `Day Return`, highlighted `Season Pass` (`MOST TRAVELLED` coral badge + blush border), `Carriage` | `17_15p0s.jpg` |
| 8 | **Download CTA & Footer** | App store QR + newsletter + 3-col links | Dark navy card (`~#0B1221`) into `#060812` footer | Split download card (`App Store`, `Google Play`, QR code + rounded Dolomite preview); 4-column footer (`Quietude` + inline newsletter `Subscribe` pill, `PRODUCT`, `COMPANY`, `SUPPORT`) | `19_17p5s.jpg` |

## 6. Typography Specification

### Store Page (Exact Measured via CDP)
- **Display H1:** `"Bricolage Grotesque"`, `60px` desktop (`36px` mobile), weight `700`, line-height `60px`.
- **Body:** `"Open Sans"`, `16px`, weight `400`, line-height `24px`.

### QUIETUDE Template (Observed from 1152×720 Keyframes — Approximate Visual Estimates)
- **Display / Headings:** High-contrast editorial serif with expressive italic contrast (Cormorant Garamond / Instrument Serif class — exact family **Unknown** due to paywall). Italicized 1–2 word phrases tinted blush pink (`*pass by*`, `*yours.*`, `*light.*`, `*short trip.*`, `*put down.*`, `*seat.*`).
- **Body:** Clean geometric sans-serif (~14–16px, muted cool-gray `#9BA3B4`).
- **Metadata / Timestamps:** Uppercase monospace (`CARRIAGE 03 · SEAT 12A`, `06:12 · 1,842 M`, `CYCLE 0 / 5`, `10 MIN`), ~10–12px with wide tracking.

## 7. Color Specification (Approximate Visual Estimates from Keyframes)

| Role | Approximate Hex | Observed Usage |
|---|---|---|
| Primary Canvas | `~#060812` | Page background, train carriage frame |
| Elevated Card Surface | `~#0C111E` | Pricing cards, journey card footers, app screen shells |
| Primary Text | `~#F8FAFC` | Serif headings, active labels |
| Muted Text | `~#94A3B8` | Body descriptions, inactive nav links |
| Primary Accent (Dawn Blush) | `~#F7C6CC` | Primary CTA pills (with subtle outer glow), italic serif accents, breathing orb core |
| Secondary Accent (Coral Badge) | `~#E13F58` | `MOST TRAVELLED` badge, `-44%` yearly discount tag |
| SVG Art Palettes | Peach/Plum, Sky/Slate, Amber/Rose, Indigo/Moon | Generated SVG mountain cards for Morning / Focus / Calm / Sleep |
| Hairline Borders | `~rgba(255, 255, 255, 0.10)` | Floating pill nav, cards, ghost buttons, circular tick dial |

## 8. Layout and Spacing (Approximate Visual Estimates)
- **Hero framing:** Centered rounded-rectangle window (~74% viewport width, ~72% viewport height) surrounded by dark train-carriage negative space and a slim bottom rail.
- **Section rhythm:** Strict numbered chapters (`01 WHY QUIETUDE` → `06 TICKETS`) separated by generous vertical breathing room and hairline horizontal dividers.
- **Card grids:** 4-column equal cards for Journeys; 3-column centered cards for Phone Mockups and Pricing.

## 9. Component Inventory
1. **Morphing Dark Frosted Pill Navbar** (glowing blush CTA).
2. **Scroll-Expanding Rounded Window Hero** (`clip-path` / `inset` aperture).
3. **Interactive Breathing Orb + Tick-Mark Dial + Pattern Selector** (`Calm`, `Box`, `Sleep`).
4. **Mood-Filter Pill Group + Generated-SVG Journey Cards**.
5. **CSS-Built 3-Phone App Showcase** (streak dots, orb player, bar chart).
6. **Monthly/Yearly Segmented Toggle + 3-Tier Pricing Cards**.
7. **App Download Card with QR Code + Minimal 4-Column Footer**.

## 10. Interaction Behavior
> **Evidence boundary:** Live pointer/keyboard interaction inside the QUIETUDE template HTML was **not** executed (source gated behind paid checkout). Every behavior below is explicitly classified:
- **Pinned hero reveal:** `OBSERVED` in `01_0p0s.jpg` → `06_4p0s.jpg` → `08_6p0s.jpg` (forward scroll expands the rounded train window to full-bleed Dolomites and reveals `Breathe in. The view is yours.`). `clip-path` mechanism is `ADVERTISED`; backward reversibility is `INFERRED`.
- **Breathing orb & patterns:** Resting UI (`Ready / PRESS START`, `Calm 4·4·6`, `Box 4·4·4·4`, `Sleep 4·7·8`, `CYCLE 0 / 5`, `ELAPSED 0:00`) is `OBSERVED` in `10_8p0s.jpg`. Live start/pause orb animation and pattern switching are `ADVERTISED` (not triggered in video; live timing `UNKNOWN` beyond the visible pace labels).
- **Mood filters:** Filter pills (`All`, `Morning`, `Focus`, `Calm`, `Sleep`) are `OBSERVED` in `11_9p0s.jpg`; live filtering transition is `ADVERTISED`.
- **Journey progression:** "A 21-day route that fills as you scroll" is `ADVERTISED` (not isolated in captured frames; `UNKNOWN` visually).
- **Pricing interval toggle:** Toggle UI (`Monthly` \| `Yearly -44%`) is `OBSERVED` in `17_15p0s.jpg`; live price recalculation is `ADVERTISED`.

## 11. Responsive Behavior

### Brandmotion Store Page (Exact Measured via CDP)
| Viewport | `innerWidth` | `scrollWidth` | Overflow X | Header Height | H1 Size | Rendered Video Size | Screenshot |
|---|---|---|---|---|---|---|---|
| Desktop `1440×900` | 1440px | 1425px | `false` | 64px | `60px` | `934×583` | `evidence/QUIETUDE/store-desktop-1440x900.jpg` |
| Laptop `1024×768` | 1024px | 1009px | `false` | 64px | `60px` | `797×497` | `evidence/QUIETUDE/store-laptop-1024x768.jpg` |
| Tablet `768×1024` | 768px | 753px | `false` | 64px | `60px` | `705×440` | `evidence/QUIETUDE/store-tablet-768x1024.jpg` |
| Mobile `390×844` | 390px | 390px | `false` | 64px | `36px` | `357×222` | `evidence/QUIETUDE/store-mobile-390x844.jpg` |

### QUIETUDE Template Responsive Behavior
- **Template mobile/tablet (`390px`, `768px`, `1024px`):** `UNKNOWN` — do **not** infer template mobile behavior from the Brandmotion store-page captures above; only the `1152×720` desktop walkthrough is publicly visible.

## 12. Loading Behavior
- **Observed in `01_0p0s.jpg`:** Immediate paint of the dark carriage frame and framed Dolomite sunrise window with no blocking loader or spinner.
- **Calm pacing:** Visual restraint (low-contrast dark frame, single focal photo, minimal controls) makes initial arrival feel unhurried.

## 13. Complete Motion Inventory

### Motion 1 — Pinned Train-Window `clip-path` Aperture Expansion
```text
Animation name: Train-Window Clip-Path Reveal
Reference: QUIETUDE — Meditation & Focus App
Element: Full-bleed Dolomite sunrise hero container clipped as a rounded train window
Trigger: Vertical scroll within pinned hero track
Initial state: Centered rounded window (inset ~12% 13% 12% 13% round 36px) with headline & CTAs inside and carriage metadata below (01_0p0s.jpg)
Intermediate states: Window inset smoothly reduces toward 0% while border-radius shrinks toward 0px and initial hero headline fades out
Final state: Full-bleed Dolomite sunrise photograph filling 100% of viewport (06_4p0s.jpg), followed by bottom-left "NOW PLAYING · FIRST LIGHT" + "Breathe in. The view is yours." (08_6p0s.jpg)
Duration: Scroll-driven (~3.5s in walkthrough video, 0.5s–4.0s; approximate)
Easing: Scroll-scrubbed linear/smooth-damped interpolation (approximate)
Transform: Subtle scale(1.06 → 1.0) on background photo inside window (approximate)
Opacity: Initial centered H1/CTAs 1 → 0; secondary bottom-left caption 0 → 1
Clip-path / Mask: CSS clip-path: inset(T R B L round R) → inset(0% 0% 0% 0% round 0px) (confirmed by store "Under the hood: pinned hero where a clip-path window opens to full-bleed on scroll")
Scroll behavior: Scroll-scrubbed, pinned/sticky, reversible when scrolling backward
Direction: Outward expansion from center
Layering: Pinned photo (z-0) < Overlays (z-10) < Floating pill nav (z-50)
Responsive behavior: Unknown on mobile
Reduced-motion alternative: Render full-bleed hero immediately without scroll pin or clip-path scrub
Browser evidence: evidence/QUIETUDE/frames/01_0p0s.jpg, 06_4p0s.jpg, 08_6p0s.jpg
Implementation notes: Animate clip-path: inset(...) or container scale/border-radius inside a sticky 100svh hero wrapper; avoid animating width/height to prevent layout thrash
Confidence: High (visual keyframes + official "Under the hood" confirmation)
```

### Motion 2 — Guided Breathing Orb Pulse
```text
Animation name: Guided Breathing Orb Cycle
Reference: QUIETUDE — Meditation & Focus App
Element: Radial-gradient glowing sphere inside circular SVG tick dial
Trigger: Clicking "Start breathing" button (with pattern selected: Calm 4-4-6, Box 4-4-4-4, Sleep 4-7-8)
Initial state: Resting sphere labeled "Ready / PRESS START", Cycle 0/5, Elapsed 0:00 (10_8p0s.jpg)
Intermediate states: Swells during Inhale (4s), holds steady during Hold (4s or 7s), contracts during Exhale (4s, 6s, or 8s) per selected pattern
Final state: Completes 5 cycles or returns to Ready on Reset
Duration: Pattern-dependent (14s Calm, 16s Box, 19s Sleep per cycle; derived from visible labels 4·4·6, 4·4·4·4, 4·7·8)
Easing: Sine/ease-in-out organic breathing curve (approximate)
Transform: scale(0.85 → 1.18 → 0.85) (approximate)
Opacity: Outer halo glow intensity modulates with scale
Clip-path / Mask: Circular border-radius: 50%
Scroll behavior: Independent time-based JS/CSS loop (not scroll-linked)
Direction: Radial expand/contract
Layering: Tick-mark SVG ring (z-0) < Radial blur halo (z-10) < Core orb + text (z-20)
Responsive behavior: Unknown on mobile
Reduced-motion alternative: Replace continuous scale animation with crisp phase progress ring + text countdown ("Inhale 4s")
Browser evidence: evidence/QUIETUDE/frames/10_8p0s.jpg
Implementation notes: Use CSS transform: scale() + requestAnimationFrame state machine; never animate box-shadow directly on every frame (animate opacity on a pre-blurred halo layer instead)
Confidence: Medium-High (resting state + exact pace labels directly observed; live running frames not triggered in walkthrough)
```

## 14. Timestamped Video Frame Analysis (`quietude-meditation.mp4`, 1152×720, 18.5s)

| Timestamp | Frame | Visual State | Subject Movement | Camera / Composition | Transition |
|---|---|---|---|---|---|
| `0.0s` | `evidence/QUIETUDE/frames/01_0p0s.jpg` | Rounded train window framing Dolomites + `Let the noise pass by the window.` | Resting state | Centered dark-framed aperture, 3-part carriage rail below | Loop start |
| `4.0s` | `evidence/QUIETUDE/frames/06_4p0s.jpg` | Window fully expanded to full-bleed Dolomite sunrise; floating dark pill nav active | Aperture expansion complete | Edge-to-edge mountain reflection | Window → Full-bleed |
| `6.0s` | `evidence/QUIETUDE/frames/08_6p0s.jpg` | `NOW PLAYING · FIRST LIGHT · 12 MIN` + `Breathe in. The view is yours.` transitioning into `01 WHY QUIETUDE` | Vertical scroll | Photo exit into midnight-navy 2-col manifesto | Hero → Manifesto |
| `8.0s` | `evidence/QUIETUDE/frames/10_8p0s.jpg` | `02 TRY IT NOW — Breathe with the light.` + pattern pills + glowing orb (`Ready`) | Vertical scroll | 2-col interactive breathwork studio | Manifesto → Orb |
| `9.0s` | `evidence/QUIETUDE/frames/11_9p0s.jpg` | `03 JOURNEYS — Every session is a short trip.` + mood filter pills + 4 SVG landscape cards | Vertical scroll | 4-col filterable card grid | Orb → Journeys |
| `12.0s` | `evidence/QUIETUDE/frames/14_12p0s.jpg` | `Designed to be put down.` + 3 CSS-built phone mockups (Home, Orb Player, Weekly Insights) | Vertical scroll | Centered 3-device staggered showcase | Journeys → App UI |
| `15.0s` | `evidence/QUIETUDE/frames/17_15p0s.jpg` | `06 TICKETS — Pick your seat.` + Monthly/Yearly toggle + 3 pricing tiers | Vertical scroll | Centered pricing header + 3-col dark cards | Social proof → Pricing |
| `17.5s` | `evidence/QUIETUDE/frames/19_17p5s.jpg` | App Store / Google Play QR card + 4-column `Quietude` footer | End of walkthrough | Split download banner into minimal footer | Page conclusion |

*(Additional captured frames stored in `evidence/QUIETUDE/frames/`: `02_0p5s.jpg`–`05_3p0s.jpg`, `07_5p0s.jpg`, `09_7p0s.jpg`, `12_10p0s.jpg`, `13_11p0s.jpg`, `15_13p0s.jpg`, `16_14p0s.jpg`, `18_16p0s.jpg`.)*

## 15. Screenshots and Evidence Paths
- **Responsive store views:** `evidence/QUIETUDE/store-{desktop-1440x900,laptop-1024x768,tablet-768x1024,mobile-390x844}.jpg`
- **Timestamped video keyframes (19 frames):** `evidence/QUIETUDE/frames/01_0p0s.jpg` through `19_17p5s.jpg`.

## 16. Implementation Patterns (for Study in Italy React/TanStack Stack)
- **Calm, low-stimulation pacing:** Even though Study in Italy is **daylight-first** (never dark-mode primary), Quietude's *restraint* — one clear focal panel per screen, single-line pill filters (`All / Morning / Focus / Calm / Sleep`), and calm progress readouts (`CYCLE 0 / 5`, `ELAPSED 0:00`) — translates directly into Study in Italy's **Student Portal**, **Eligibility / Readiness Checker**, and **Route Loader** (`src/components/ui/route-loader.tsx`).
- **Framed aperture transitions:** A subtle daylight rounded-frame-to-full-bleed or clean crossfade transition works well for city/university hero imagery without scroll-jacking.
- **Generated SVG place cards:** Lightweight CSS/SVG atmospheric cards can serve as zero-CLS fallbacks for regions or guides without verified photography.

## 17. Accessibility Observations
- High contrast on primary white serif headlines over `#060812`, but small dark-gray monospace metadata (`CARRIAGE 03 · SEAT 12A`, `01 WHY QUIETUDE`) appears low-contrast and would need lightening to ≥4.5:1 in production.
- Pinned `clip-path` scroll reveals must degrade cleanly under `prefers-reduced-motion: reduce`.

## 18. Unknowns and Limitations
- Exact template CSS values, live breathing-orb running states, 21-day scroll-filled route SVG details, and mobile responsive behavior of the template itself are **Unknown** (paid source not purchased).

## 19. Confidence Rating
- **Store page telemetry & video metadata:** **High (Exact measured).**
- **Template visual hierarchy, clip-path hero, orb layout, journey cards, pricing:** **High (Observed across 19 keyframes + official metadata).**
- **Exact CSS tokens & live interactive edge states:** **Low / Unknown (Gated).**
