# Euro-Bangla design system

## Product direction
A calm, credible study-in-Italy service for Bangladeshi students. Lead with a clear next step, readable admissions information, and real Italian campus photography. Preserve existing routes, CMS content, business logic, and source attribution.

## Color
- Canvas: warm white `#FAF9F6` (`--background`); primary surface: `#FFFFFF` (`--surface`); subtle sand surface: `#F3F0EA` (`--surface-subtle`).
- Main text: `#111827` (`--foreground`); secondary text: `#4B5563` (`--muted-foreground`); subtle caption text: `#6B7280` (`--subtle-foreground`).
- Primary action and editorial accent: terracotta `#D96B27` (`--primary`), hover `#C25A1B` (`--primary-hover`).
- Positive status: emerald `#10B981` (`--status-open`); closing soon: amber `#D97706` (`--status-soon`); closed: `#6B7280` (`--status-closed`); secondary editorial accent: gold `#C89B3C` (`--gold`).
- Borders: hairline `#E5E7EB` (`--border`) and `rgba(17, 24, 39, 0.08)` (`--border-subtle`).
- Elevation: restrained `--shadow-xs`, `--shadow-soft`, and `--shadow-elevated`.
- Pair status colors with words or icons. Check contrast on every new combination (minimum WCAG AA 4.5:1 for body text).

## Tokens & Motion
- Typography: `Plus Jakarta Sans` (`--font-display`) for headings; `Inter` (`--font-sans`) for body copy and controls; `.tabular-nums` for dates, fees, and countdowns.
- Radii: `--radius: 0.9rem` (`--radius-sm` through `--radius-2xl`).
- Motion: `--duration-fast: 150ms`, `--duration-base: 220ms`, `--duration-slow: 320ms`, `--ease-editorial: cubic-bezier(0.22, 1, 0.36, 1)`.
- Legacy utility classes (`.luxury-glass-card`, `.luxury-nav-pill`) are harmonized to crisp, flat-editorial warm surfaces with hairline borders and zero heavy backdrop blur.

## Typography and hierarchy
- Plus Jakarta Sans for headings; Inter for body copy and controls.
- One clear page title, concise supporting copy, then the primary action.
- Hero type scales fluidly; readable body copy begins at 16px.
- Keep paragraphs around 60–70 characters wide and avoid long uppercase text.
- Eyebrows may use small, spaced uppercase text; ordinary labels use sentence case.

## Layout
- Follow the existing max-width containers and spacing rhythm.
- Give major sections deliberate vertical space, with compact related information.
- Prefer editorial rows, simple dividers, and meaningful grouping over repeated cards.
- Use cards for distinct interactive objects such as university results.
- Use approximately 0.9rem corners on controls and ordinary surfaces.
- Photography should support the page subject and retain readable text overlays.
- Avoid glass panels, decorative blobs, 3D surfaces, and competing gradients.

## Controls and discovery
- Touch targets are at least 44px in both dimensions where practical.
- Primary actions use clear verbs; secondary actions have lower visual emphasis.
- Preserve visible keyboard focus, semantic labels, and native interaction behavior.
- Search and filters must retain their existing query, bookmark, and navigation behavior.
- Loading, empty, and error states explain what happened and provide a useful next step.
- Mobile navigation and filter panels must remain usable without horizontal scrolling.

## Motion
- Motion communicates an interaction or state change; it does not decorate content.
- Prefer short opacity or transform transitions and a subtle pointer-only hover lift.
- Essential content is visible before JavaScript animation starts.
- Respect prefers-reduced-motion; remove travel, tilt, looping effects, and autoplay where supported.
- Do not add scroll scrubbing, springy cards, or staggered entrance delays to ordinary content.

## Information integrity
- Preserve verified facts, official source links, dates, and scope notes.
- Never invent admissions availability, scholarships, testimonials, or live activity.
- Deadline status and ordering remain owned by src/lib/deadlines.ts.
- Keep unpublished or unknown requirements explicitly unknown.
- Preserve authentication, roles, shared validation, and server-only credentials.

## Review standard
- Check 360, 390, 430, 768, 1024, 1440, and 1920px widths and reduced motion.
- Verify keyboard access, focus visibility, readable type, touch targets, and overflow.
- Run lint, tests, TypeScript, and the production build after implementation.
- Record limitations honestly, including unavailable integrations and untested authenticated flows.
