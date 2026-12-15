# Study in Italy — Design System (`DESIGN.md`)

**Product:** Study in Italy / Euro-Bangla Student Helpline (`it.alii.uk`)
**Direction:** Italian Editorial Education Experience
**Status:** Foundation Specification (T00 + T01)

---

## 1. Brand Identity

### Product Personality
Study in Italy is an authoritative, daylight-first admissions and university discovery platform for international students planning to study at Italy's public universities. It pairs the warmth and clarity of an Italian editorial travel guide with the precision and trustworthiness of a structured admissions workspace.

### Visual Principles
1. **Daylight-first clarity:** Warm ivory canvas (`#FAF9F6`), crisp white elevated panels (`#FFFFFF`), warm sand secondary surfaces (`#F3F0EA`), and deep charcoal ink (`#111827`). Students read on laptops and phones in bright daylight between research, document prep, and advisor conversations.
2. **Authentic brand harmony:** Preserve the supplied Euro-Bangla emblem intact (EU indigo, Bangladesh teal-green, warm terracotta-red sun). Derive the application's primary action color from its warm terracotta (`#D96B27`) and supporting semantic states from emerald (`#10B981`) and editorial gold (`#C89B3C`).
3. **Editorial restraint:** Real Italian campus and city photography (`public/media/`, `public/images/universities/`) with consistent crops and natural subjects. No decorative glass blur, no ornamental neon gradients, no floating 3D clutter, and no captions or descriptions placed beneath decorative photography.
4. **Truthful admissions data:** Verified counts, official dates, regional DSU agency facts, and user-entered calculator assumptions are always visually distinct. Unknown values remain explicitly unknown (`null` / TBA); never fabricate claims, rankings, or testimonials.

### Brand Tone
Direct, calm, factual, and encouraging. Controls name their action and destination ("Explore Universities", "View all deadlines", "Simulate DSU Budget"). Errors explain what failed and how to recover.

### Public Website vs. Application Experience
All routes share one underlying token system, typography, and brand voice, scaled to the surface's mode:
- **Public website (Persuade & Read):** Generous editorial whitespace, sunlit campus photography, balanced headlines, and clear single-action flows leading to university discovery and deadlines.
- **Application & workspace surfaces (Operate):** Compact headers, structured tables and checklists, explicit authorization/workflow states, tabular numerals, and zero decorative delay.

### Selective Reference Synthesis
This system is original to Study in Italy and selectively adapts proven architectural patterns from seven measured references without copying any brand's logo, proprietary font, or layout:
- **Stripe:** Crisp 4-tier text hierarchy, hairline borders, and disciplined information hierarchy.
- **Airbnb:** Warm neutral canvas (`#FAF9F6`) framing pure white discovery cards (`#FFFFFF`) and photography-led destination browsing.
- **Apple:** Confident display typography, generous breathing room, instant pointer-down responsiveness, and critically damped motion.
- **Notion:** Calm, structured document and checklist workspaces for application prep and student portals.
- **Wise:** Unmistakable financial clarity with tabular numerals and clear separation between official figures and user-entered inputs.
- **Duolingo:** Immediate, legible progress feedback and unmistakable completion/status badges.
- **Linear:** Information-dense dashboard scanning, crisp 1px structural dividers, and zero visual clutter in admin/tracker tables (rendered in our daylight palette).

---

## 2. Design Tokens

All tokens are defined in `src/styles.css` (`:root` and `@theme inline`) and consumed via Tailwind v4 utilities or CSS custom properties. Do not introduce page-specific ad-hoc hex colors when a semantic token exists.

### Surfaces & Backgrounds
| Token | Value | Role |
|---|---|---|
| `--background` / `--cream` | `#FAF9F6` | Primary daylight page canvas |
| `--surface` / `--card` | `#FFFFFF` | Cards, forms, dialogs, menus, content panels |
| `--surface-subtle` / `--secondary` | `#F3F0EA` | Warm sand grouped sections, quiet pills, table headers |
| `--surface-elevated` | `#FFFFFF` | Popovers, floating panels, sticky bars (paired with `--shadow-elevated`) |
| `--muted` | `#F3F2EE` | Disabled backgrounds, skeleton fills, subtle tracks |

