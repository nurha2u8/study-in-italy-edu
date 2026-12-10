# Phase 01 Implementation Plan & Recommendations

## Phase 01 Scope (Current)
**Goal**: Repository audit, design reference study, design foundation, asset inventory. **NO page redesigns.**

### Completed in Phase 01
- [x] Repository structure audit
- [x] Dependency and config analysis
- [x] Core logic identification (deadlines, CMS, agent router)
- [x] Existing features documentation
- [x] Design reference analysis (4 websites)
- [x] Asset inventory & mapping
- [x] Design system documentation
- [x] Animation architecture recommendations
- [x] Baseline test/build verification

## Phase 02: Global Navigation & Footer
**Timeline**: Next phase
**Dependencies**: Design system tokens from Phase 01

### Tasks
1. Redesign header/nav using design system tokens (colors, typography, spacing)
2. Implement new mega menu with editorial card layout (inspired by Terrace)
3. Redesign footer with consistent token usage
4. Mobile bottom tab bar refinement
5. Test across breakpoints: 360, 390, 430, 768, 1024, 1440, 1920px

### Design References Applied
- **Terrace**: Premium editorial card layouts for mega menu columns
- **Quietude**: Calm visual hierarchy, spacious layout
- **Riva**: Editorial storytelling rhythm in section transitions

## Phase 03: Homepage
**Timeline**: After Phase 02
**Dependencies**: Navigation, design system

### Tasks
1. Hero section: Cinematic video/image reveal (Riva inspiration)
2. Trust metrics strip: Refined typography, spacing
3. University showcase: Editorial photo cards (Terrace)
3. Deadline countdown: Consistent status indicators
4. Tools bento grid: Motion StaggerContainer
5. Why Italy / Student Life: Split editorial sections (Riva)
5. DSU banner: Photography-led (Terrace)
6. PhD section: Structured info cards (Spire)
7. Consultation CTA: Cinematic image with gradient (Riva)
8. Guides showcase: Card grid with status badges
9. Footer: Consistent with Phase 02

### Design References Applied
- **Riva**: Hero cinematic reveal, editorial split sections, scroll rhythm
- **Terrace**: Photo cards, refined content hierarchy
- **Quietude**: Generous whitespace, calm hierarchy
- **Spire**: Structured PhD info cards

## Phase 04: Deadlines Page
**Timeline**: After Phase 03
**Dependencies**: Navigation, design system, `src/lib/deadlines.ts` logic preserved

### Tasks
1. Header: Cinematic gradient with stats tiles (current design is strong)
2. Filter panel: Refined form controls, consistent spacing
3. Category tabs: Status indicator styles from design system
4. Call cards: `CallCard` component refinement
5. Grouped by university view: Editorial card layout
6. Empty/error states: Helpful guidance
7. Respect `prefers-reduced-motion`

### Design References Applied
- **Terrace**: Filterable content presentation, clear hierarchy
- **Spire**: Structured information, useful status indicators
- **Quietude**: Minimal visual noise in dense data views

## Phase 05: University Directory
**Timeline**: After Phase 04

### Tasks
1. Grid/List toggle
2. Filter sidebar (region, city, degree, fee)
3. UniversityPhotoCard refinement
4. Search integration

### Design References Applied
- **Terrace**: Premium editorial card layouts, photography-led

## Phase 06: University Details
**Timeline**: After Phase 05

### Tasks
1. Hero: Campus imagery with editorial overlay
2. Programmes: Accordion/collapsible sections
3. Requirements: Shared `Requirements` component
4. Student life: uni-facts.json + city-life.json integration
5. Map integration

### Design References Applied
- **Riva**: Immersive visual journey, cinematic compositions
- **Terrace**: Photography-led, refined content hierarchy

## Phase 07: Scholarships & DSU
**Timeline**: After Phase 06

### Tasks
1. Regional DSU agency cards
2. Eligibility calculator integration
3. Application timeline visualization

### Design References Applied
- **Spire**: Progress visualization, structured information
- **Terrace**: Clear content presentation

## Phase 08: CEnT-S Tracker
**Timeline**: After Phase 07

### Tasks
1. Seat availability dashboard
2. WhatsApp alert configuration UI
3. Real-time status indicators

### Design References Applied
- **Spire**: Student productivity interfaces, progress visualization, task management
- **Quietude**: Calm, status-focused UI

## Phase 09: Student Portal
**Timeline**: After Phase 08

### Tasks
1. Dashboard layout
2. Saved universities
3. Application tracking
4. Document checklist

### Design References Applied
- **Spire**: Dashboard organization, progress visualization
- **Quietude**: Calm, focused workspace

## Phase 10: Student Guides & Italy Lifestyle
**Timeline**: After Phase 09

### Tasks
1. Guide article layout (editorial)
2. City/region pages with lifestyle imagery
3. Blog index & article template

### Design References Applied
- **Riva**: Editorial storytelling, immersive visual journeys
- **Quietude**: Readable typography, spacious layouts

## Phase 11: Blog, Cities & Regions
**Timeline**: After Phase 10

## Phase 12: Calculators & Student Tools
**Timeline**: After Phase 11

## Phase 13: Consultation & Forms
**Timeline**: After Phase 12

## Phase 14: Admin Dashboard
**Timeline**: After Phase 13

## Phase 15: Authentication & Error Pages
**Timeline**: After Phase 14

## Phase 16: Global QA & Performance
**Timeline**: Final phase

---

## Cross-Cutting Principles (All Phases)
1. **Use design system tokens** from `DESIGN-SYSTEM.md`
2. **Reuse motion primitives** from `ANIMATION-ARCHITECTURE.md`
3. **Map assets** from `ASSET-MAPPING.md`
4. **Preserve business logic** — never rewrite `deadlines.ts`, `cms-store.ts`, auth, API
5. **Test at every phase** — `npm run lint`, `npm run test`, `npm run build`
6. **Respect `prefers-reduced-motion`**
7. **Document changes** in phase report

## Recommended Starting Point for Phase 02
1. Update `src/styles.css` with finalized design tokens
2. Create shared component primitives: `Container`, `SectionHeading`, `EditorialImage`, `PrimaryButton`, `StatusIndicator`
3. Refactor `src/routes/__root.tsx` header/footer using new components
4. Add responsive tests for navigation
5. Run baseline checks
