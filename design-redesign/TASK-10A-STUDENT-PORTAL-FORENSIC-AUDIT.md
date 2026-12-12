# TASK 10A — Student Portal Forensic Audit & Product Recovery

**Date:** 2026-12-10
**Branch:** `recovery/task-10-student-portal-audit` (branched from `recovery/task-09-cents-experience`, commit `5027ad2`)
**Mode:** READ-ONLY Forensic Audit

---

## 1. Git & Repository State

- **Branch:** `recovery/task-10-student-portal-audit`.
- **Verified Commit History:** `5027ad2` (Task 09C), `ba733e2` (Task 09B.2), `5e20019` (Task 09B), `2ac5a41` (Task 08B) all present.
- **Working Tree:** Clean aside from preserved untracked audit reports in `design-redesign/`.

---

## 2. Route & Component Inventory

- **Private Student Portal:** `/student` → `src/routes/student.tsx` (2,894 lines, monolithic single-file route component).
- **Alias Redirect:** `/students` → `src/routes/students.tsx:1-8` (`beforeLoad` throws `redirect({ to: "/student" })`).
- **Login Gateway:** `/login` → `src/routes/login.tsx` (`ssr: false`, calls `GET /api/portal/me` and `POST /api/auth/login`).
- **Admin Student Management (Separate):** `src/routes/admin.tsx` + `src/components/admin/AdminAccountsAndPortalModule.tsx` + `/api/portal/admin/students/*`.
- **Shared Store & API:** `src/lib/student-store.ts` (`StudentStore`, `DEFAULT_DOCUMENT_CHECKLIST`, `normalizeStudentRecord`), `src/lib/portal-api.ts` (`handlePortalApiRequest`), `src/lib/checklist.functions.ts` + `src/routes/checklist.tsx` (separate public timeline checklist).

---

## 3. Actual Student Portal Modules (`src/routes/student.tsx:1047-1072`)

8 tabs defined in `activeTabItems`:
1. `overview` — Progress ring, next step, quick action cards (`1022`), activity summary.
2. `university-select` (`Applications & Shortlist`) — Add/remove university + programme (`selectedUniversities`), creates `universityCredentials` entry.
3. `documents` (`Document Vault`) — Checklist items (`documentsChecklist`), file picker (`<=300KB` base64 `dataUrl` or filename-only), Drive URL, notes.
4. `deadlines` (`Live Deadlines`) — Fetches `/api/deadlines` (`line 120`) and matches against student shortlist.
5. `visa` (`CIMEA & Visa`) — CIMEA request status/receipt + 5-item visa checklist toggles (`cimeaDov`, `universitaly`, `bankSolvency`, `vfsAppointment`, `dsuScholarship`) + notes.
6. `credentials` (`Portal Vault`) — `universityCredentials` list.
7. `profile` (`Profile & Gmail`) — Academic/passport/profile details + password change (`/api/portal/student/change-password`).
8. `budget` (`Budget & Logs`) — `expenseBudget` / `savedExpenseBudget`, payment receipts, `activityLogs`.

---

## 4. Student Data Architecture

- **Primary Flow:** Browser (`/student`) → `GET /api/portal/me` (`portal-api.ts:896-951`) → D1 `portal_students` (`WHERE id = session.id`) or in-memory `memStudents` fallback (`line 913`) → `normalizeStudentRecord` → React state.
- **Mutation Flow:** UI action → `persistStudentUpdate()` (`student.tsx:315-335`) → `StudentStore.saveStudentSelf()` (`student-store.ts:934-961`) → **writes full student record to `localStorage` (`eb_paid_students_v2`)** (`line 944`) → `POST /api/portal/student/update` (`portal-api.ts:1254-1360`).
- **Confirmed Architectural Defects:**
  1. `StudentStore.saveStudentSelf()` caches full private student profile data in `localStorage` (`eb_paid_students_v2`) **before** the API call succeeds.
  2. `portal-api.ts` falls back to volatile `memStudents` when D1 (`env.DB`) is absent.

---

## 5. Authentication & Session Findings

- **Edge Route Guard (`src/server.ts:298-304`):** Verifies `eb_portal_session` HttpOnly cookie via `verifySessionToken(rawCookie, resolvedEnv)` and redirects unauthenticated or non-student users (`session.role !== "student"`) via HTTP `302` to `/login`. **PASS** (verified in Playwright: `/student` → `302` → `/login`).
- **API Session Guards (`portal-api.ts`):** `GET /api/portal/me` returns `401` without valid cookie; `POST /api/portal/student/update` and `POST /api/portal/student/change-password` require `session.role === "student"` (`403` otherwise); admin endpoints reject student cookies (`403`). **PASS** (`portal-api.test.ts` `28/28`, `server-guards.test.ts` `8/8`).

---

## 6. Saved Universities Persistence (`student.tsx:350-442`)