### Text Hierarchy (WCAG AA Verified on `#FAF9F6` & `#FFFFFF`)
| Token | Value | Role |
|---|---|---|
| `--foreground` / `--ink` | `#111827` | Primary headings, body copy, key metrics (≥15:1) |
| `--secondary-foreground` | `#1F2937` | Secondary emphasis, button labels on subtle surfaces |
| `--muted-foreground` | `#4B5563` | Supporting descriptions, helper copy, field labels (≥7:1) |
| `--subtle-foreground` | `#6B7280` | Secondary metadata, timestamps, captions (≥4.6:1 on white) |

### Brand Accents
| Token | Value | Role |
|---|---|---|
| `--primary` | `#D96B27` | Primary CTA fill, active indicator, route loader bar |
| `--primary-hover` | `#C25A1B` | Primary CTA hover/pressed state, high-contrast inline links |
| `--primary-soft` | `rgba(217, 107, 39, 0.10)` | Tinted badge backgrounds and selected pills |
| `--primary-foreground` | `#FFFFFF` | Text on primary terracotta surfaces |
| `--gold` | `#C89B3C` | Scholarship/editorial accent, used sparingly |
| `--accent` / `--accent-foreground` | `#ECFDF5` / `#065F46` | Positive highlight tint and readable foreground |

### Semantic & Deadline Status Tokens
Status color is **never** used alone; always pair with text (and optionally an icon). Deadline classification always comes from `src/lib/deadlines.ts`.
| Token | Value | Soft Surface | Use |
|---|---|---|---|
| `--status-open` / `--success` | `#047857` (badge `#10B981`) | `#ECFDF5` | Open calls, verified, accepted, eligible |
| `--status-soon` / `--warning` | `#B45309` (dot `#D97706`) | `#FFFBEB` | Closing within 15 days, attention needed |
| `--status-closed` | `#6B7280` | `#F3F4F6` | Closed rounds, TBA, archived, neutral |
| `--destructive` | `#DC2626` | `#FEF2F2` | Validation errors, destructive actions, alert state |
| `--info` | `#1D4ED8` | `#EFF6FF` | Opening soon, informational notices, external links |

### Borders & Focus Rings
| Token | Value | Use |
|---|---|---|
| `--border` | `#E5E7EB` | Standard input and control borders |
| `--border-subtle` | `rgba(17, 24, 39, 0.08)` | Hairline card borders and section dividers |
| `--border-strong` | `rgba(17, 24, 39, 0.16)` | Secondary buttons, hover borders, table headers |
| `--focus-ring` | `#9A4319` | Visible `2px solid` keyboard `:focus-visible` outline (offset `2px`) |

---

## Colors

The values live in `src/styles.css` (`:root` and `@theme inline`) and are listed in **2. Design Tokens** above. This section names the colour **roles** and the tokens that fill them. Reference tokens by name in code and documents; do not repeat hex values elsewhere, so a change in `src/styles.css` stays the only change.

- **Primary (terracotta action):** `--primary` for primary actions, active indicators and the route loader; `--primary-hover` for hover and pressed states; `--primary-text` for terracotta text and links on light surfaces; `--primary-soft` for tinted selections; `--primary-foreground` for text on terracotta.
- **Editorial accent:** `--gold`, used sparingly for scholarship and editorial moments.
- **Neutral (daylight surfaces and ink):** `--background` (page canvas), `--surface` (cards and panels), `--surface-subtle` (sand sections, quiet pills), `--surface-elevated`, `--muted`; text in `--foreground`, `--muted-foreground` and `--subtle-foreground`; structure in `--border`, `--border-subtle` and `--border-strong`; keyboard focus in `--focus-ring`.
- **Status (deadlines and workflow):** `--status-open` / `--success`, `--status-soon` / `--warning`, `--status-closed`, `--info` and `--destructive`, each with its soft surface (`--status-open-soft`, `--status-soon-soft`, `--status-closed-soft`, `--info-soft`) and, where needed, its border (`--status-success-border`, `--status-warning-border`).

### Named Rules
- **Status is never colour alone.** Every status colour is paired with its text label (and usually a dot or icon), and the status itself always comes from `src/lib/deadlines.ts`.
- **No ad hoc UI colours.** Interface colour comes from the tokens above. The only local colours are the material palettes inside the decorative CSS 3D scenes (wood, paper, brass, plaster, stone; see Components), which are scoped to those components' CSS blocks and never carry UI state or meaning.

---

## 3. Typography

