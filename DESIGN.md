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