- **Storage:** `selectedUniversities` array inside `portal_students.data` JSON (`portal-api.ts:1307`).
- **Linkage:** Uses canonical slugs from `bySlug(selectedUniSlug)` (`student.tsx:339`).
- **Defect:** `handleAddUniversityChoice` (`lines 388-410`) also appends to `universityCredentials`, **which is silently dropped by the server** (see Section 7).

---

## 7. Application Tracking Persistence — CONFIRMED DEFECT

- **CRITICAL FAIL:** `src/routes/student.tsx:388-410` adds new application records into `student.universityCredentials`, and `StudentStore.saveStudentSelf()` sends them to `POST /api/portal/student/update`. However, `extractAllowedStudentUpdates()` in `src/lib/portal-api.ts:1304-1321` **omits `universityCredentials` from the allowlist**:
  - `keys = ["ielts", "academicBackground", "selectedUniversities", "documents", "documentsChecklist", "cimeaRequest", "expenseBudget", "savedExpenseBudget", "visaChecklist", "activityLog", "activityLogs", "applicationEmail", "applicationEmailPassword", "profile", "degreeLevel", "targetYear"]`.
- **Impact:** Student-created application entries in `universityCredentials` are **silently discarded on the server** and lost on page reload or new session! *(Note: `portal-api.test.ts` only tested `universityCredentials` via admin PUT or pre-seeded data, not via student self-update.)*

---

## 8. Document Checklist vs. Actual File Storage — CONFIRMED DEFECTS

- **No Binary File Storage (`NOT IMPLEMENTED`):** There is **zero Cloudflare R2 / S3 / blob upload** in `portal-api.ts` or `student.tsx`.
- `handleFilePick` (`student.tsx:612-635`):
  - Files `<= 300 KB` are base64-encoded into `dataUrl` inside `portal_students.data` JSON in D1 SQLite.
  - Files `> 300 KB` store **only `fileName` and `fileSize` metadata**—actual file bytes are silently discarded!
  - No server-side MIME type validation or file-size enforcement exists on `documentsChecklist`.
- **Fake Pre-Verified Defaults (`FAIL`):** `DEFAULT_DOCUMENT_CHECKLIST` (`src/lib/student-store.ts:89-139`) pre-populates `"Submitted"` and `"Verified"` items with fabricated filenames (`"passport_scan_bio.pdf"`, `"ssc_certificate_marksheet.pdf"`, `"10 Oct 2026"`). When a real student has `documentsChecklist: []`, `student.tsx:584-586` falls back to `DEFAULT_DOCUMENT_CHECKLIST`, falsely showing documents as already `"Verified"` / `"Submitted"`.

---

## 9. Student API Endpoint Inventory (`src/lib/portal-api.ts`)

| Endpoint | Method | Auth | Role | Purpose |
|---|---|---|---|---|
| `/api/portal/login` / `/api/auth/login` | `POST` | Public | Any | PBKDF2 login + sets `eb_portal_session` HttpOnly cookie |
| `/api/portal/me` | `GET` | Cookie | Student / Staff | Returns authenticated user + normalized student `data` |
| `/api/portal/logout` | `POST` | Public | Any | Clears `eb_portal_session` cookie |
| `/api/portal/student/update` | `POST` | Cookie | `student` | Self-service update of allowlisted JSON fields (`403` non-student) |
| `/api/portal/student/change-password` | `POST` | Cookie | `student` | Verifies current password + updates PBKDF2 `password_hash` |
| `/api/portal/admin/students*` | `GET/POST/PUT/DELETE` | Cookie | Staff (`403` student) | Admin student CRUD |

---

## 10. Student-to-Student Isolation

- **PASS:** `GET /api/portal/me` (`line 911`) and `POST /api/portal/student/update` (`lines 1263, 1347`) bind `WHERE id = ?` exclusively to `session.id` from the signed HMAC-SHA256 cookie; client-supplied `id` cannot access or overwrite another student's record. `financials` totals are server-locked (`lines 1278-1299`).

---

## 11. Other Portal Features Inventory

- **CIMEA Request (`cimeaRequest`):** Server-side persistent (`portal-api.ts:1310`).
- **Expense Budget (`savedExpenseBudget`):** Server-side persistent (`line 1312`).
- **Visa Checklist (`visaChecklist`):** Server-side persistent (`line 1313`).
- **Activity Logs (`activityLogs`):** Server-side persistent (`line 1315`).
- **Live Deadlines Tab:** Fetches `/api/deadlines` (`student.tsx:120`).
- **Consultation History / In-App Notifications:** **NOT IMPLEMENTED** in `/student`.

---

## 12. Student Portal Product Requirements Matrix