### Font Families (Open / Existing)
- **Display & Headings (`--font-display`):** `Plus Jakarta Sans`, fallback `Inter`, system sans.
- **Body, Controls & Data (`--font-sans`):** `Inter`, fallback `Plus Jakarta Sans`, system sans.
- **Monospace (`--font-mono`):** System monospace (`ui-monospace, SFMono-Regular, Menlo, monospace`) — reserved strictly for codes, IDs, and technical references, never as a decorative costume.

### Type Scale (Desktop & Mobile)
| Role | Mobile (390px) | Desktop (1440px) | Weight | Line Height | Tracking |
|---|---|---|---|---|---|
| **Display / Hero H1** | `2.25rem` (36px) | `3.5rem–3.75rem` (56–60px) | 800 | `1.04` | `-0.03em` |
| **Page H1** | `1.875rem` (30px) | `2.5rem–3rem` (40–48px) | 800 | `1.08` | `-0.025em` |
| **Section H2** | `1.5rem` (24px) | `2rem–2.25rem` (32–36px) | 700–800 | `1.15` | `-0.02em` |
| **Card / Panel H3** | `1.125rem` (18px) | `1.25rem–1.375rem` (20–22px) | 700 | `1.25` | `-0.015em` |
| **Body Lead** | `1rem` (16px) | `1.125rem` (18px) | 400 | `1.6` | `0` |
| **Body Default** | `1rem` (16px) | `1rem` (16px) | 400 | `1.6` | `0` |
| **Control / Label** | `0.875rem` (14px) | `0.875rem` (14px) | 600 | `1.35` | `0` |
| **Caption / Metadata** | `0.75rem` (12px) | `0.75rem–0.8125rem` (12–13px) | 500–600 | `1.4` | `0` |

### Typographic Rules
- **Measure:** Long-form editorial prose uses `65–72ch` (`max-w-[68ch]`).
- **Numeric & Data:** Always apply `font-variant-numeric: tabular-nums` (`tabular-nums`) to deadlines, countdowns, fees, ISEE budgets, seat counts, and table numbers.
- **Casing:** Sentence case for headings, buttons, and body. Avoid kickers/eyebrows stacked over every heading; let headings carry their own weight.
- **Balancing:** Headings use `text-wrap: balance`. Tracking never tighter than `-0.04em`.

---

## 4. Layout & Responsive Architecture

### Container Widths
- **Standard page container (`--content-max`):** `80rem` (`1280px`) — aligns hero, navigation, discovery grids, and footer to identical left/right edges.
- **Editorial / focused container:** `72rem` (`1152px`) for dense reading or admissions tools.
- **Long-form article container:** `48rem` (`768px`) / `68ch` prose width.

### Spacing Scale (4px Base)
`4px` (`--space-1`), `8px` (`--space-2`), `12px` (`--space-3`), `16px` (`--space-4`), `24px` (`--space-6`), `32px` (`--space-8`), `48px` (`--space-12`), `64px` (`--space-16`), `80px` (`--space-20`), `96px` (`--space-24`).
- Place **more space above** a section heading (`48–64px`) than below it (`12–24px`) so headings visually bind to their content.

### Grid & Breakpoints
| Breakpoint | Columns | Outer Gutter | Grid Gap | Primary Target |
|---|---|---|---|---|
| `< 640px` (360–430px) | 1–2 col | `16px` (`1rem`) | `16px` | Mobile phones |
| `768px` (`md`) | 8 col / 2-up | `24px` (`1.5rem`) | `20px` | Tablets |
| `1024px` (`lg`) | 12 col / 3-up | `24px` (`1.5rem`) | `24px` | Laptops |
| `1440px+` (`xl`–`2xl`) | 12 col / 3–4-up | `32px` (`2rem`) | `24px` | Desktop & wide |

### Mobile-Specific Rules
- **No horizontal overflow** at `360, 390, 430, 768, 1024, 1440, 1920px`.
- **Touch targets:** Minimum `44px × 44px` on interactive controls; `touch-action: manipulation` on buttons and links; `-webkit-tap-highlight-color: transparent` paired with instant `:active` feedback.
- **Inputs:** Minimum `16px` font-size on `@media (pointer: coarse)` so iOS Safari never auto-zooms on focus.
- **Safe areas:** Respect `env(safe-area-inset-bottom)` above the fixed mobile bottom navigation bar and ensure floating overlays (cookie banner, FABs) never collide with primary actions or bottom navigation.
- **Viewport height:** Use `100svh` for full-height heroes and `100dvh` for app shells/drawers, never raw `100vh`.

