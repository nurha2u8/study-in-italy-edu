# TASK 10B.3 — Student Portal Persistence Integration & Regression Report

**Branch:** `recovery/task-10-student-portal-experience` (continuing from `59e730c`)  
**Scope:** Demo seed canonical slug alignment, `documentsChecklist` single-field alignment, external URL status semantics, and end-to-end persistence verification.  
**Status:** Complete — all mismatches resolved, authenticated E2E persistence verified, regression suite (`tsc`, `lint`, `vitest`, `vite build`) passing.

---

## 1. Demo Seed Canonical University Slugs

Investigated `createDemoStudentData()` in [src/lib/portal-api.ts](file:///c:/Users/Asus/Music/study-in-italy-edu/src/lib/portal-api.ts) against `src/data/universities.json`:

| Previous Demo Seed Slug | Canonical `universities.json` Slug | University Name |
|---|---|---|
| `politecnico-di-milano` | `polimi` | Politecnico di Milano |
| `university-of-padova` | `padova` | University of Padua |
| `sapienza-university-of-rome` | `sapienza` | Sapienza University of Rome |

- Updated both `selectedUniversities` and `universityCredentials[0].universitySlug` in `createDemoStudentData()` to use `"polimi"`, `"padova"`, and `"sapienza"`.
- Verified demo seeding remains gated behind `isDemoSeedingAllowed(env)` (`ENABLE_DEMO_PORTAL_SEED === "true"` with explicit `DEMO_ADMIN_PASSWORD` / `DEMO_STUDENT_PASSWORD`).

---

## 2. Document Checklist Field Alignment & URL Status Semantics

Traced the complete checklist pipeline:

`PortalDocumentsSection` → `student.tsx` (`handleSubmitExternalLink`) → `persistStudentUpdate()` → `StudentStore.saveStudentSelf()` → `POST /api/portal/student/update` → `extractAndValidateStudentUpdates()` → D1 / `memStudents` → `GET /api/portal/me`

- **Single Canonical Field (`documentsChecklist`):** Removed `"documents"` from `scalarKeys` inside `extractAndValidateStudentUpdates()` in [src/lib/portal-api.ts](file:///c:/Users/Asus/Music/study-in-italy-edu/src/lib/portal-api.ts) so all checklist updates pass through the validated `documentsChecklist` handler (which rejects non-arrays, missing `id`s, new `dataUrl` base64 payloads, and student self-promotion to `Verified`).
- **External URL Status Semantics:** Updated `handleSubmitExternalLink` in [src/routes/student.tsx](file:///c:/Users/Asus/Music/study-in-italy-edu/src/routes/student.tsx) and badge rendering in [src/components/student-portal/PortalDocumentsSection.tsx](file:///c:/Users/Asus/Music/study-in-italy-edu/src/components/student-portal/PortalDocumentsSection.tsx) so attaching an external Google Drive URL preserves `status: "Pending"` (never auto-promoting to `Submitted` or `Verified`) while displaying an `"External Link Provided"` indicator alongside the amber limitation notice (`Secure In-Platform File Storage Not Yet Configured`).

---

## 3. Database vs In-Memory Persistence Distinction

- **Unit & Integration Tests (`src/lib/portal-api.test.ts`):** Verify both mock D1 (`mockDb` executing `UPDATE portal_students ...` / `SELECT * FROM portal_students`) and `memStudents` in-memory paths.
- **Local Playwright E2E Verification (`http://localhost:3000`):** Vite dev mode ran without a live Cloudflare D1 binding (`db === null`), so `/api/portal/student/update` and `/api/portal/me` exercised the **server-side in-memory `memStudents` store** (not durable D1). All `POST /api/portal/student/update` requests were real server calls using an `HttpOnly` `eb_portal_session` cookie; only the intentional failure-rollback test (`Simulated 500 failure`) mocked an HTTP `500` response.

---

## 4. End-to-End Playwright Verification Results

Verified against local Vite dev server (`ENABLE_DEMO_PORTAL_SEED=true` with ephemeral `DEMO_STUDENT_PASSWORD`):

- **Unauthenticated Guard & Login:** `/student` without session redirected to `/login`; login as `EB-2026-001` loaded `/student` (`Welcome, Tanvir Ahmed`).
- **Application Persistence (Real Server):** Added `University of Bologna` (`Advanced Automotive Engineering`), updated status to `Pre-enrolled`, reloaded `/student` → persisted (`Pre-enrolled`), then removed cleanly.
- **Checklist Persistence (Real Server):** Submitted `https://drive.google.com/file/d/10b3-e2e/view`, reloaded `/student` → `driveUrl` persisted, badge displayed `External Link Provided`, `Staff Verified` was `false`, and the binary storage limitation notice was visible.
- **Saved Universities Persistence (Server-Persistent):** `selectedUniversities` persisted across reload on the server (`savedCountBefore: 4` → `savedCountAfter: 3` after removal), with `localStorageKeys: []` (zero PII in `localStorage`).
- **Profile Update Persistence (Real Server):** Saved profile note `"E2E verified profile note 10B.3"` and verified persistence across reload.
- **Failed-Save Rollback (Mocked 500):** Intercepted `POST /api/portal/student/update` with HTTP `500` (`{"ok": false, "error": "Simulated 500 failure"}`) → UI displayed `"Simulated 500 failure"`, rolled back state, and preserved `"Welcome, Tanvir Ahmed"` after reload.
- **Logout & Session Denial:** `Sign Out` called `POST /api/portal/logout` and redirected to `/login`; revisiting `/student` redirected back to `/login`.

### Screenshots (0 Horizontal Overflow)
- `1440×900` (`scrollWidth: 1440`, `clientWidth: 1440`, `hasOverflow: false`): `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task10b3\student-desktop-1440.png`
- `390×844` (`scrollWidth: 390`, `clientWidth: 390`, `hasOverflow: false`): `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task10b3\student-mobile-390.png`

---

## 5. Regression Tests & Sequential Verification Suite

Added `Task 10B.3 Demo Seed Canonical Slugs & Checklist Persistence Regressions` to [src/lib/portal-api.test.ts](file:///c:/Users/Asus/Music/study-in-italy-edu/src/lib/portal-api.test.ts).

Sequential checks executed after all edits:
- `npx tsc --noEmit` — **PASS** (`0` errors)
- `npm run lint` — **PASS** (`0` errors, `8` pre-existing warnings in unrelated files)
- `npm test` — **PASS** (`30` test files, `326/326` tests passed)
- `npm run build` — **PASS** (Vite client + Nitro SSR build succeeded)

### Remaining Limitations
- In-platform binary document upload (R2/S3) is not configured; students attach external cloud URLs for counselor reference only.
- Live Cloudflare D1 runtime persistence requires deployment/preview with the D1 binding attached (verified in unit tests via mock D1).
