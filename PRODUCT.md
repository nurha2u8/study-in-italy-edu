# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- International students, including students from Bangladesh, researching higher education in Italy.
- Students using an authenticated portal to review their application information and document workflow.
- Authorized staff who manage student support and application records.

These audiences are derived from the repository routes, forms, and student/admin portal code.

## Product Purpose

Study in Italy brings university discovery, admissions information, deadlines, scholarship guidance, cost tools, and student support into one web service. Students can compare destinations and move from public guidance into an authenticated application workspace.

## Capabilities and Constraints

- Public routes cover universities, courses, admissions deadlines, scholarships, costs, cities, and guides.
- The authenticated area has separate student and staff workflows.
- Verified and time-sensitive facts must retain their source and scope. Unknown admissions requirements remain unpublished rather than guessed.
- Student document files belong in the owner's private Google Drive. Supabase stores document metadata and workflow state only. Google OAuth refresh tokens remain server-side secrets.
- WhatsApp is limited to generic staff notifications. It must not carry student details, document contents, attachments, or Drive links.
- Study and WACRM keep separate databases and communicate through the authenticated HTTPS notification API.
- The public site must not expose service credentials or weaken student, staff, or role boundaries for visual convenience.

## Evidence on Hand

- The repository contains university, requirements, programme-requirements, city, and guide datasets under `src/data/`.
- Route and component code implements public discovery, deadline, scholarship, calculator, guide, login, student, and admin surfaces.
- The brand name and logo are provided in `src/data/brand.ts` and `src/assets/`.
- The repository includes Italian campus and student-life images under `public/media/` and university images under `public/images/universities/`.
- Market leadership, outcome rates, testimonials, and unsupported application statistics are not established by these assets and must not be invented.

## Product Principles

- Preserve the source, date, and scope of admissions information.
- Keep next steps practical and understandable for international applicants.
- Keep student records and documents within their authorized systems.
- Keep public discovery useful without implying unverified availability.

## Accessibility & Inclusion

The web experience must work with keyboard navigation, assistive technology, reduced motion, and narrow mobile viewports. Use clear English labels and preserve the existing semantic route and form behavior.