---

## 5. Shape & Elevation

Declare elevation **once** — either a hairline border OR one soft shadow, not heavy border + heavy shadow simultaneously.

| Component | Radius | Border / Elevation |
|---|---|---|
| **Primary / Secondary Button** | `12px–14px` (`0.75rem–0.9rem`) | Primary: solid terracotta + `--shadow-xs`; Secondary: `1px solid var(--border-strong)` on `--surface` |
| **Filter Pill / Status Badge** | `9999px` (`rounded-full`) | `1px solid` semantic border or soft semantic tint |
| **Content / Discovery Card** | `16px` (`1rem`) | `1px solid var(--border-subtle)` on `--surface`; hover elevates subtly to `--shadow-soft` |
| **Editorial Feature Panel** | `20px–24px` (`1.25rem–1.5rem`) | `1px solid var(--border-subtle)` on `--surface` |
| **Form Input / Select** | `12px` (`0.75rem`) | `1px solid var(--border)`, min-height `44px`, crisp focus ring |
| **Dialog / Modal / Drawer** | `20px` (`1.25rem`) | `--shadow-elevated` + `1px solid var(--border-subtle)` |
| **Table Container** | `16px` (`1rem`) | `1px solid var(--border-subtle)`, `--surface-subtle` header row, hairline row dividers |
| **Dropdown / Popover** | `14px` (`0.875rem`) | `--shadow-elevated` + `1px solid var(--border-subtle)`, `transform-origin` anchored to trigger |

### Shadow Tokens
- `--shadow-xs`: `0 1px 2px rgba(17, 24, 39, 0.05)`
- `--shadow-soft`: `0 10px 28px -14px rgba(17, 24, 39, 0.12)`
- `--shadow-elevated`: `0 18px 40px -18px rgba(17, 24, 39, 0.16)`

---

## 6. Interaction, Motion & Loading Foundation

### Motion Tokens
- `--ease-out`: `cubic-bezier(0.23, 1, 0.32, 1)` — entrances, exits, press responses
- `--ease-in-out`: `cubic-bezier(0.77, 0, 0.175, 1)` — on-screen movement / tab indicators
- `--ease-drawer`: `cubic-bezier(0.32, 0.72, 0, 1)` — sheets and mobile drawers
- `--ease-editorial`: `cubic-bezier(0.22, 1, 0.36, 1)` — editorial reveals and route progress
- `--duration-fast`: `150ms` (button press, hover)
- `--duration-base`: `220ms` (dropdowns, cards, tabs)
- `--duration-slow`: `320ms` (dialogs, drawers)

### State Contract
- **Hover:** Gated behind `@media (hover: hover) and (pointer: fine)` so touch devices never show sticky hover states. Linked cards lift max `2px`.
- **Active:** Instant pointer-down press response (`transform: scale(0.97)` in `100–150ms`).
- **Focus:** `2px solid var(--focus-ring)` with `2px` offset on `:focus-visible`. Never remove focus outlines.
- **Disabled:** `opacity: 0.5`, `cursor: not-allowed`, no hover lift or press scale.
- **Empty:** Explains what is missing and provides one clear recovery link or reset action.
- **Error:** Placed beside the failing control or section, naming the problem and next step.
- **Success:** Confirmed only after the underlying action succeeds; paired with text/icon.
- **Reduced Motion:** Under `@media (prefers-reduced-motion: reduce)`, disable non-essential transforms, auto-playing video, and decorative loops while keeping all content immediately visible and functional.

### Global Loading & Route-Transition Foundation
Inspired by editorial travel and calm productivity transitions (Riva, Quietude, Terrace, Spire), Study in Italy uses a non-blocking, daylight-native loading architecture (`src/components/ui/route-loader.tsx`):
- **Top route progress bar:** Thin (`2.5px`) terracotta-to-gold editorial hairline progress indicator at the top of the viewport during TanStack Router `pending` transitions. Never blocks or obscures visible content.
- **Editorial pending pill (delayed):** Only appears if a navigation takes longer than `350ms` (avoiding flicker on fast local transitions), displaying a calm warm-ivory status indicator with accessible `role="status"` and `aria-live="polite"`.
- **Inline skeletons (`Skeleton`, `SurfaceLoader`):** Warm sand (`#F3F0EA`) shimmer/static blocks matching final layout dimensions to prevent Cumulative Layout Shift (CLS).
- **Reduced motion:** Replaces sweeping bar animation with a static subtle progress fill and disables shimmer movement.