| Feature | Current Implementation | Persistence | Browser Tested | Status |
|---|---|---|---|---|
| Secure student login | `/login` + PBKDF2 + HttpOnly cookie | Server (`portal_students`) | Unauth redirect **PASS** | **PASS** |
| Dashboard (`/student`) | 8-tab 2,894-line component | Server (`/api/portal/me`) | Unauthenticated `302`; auth UI **NOT VERIFIED** | **PARTIALLY VERIFIED** |
| Student profile | `profile`, `degreeLevel`, `targetYear` | D1 JSON | **NOT VERIFIED** | **PARTIALLY VERIFIED** |
| Saved universities | `selectedUniversities` shortlist | D1 JSON + `localStorage` cache | **NOT VERIFIED** | **PARTIALLY VERIFIED** |
| Application tracking | `universityCredentials` created in UI | **Dropped by server allowlist** | **NOT VERIFIED** | **FAIL** |
| Document checklist | `DEFAULT_DOCUMENT_CHECKLIST` | Fake `"Verified"` defaults; `<=300KB` base64 JSON; `>300KB` metadata only | **NOT VERIFIED** | **FAIL** |
| Actual file storage (R2) | None | None | N/A | **NOT IMPLEMENTED** |
| Deadline visibility | Fetches `/api/deadlines` | D1 `/api/deadlines` | **NOT VERIFIED** | **PARTIALLY VERIFIED** |
| Consultation history | None in `/student` | None | N/A | **NOT IMPLEMENTED** |
| Logout / session handling | `POST /api/portal/logout` | Cookie cleared | **NOT VERIFIED** | **PASS** (unit tested) |

---

## 13. Browser Screenshots & Test Observations (Playwright)

- **Unauthenticated `/student`:** Immediately redirected by server edge guard (`302`) to `http://localhost:8080/login` across all 5 viewports (`1440×900`, `768×1024`, `390×844`, `360×800`, `reduced-motion`), `0` horizontal overflow, `0` console errors, `0` broken images. Screenshot: `screenshots-task10a/login-desktop.png`.
- **Authenticated `/student` Dashboard:** **NOT VERIFIED** in browser because SSR edge guard (`src/server.ts:298-304`) requires a live signed `eb_portal_session` cookie (not mockable via `page.route` without a local D1 student account, and no production accounts may be used).

---

## 14. Current Design Problems (`src/routes/student.tsx`)

1. **Monolithic 2,894-line file** mixing state, API calls, and 8 tab views; uses legacy `PageVideoHero` (`lines 1102, 1192, 1229`) and inconsistent styling rather than Task 03 warm ivory + Spire productivity hierarchy.
2. **`/login` uses `ssr: false`** (`login.tsx:18`) with `Ambient3DBackdrop`, showing an empty hero + footer flash while hydrating (`login-desktop.png`).

---

## 15. Existing Automated Test Coverage

- `npx vitest run src/lib/portal-api.test.ts src/lib/server-guards.test.ts`: **36 / 36 passed** (`28/28` and `8/8`), using fake accounts and mock D1 with zero external calls.
- **Coverage Gap:** No test exercises student self-service `universityCredentials` persistence via `POST /api/portal/student/update` (which is why the allowlist drop went undetected).

---

## 16. Confirmed Security & Data-Integrity Defects

1. **`universityCredentials` silently dropped** by `extractAllowedStudentUpdates()` in `src/lib/portal-api.ts:1304-1321`.
2. **`DEFAULT_DOCUMENT_CHECKLIST` (`student-store.ts:89-139`) pre-populates fake `"Verified"` / `"Submitted"` documents** for students with empty checklists.
3. **No real binary file storage** (`>300KB` files drop bytes silently; `<=300KB` bloat D1 JSON with base64).
4. **`StudentStore.saveStudentSelf()` (`student-store.ts:944`) writes private student PII to `localStorage` (`eb_paid_students_v2`)** prior to server confirmation.

---

## 17. Prioritized Recovery & Redesign Plan (Task 10B)

1. **Data Integrity & Storage Fixes:**
   - Add `universityCredentials` (with safe field validation) to `extractAllowedStudentUpdates()` in `portal-api.ts` and add a regression test.
   - Replace `DEFAULT_DOCUMENT_CHECKLIST` fake `"Verified"`/`"Submitted"` statuses with honest `"Pending"` empty states.
   - Remove `>300KB` silent byte-drop illusion: clearly distinguish checklist/Drive-link metadata tracking vs. binary upload (or add R2 if explicitly approved, otherwise label honestly as `"Checklist & Reference Link Tracker"` without misleading `"Upload PDF"` promises for large files).
   - Stop writing full student PII to `eb_paid_students_v2` in `localStorage` on self-service saves.
2. **Spire + Warm Ivory Portal Redesign (`src/routes/student.tsx`):**
   - Modularize into clean subcomponents using Task 03 warm ivory tokens, Spire-style workspace sidebar/tabs, clear progress & application status views, and responsive mobile layout (`390px`/`360px`).
   - Add Playwright verification using an isolated local test session cookie so the authenticated `/student` dashboard is genuinely browser-verified.
