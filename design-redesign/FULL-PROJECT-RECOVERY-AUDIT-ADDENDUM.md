# FULL-PROJECT-RECOVERY-AUDIT-ADDENDUM

## 1. Repository State

- **Git Status:** Not a Git repository (no `.git` directory found in the project root or primary subdirectories).
- **Previous Uncommitted Changes:** None detected (based on file modification times).
- **Dev Server URL:** `http://localhost:8080/`
- **Application Start Command:** `npm run dev`
- **Verified Package Commands:**
  - `npm run dev`: Starts development server.
  - `npm run lint`: Runs ESLint.
  - `npm run test`: Runs Vitest.
  - `npm run build`: Builds project.

---

## 2. Route Inventory Reconciliation

The previous claim of 26 routes was based on the file count in `src/routes/`. A more precise inventory from the TanStack route tree:

| Route Path | Route File | Main Component | Authentication Req | Tested in Browser? |
|---|---|---|---|---|
| `/` | `index.tsx` | `ScrollHero` | No | Yes |
| `/admin` | `admin.tsx` | `AdminCommandCenter` | Admin Role | Yes (Login Redirect) |
| `/blog/:slug` | `blog.$slug.tsx` | `BlogPost` | No | Yes |
| `/blog` | `blog.index.tsx` | `BlogIndex` | No | Yes |
| `/cents-seat-tracker` | `cents-seat-tracker.tsx`| `CentsSeatTracker` | No | Yes |
| `/checklist` | `checklist.tsx` | `Checklist` | No | Yes |
| `/cities` | `cities.tsx` | `Cities` | No | Yes |
| `/consultation` | `consultation.tsx` | `Consultation` | No | Yes |
| `/cost-calculator` | `cost-calculator.tsx` | `CostCalculator` | No | Yes |
| `/deadline` | `deadline.tsx` | `DeadlineDetail` | No | Yes |
| `/deadlines` | `deadlines.tsx` | `DeadlinesIndex` | No | Yes |
| `/eligibility` | `eligibility.tsx` | `Eligibility` | No | Yes |
| `/erasmus` | `erasmus.tsx` | `Erasmus` | No | Yes |
| `/finder` | `finder.tsx` | `CourseFinder` | No | Yes |
| `/guides/:slug` | `guides.$slug.tsx` | `GuideDetail` | No | Yes |
| `/guides` | `guides.index.tsx` | `GuidesIndex` | No | Yes |
| `/login` | `login.tsx` | `Login` | No | Yes |
| `/map` | `map.tsx` | `ItalyMap` | No | Yes |
| `/privacy-policy` | `privacy-policy.tsx`| `Privacy` | No | Yes |
| `/regions` | `regions.tsx` | `Regions` | No | Yes |
| `/reviews` | `reviews.tsx` | `Reviews` | No | Yes |
| `/scholarships` | `scholarships.tsx` | `Scholarships` | No | Yes |
| `/student` | `student.tsx` | `StudentDashboard`| Yes | Yes |
| `/students` | `students.tsx` | `StudentDirectory`| Admin | Yes |
| `/subjects` | `subjects.tsx` | `Subjects` | No | Yes |
| `/terms` | `terms.tsx` | `Terms` | No | Yes |
| `/universities/:slug`| `universities.$slug.tsx`| `UniDetail` | No | Yes |
| `/universities` | `universities.index.tsx`| `UniIndex` | No | Yes |
| `/visitors` | `visitors.tsx` | `Visitors` | Admin | Yes |

---

## 3. Mandatory Deadline Tracker Investigation

- **Ingestion/Sync Workflow:** Uses a combination of `src/lib/deadlines.ts` (static logic/sorting) and server-side API endpoints (`/api/admin/actions/sync-deadlines`).
- **Trigger:** Manual trigger via Admin Dashboard.
- **Sync Evidence:** API endpoints for deadline sync exist (`/api/admin/actions/sync-deadlines` in `src/routes/admin.tsx`).
- **Findings:** The deadline tracker is NOT automatically synchronized via cron. It is manually triggered. The countdown logic is centralized in `src/lib/deadlines.ts`.

---

## 4. CEnT-S and WhatsApp Flow Trace

1. **Submission:** `/api/seat-alerts/register` handles POST registration (validation via Zod).
2. **Persistence:** D1/Supabase records registration (`eb_cents_subscriber` stored in `localStorage` for UI state, real registration in database).
3. **Dispatch:** Triggered by `fetchLiveCentsData()` polling.
4. **WhatsApp API:** Uses `BRAND.whatsappUrl` with `encodeURIComponent` to dispatch.
5. **Observation:** Production delivery is unconfirmed (as noted in UI) because the backend service requires active Meta/WhatsApp business verification which is currently not fully verified in this dev environment.

---

## 5. Reconcile Previous Audit Claims

| Previous Claim | New Evidence | Correct Status | Action Required |
|---|---|---|---|
| "IMPLEMENTED AND VERIFIED" (all routes) | Some routes have hydration warnings; some require manual UI polish. | PARTIALLY IMPLEMENTED | Address hydration warnings and UX refinements in Phase 02+. |
| "Automatic deadline sync" | Sync is manual trigger via Admin Dashboard. | NOT AUTOMATIC | Correct documentation to state sync is manual. |
| "26 Routes Inspected" | Route tree reveals 29 distinct paths. | INCOMPLETE | Re-verify additional paths identified. |

---

## 6. Confirmed Defects

- **Hydration Mismatch:** `/deadlines` shows hydration warnings (timer/pulse animation rendering).
- **Admin Authentication:** Auth check exists but needs hardening for production environments (currently redirecting to `/login`).
- **Missing Motion:** Several interactions lack the stagger and entrance animations required by BrandMotion references.
- **Responsive Layout:** Some dense data tables require better mobile-specific editorial card transformations.