---

## Components

How the shared components are built today. Shapes, shadows and motion values come from **5. Shape & Elevation** and **6. Interaction, Motion & Loading Foundation**; this section records how they are combined.

### Global Hero Card
- `HeroCard`, `HeroMediaLayer` and `HeroPanel` in `src/components/HeroCard.tsx`; secondary routes open with `PageVideoHero`, and each route's photo or video comes from `src/lib/hero-media.ts`, one asset per page.
- Composition: a full-bleed rounded card (`1.5rem`, `1.75rem` from `sm`) with the media layer `absolute inset-0` and `object-cover`, a `.hero-scrim` gradient above it (`data-strength` soft or strong) so the white text meets WCAG AA, and the text and actions on top. Stats or search sit on `HeroPanel`, a white panel at 93% opacity with a backdrop blur.
- Video plays only when reduced motion is not requested; otherwise the poster image is shown. One hero per page.

### Cards
- **Default card** (content, discovery and the flat `CallCard`): `16px` radius, `--surface`, a hairline `--border-subtle` border, `p-5`; on hover it lifts at most `2px` and gains `--shadow-soft`.
- **Dimensional deadline card** (`CallCard` with `dimensional`, used only on `/deadlines`; class `.deadline-card--3d`): elevation is one layered shadow stack with a faint full-edge ring and no border; the status shows as a soft tint washed down from the top of the card in that status's soft token. A separate `::before` layer holds the raised shadow and only its opacity changes. Family:
  - **Closing Soon:** amber tint, warm full ring, strongest resting depth.
  - **Opened:** green tint.
  - **Opening Soon:** blue (`--info-soft`) tint.
  - **TBA:** sand tint.
  - **Ended:** flatter, quieter surface that recedes.
- Every card in a grid row has the same height (`h-full`); deadline grids go from one column to two at `sm` and three at `lg`, with a `16px` gap.

### Status Badges
- `DeadlineStatusBadge` and `StatusBadge` (`src/components/CallCard.tsx`): a `rounded-full` pill with the soft status surface, its semantic border, a dot and the text label (Closing Soon, Opened, Opening Soon, TBA, Ended, Rolling admission). The label and colour come only from `src/lib/deadlines.ts`.

### Decorative 3D Visuals
- CSS 3D scenes, with no WebGL and no added dependencies: `ItalyMap3D` (home hero), `AcademicStill3D` (`/scholarships`), `CampusVignette3D` (`/universities/$slug`), `JourneyStill3D` (`/checklist`) and `CalendarStill3D` (`/deadlines` closing band).
- Each is static, server-rendered markup that is complete on its own (the fallback is the scene itself), sized in `em` from container query units so it scales with its frame, and hidden from assistive technology. Where meaning matters, ordinary caption text says what the scene is (for example, the campus vignette says it is an illustration, not a model of that university).
- Objects carry no words, numerals, dates, codes, stamps or seals, and never imitate a real official document or a real building.
- Placed in existing sections, beside or below text and never over it; side by side only from `xl` (`1280px`) where the text column leaves room, otherwise stacked and width-capped to keep added height small on phones.
- **Decorative 3D elements never hide or replace real information.**

### University Maps and Markers
- **Homepage map (`ItalyMap3D`, decorative):** the outline is Natural Earth geometry in `src/data/geo/italy-outline.ts`; markers are projected with `projectLonLat` from the `lat` and `lng` of each university in `src/data/universities.json`, one marker per city.
- **Interactive map (`/map`, `src/components/ItalyMap.tsx`):** a Leaflet map with OpenStreetMap tiles, loaded only on the client. Markers are pins: terracotta at `26px`, and darker at `34px` with a raised z-index when selected. Each has the title and alt text "`{name}, {city}`", keyboard access and a popup with a details link. Selecting a marker or a list entry selects the same university.
- The list panel groups universities by city with `aria-pressed` "show on map" buttons. Universities without coordinates are listed but not placed. Below `1024px` a List/Map toggle switches views, and the map loads only when asked for.
- **Rules for map work:**
  - Geographical positions come only from verified coordinates in the data; never estimate or invent one.
  - Interactive markers need distinct default, hover, selected and keyboard-focus states, and the selected state must be visible without hover.
  - Map information stays usable on phones: every place on the map is also reachable in the list, and controls keep `44px` touch targets.
  - Decorative 3D treatment never hides markers, labels or the data they point to.

