# TASK 10B.2 — Student Portal Redesign Report

**Branch:** `recovery/task-10-student-portal-experience` (branched from `recovery/task-10-student-portal-recovery` at `d6f74fd`)  
**Scope:** Authenticated `/student` Student Portal experience only (`src/routes/student.tsx` + `src/components/student-portal/*`)  
**Status:** Complete — frontend workspace redesigned, verified with real local session authentication and 5-viewport Playwright checks, full regression suite (`tsc`, `lint`, `vitest`, `vite build`) passing.

---

## 1. Architecture & Files Changed

Replaced the 2,859-line monolithic `src/routes/student.tsx` with a modular, warm ivory (`#FAF9F6`) Spire-inspired workspace backed strictly by existing authenticated APIs and `StudentStore`:

- [src/routes/student.tsx](file:///c:/Users/Asus/Music/study-in-italy-edu/src/routes/student.tsx):
  - **Session Boot & Guard:** Fetches `/api/portal/me` (`credentials: "include"`), redirects unauthenticated or non-student sessions to `/login`, and initializes state via `normalizeStudentRecord(data.data)`.
  - **Welcome Header:** Displays student ID (`student.id`), account stage (`student.currentStage`), intake year (`student.targetYear`), dynamic next-step prompt, `Browse Universities` link, and `Sign Out` (`POST /api/portal/logout`).
  - **Accessible Tab Navigation:** `Overview`, `My Applications`, `Saved Universities`, `Documents`, `Deadlines`, `Profile`.
  - **Spire Progress Overview:** 4 real-data cards (`Saved Universities`, `Applications Tracked`, `Checklist Completed`, `Remaining Items`) computed strictly from persisted `selectedUniversities`, `universityCredentials`, and `documentsChecklist`.
  - **Overview Feeds:** `Deadlines for Your Universities` (filtered against `resolveCanonicalUniversitySlug()` + `classifyDeadline()` + `daysLeft()`), `Recent Activity` (persisted `student.activityLogs` only), optional `Advisor Note` (`student.nextStepMessage`), and `Planning Resources` links.
  - **Optimistic Update + Rollback:** `persistStudentUpdate()` snapshots `previous = student`, invokes `StudentStore.saveStudentSelf(next)`, and checks `if (!res.ok || !res.student)` to restore `previous` and show the server error message.
- [src/components/student-portal/PortalApplicationsSection.tsx](file:///c:/Users/Asus/Music/study-in-italy-edu/src/components/student-portal/PortalApplicationsSection.tsx):
  - **`applications` mode:** Add-application form validating university (`#portal-add-uni`) and degree/programme (`#portal-add-subject`) against `universities.ts` + `bySlug`, plus Spire application cards with status selector, deadline/notes editing, official portal link, `/universities/$slug` dossier link, and Remove action.
  - **`saved` mode:** Terrace-inspired Saved Universities cards with `getUniversityImage(item.slug).campusImage`, city/region, `getLiveUniversityFee()`, dossier link, and Remove action.
- [src/components/student-portal/PortalDocumentsSection.tsx](file:///c:/Users/Asus/Music/study-in-italy-edu/src/components/student-portal/PortalDocumentsSection.tsx):
  - Category filters (`all`, `identity`, `academic`, `language`, `visa`), explicit amber notice clarifying that in-platform binary storage is not yet configured, honest status badges (`Pending`, `External Link Submitted`, `Staff Verified`), and Google Drive share-link + notes inputs.
- [src/components/student-portal/PortalProfileSection.tsx](file:///c:/Users/Asus/Music/study-in-italy-edu/src/components/student-portal/PortalProfileSection.tsx):
  - Personal & Academic Details form (`name`, `phone`, `degreeLevel`, `targetYear`, `notes`), Account & Session summary, and Change Password form (`POST /api/portal/student/change-password`).

No backend files (`src/lib/portal-api.ts`, `src/lib/student-store.ts`), database schemas, migrations, or unrelated routes were modified.

---

## 2. Real Authenticated Playwright Verification

Executed against a local Vite dev server with `ENABLE_DEMO_PORTAL_SEED=true` and an ephemeral `DEMO_STUDENT_PASSWORD` environment variable (not stored in the repository):

- **Unauthenticated Guard:** Navigating to `/student` without a session cookie redirected to `/login` (`http://localhost:3000/login`).
- **Real Login Flow:** Signing in at `/login` with `EB-2026-001` established a real `HttpOnly` `eb_portal_session` cookie and loaded `/student` (`Welcome, Tanvir Ahmed`).
- **5-Viewport Responsive & Reduced-Motion Checks (0 horizontal overflow on all):**
  - `1440×900` (`scrollWidth: 1440`, `clientWidth: 1440`, `hasOverflow: false`)
  - `1440×900` full-page (`hasOverflow: false`)
  - `768×1024` tablet (`scrollWidth: 768`, `clientWidth: 768`, `hasOverflow: false`)
  - `390×844` mobile (`scrollWidth: 390`, `clientWidth: 390`, `hasOverflow: false`)
  - `360×800` compact mobile (`scrollWidth: 360`, `clientWidth: 360`, `hasOverflow: false`)
  - `1440×900` `prefers-reduced-motion: reduce` (`hasOverflow: false`)
- **Zero PII in `localStorage`:** `localStorageKeys` was `[]` (`eb_paid_students_v2` absent).
- **Documents Honesty:** Amber binary-storage notice visible; saving an external link never fabricates `Verified` or binary upload state.
- **Error Rollback Verification:** Intercepting `POST /api/portal/student/update` with HTTP `500` (`{"ok": false, "error": "Simulated 500 failure"}`) restored `previous` state, displayed `"Simulated 500 failure"`, and preserved `"Tanvir Ahmed"` across reload.
- **Sign Out:** Clicking `Sign Out` called `POST /api/portal/logout` and redirected to `/login`.

### Screenshots
- Before (Task 10B.1):
  - `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task10b1\student-auth-desktop.png`
  - `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task10b1\student-auth-mobile.png`
- After (Task 10B.2):
  - `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task10b2\student-desktop-1440.png`
  - `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task10b2\student-desktop-1440-full.png`
  - `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task10b2\student-tablet-768.png`
  - `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task10b2\student-mobile-390.png`
  - `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task10b2\student-mobile-360.png`
  - `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task10b2\student-reduced-motion.png`

---

## 3. Out-of-Scope Backend / Seed Findings Observed

Per Task 10B.2 rules, `src/lib/portal-api.ts` was not modified. Two pre-existing backend/seed issues were observed during live local E2E testing and are documented for follow-up:

1. **Demo Seed Slug Mismatch (`createDemoStudentData` in `src/lib/portal-api.ts`):** The seeded demo student `EB-2026-001` includes `slug: "politecnico-di-milano"` in `selectedUniversities` / `universityCredentials`, whereas `universities.json` uses `"polimi"`. When `EB-2026-001` submits `POST /api/portal/student/update`, `extractAndValidateStudentUpdates()` rejects the payload with HTTP 400 `"Invalid university slug: politecnico-di-milano"`.
2. **Checklist Field Name Mismatch (`scalarKeys` in `src/lib/portal-api.ts`):** `extractAndValidateStudentUpdates()` whitelists `"documents"` in `scalarKeys`, whereas `PaidStudent` in `src/lib/student-store.ts` types the array as `documentsChecklist`.

---

## 4. Sequential Regression Suite Results

Executed sequentially after final edits with dev server stopped:

- `npx tsc --noEmit` — **PASS** (exit code `0`)
- `npm run lint` — **PASS** (`0` errors, `8` pre-existing warnings in unrelated files)
- `npm test` — **PASS** (`30` test files, `325/325` tests passed)
- `npm run build` — **PASS** (Vite client + Nitro SSR build succeeded)
