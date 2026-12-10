# Repository Audit - Phase 01

## 1. Structure
- `src/`: Core application (components, data, integrations, lib, routes).
- `supabase/`: Likely contains database migrations/config.
- `public/`: Static assets (logo, favicon).
- `design-reference-assets/`: Project-specific images/videos.

## 2. Technical Stack
- Framework: TanStack Start (TypeScript, Vite).
- UI: Tailwind CSS, Radix UI, Motion (formerly framer-motion).
- Data: Supabase, Drizzle ORM (Kit present).
- State/Router: TanStack Router, TanStack Query.
- Styling: Custom styles (`src/styles.css`) + Tailwind config.

## 3. Notable Observations
- Shared logic (deadlines, CMS, agents) is well-structured in `src/lib`.
- UI uses `components/motion` for animation primitives.
- Project uses `cms-store.ts` for managing site content via CMS calls.
- Some logic (deadlines) is heavily unit-tested.
- The repository is connected to Lovable (see `.lovable/` and `AGENTS.md`).

## 4. Risks & Findings
- **Integration Risks**: Future phases involving external integration (WhatsApp, external university calendars) depend on APIs not currently verified in Phase 01.
- **Data Integrity**: Deadline logic is centralized and tested; UI must strictly follow `src/lib/deadlines.ts`.
- **Generated Code**: Several files (like `routeTree.gen.ts`) are generated; they must not be edited by hand.
- **Asset Handling**: Several confirmed image assets are available for use in future redesign phases, mapped in `ASSET-MAPPING.md`.