### Spacing, Radius and Responsive Behaviour
- Follow **4. Layout & Responsive Architecture** and **5. Shape & Elevation**: `16px` cards, `9999px` pills and badges, `1.5rem`–`1.75rem` hero cards; `16px` mobile gutters; grids that step up at `sm`, `lg` and `xl`; no horizontal overflow at any listed width.

### Hover, Focus, Touch and Reduced Motion
- **Hover:** only under `@media (hover: hover) and (pointer: fine)`. Pointer tilt (dimensional cards and the decorative scenes) runs only for a mouse with motion allowed, is written straight to one element's `transform` by a single delegated listener (no React state per move), and resets when the pointer leaves.
- **Focus:** the `2px` `--focus-ring` outline on every control; a dimensional card raises its shadow through `:focus-within` without moving.
- **Touch:** the static look only, with no tilt, no sticky hover and no floating motion; tap targets stay comfortable.
- **Reduced motion:** no transforms, tilt or loops, and video falls back to its poster. The one idle motion in the system, the homepage map's slow float, runs only for a fine pointer with motion allowed.

---

## 7. Page Category Guidance

### 1. Public Marketing & Discovery Pages (`/`, `/universities`, `/cities`, `/regions`, `/guides`, `/map`)
- **Mode:** Persuade / Read.
- **Structure:** Single clear hero aligned to the `80rem` container with real Italian photography and an immediate discovery action (search or filter). Never stack two competing heroes on one page.
- **Homepage rule:** Keep a compact upcoming-deadline highlight near the top of the flow; reserve the full interactive countdown panel for `/deadlines`.

### 2. University & Deadline Information Pages (`/universities/$slug`, `/deadlines`, `/subjects`, `/finder`)
- **Mode:** Read / Operate.
- **Structure:** Put filters, live status counts, and sortable/scannable cards in the first viewport. Use `src/lib/deadlines.ts` as the single source of truth for all status badges, urgency ordering, and countdown calculations.
- **University detail:** Pair real campus photography with structured programme requirements (`ProgrammeRequirements`), verified facts (`uni-facts.json`), and explicit "Not published" states where data is `null`.

### 3. Scholarship & Financial Tools (`/scholarships`, `/cost-calculator`, `/eligibility`, `/checklist`)
- **Mode:** Operate / Read (Wise-inspired clarity).
- **Structure:** Use tabular numerals for all EUR figures, ISEE thresholds, and rent estimates. Visually separate official regional agency information from user-entered simulator assumptions. Never promise award approval.

### 4. Student Portal (`/student`, `/login`)
- **Mode:** Operate (Notion + Duolingo-inspired clarity).
- **Structure:** Compact header (no oversized marketing hero pushing the login form below the fold), clear application progress steps, secure document upload checklist (Google Drive backend; Supabase metadata only), and explicit session-checking skeletons.

### 5. CEnT-S Seat Tracker (`/cents-seat-tracker`)
- **Mode:** Operate.
- **Structure:** High-contrast live status strip, explicit official source freshness timestamp, clear session eligibility badges, and transparent opt-in alert controls.

### 6. Admin Dashboard (`/admin`, `/visitors`)
- **Mode:** Operate (Linear-inspired density in daylight).
- **Structure:** Dense, scannable tables with 1px structural dividers, explicit role/authorization indicators, clear destructive-action confirmations, and fast filterable queues for outbox, portal accounts, and CMS updates.

---

## 8. Verification Standard
Every foundation or page task must verify:
1. Unit tests (`npm test`), TypeScript (`npx tsc --noEmit`), ESLint (`npm run lint`), and production build (`npm run build`).
2. Real browser inspection at `390px` mobile, `768px` tablet, and `1440px` desktop (plus `360px` / `1920px` on full page redesigns).
3. Zero horizontal overflow, visible keyboard focus, WCAG AA contrast, and `prefers-reduced-motion` compliance.
