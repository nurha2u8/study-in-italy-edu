# TASK 10B.1 — Student Portal Data Integrity & Persistence Recovery Report

**Date:** 2026-12-10
**Branch:** `recovery/task-10-student-portal-recovery` (branched from `recovery/task-10-student-portal-audit`, commit `5027ad2`)
**Predecessor Audit:** `design-redesign/TASK-10A-STUDENT-PORTAL-FORENSIC-AUDIT.md`

---

## 1. Application Tracking Defect & Fix

- **Root Cause:** `handleAddUniversityChoice()` in `src/routes/student.tsx:388-410` appended application entries to `student.universityCredentials`, but `extractAllowedStudentUpdates()` in `src/lib/portal-api.ts` omitted `universityCredentials` from its allowlist, silently dropping student-created application records on `POST /api/portal/student/update`.
- **Fix (`src/lib/portal-api.ts`):** Added shared `extractAndValidateStudentUpdates(src, existingData)` used identically by both the D1 and in-memory branches of `POST /api/portal/student/update`.

---

## 2. Student Update Validation

- `selectedUniversities`: validates array type, canonical `slug` against `bySlug(slug)` (`src/data/universities.ts`), non-empty `subjectName` (`<=200` chars), and strips arbitrary properties.
- `universityCredentials`: validates array type, canonical `universitySlug` against `bySlug()`, non-empty `subjectName`, and `status` against `ALLOWED_APPLICATION_STATUSES` (`Draft`, `Pending`, `Submitted`, `Under Evaluation`, `Pre-enrolled`, `Admitted`, `Offer Received`, `Rejected`, `Waitlisted`, `Visa In-Progress`, `Visa Approved`), stripping unknown properties.
- `documentsChecklist`: validates array type and item `id`, blocks self-upgrading `"Pending"`/`"Submitted"` to `"Verified"` (staff-only), and blocks **new** base64 `dataUrl` writes into D1 JSON while preserving pre-existing legacy `dataUrl` fields unchanged.

---

## 3. Ownership & Authorization Checks

- `GET /api/portal/me` and `POST /api/portal/student/update` bind `WHERE id = ?` exclusively to `session.id` from the signed HMAC-SHA256 `eb_portal_session` cookie; spoofing `id` in the request body cannot modify another student's record.
- `financials` totals remain server-locked; payment receipts submitted by students are forced to `"Pending Verification"`.

---

## 4. Checklist Default Correction (`src/lib/student-store.ts:89-186`)

- Updated all `14` entries in `DEFAULT_DOCUMENT_CHECKLIST` to start with `status: "Pending"`, removing all fabricated `"Verified"` / `"Submitted"` statuses, fake filenames (`"passport_scan_bio.pdf"`, etc.), and fake dates (`"10 Oct 2026"`).

---

## 5. File Upload / Storage Behavior & R2 Availability Findings

- **R2 / Object Storage Check:** Zero R2 (`r2_buckets`, `R2Bucket`) or S3 bindings exist in `src/` or `scripts/`.
- **Gating (`src/routes/student.tsx`):** Removed `FileReader.readAsDataURL` (`<=300KB`) and silent `>300KB` byte dropping in `handleFilePick` and `handleSubmitDocument`. Direct local file upload now displays an honest notice that private cloud storage is not yet configured and accepts Google Drive / cloud share links (`driveUrl`) + counselor notes instead. See `design-redesign/TASK-10B.1-FILE-STORAGE-REQUIREMENTS.md`.

---

## 6. `localStorage` PII Removal (`src/lib/student-store.ts` & `src/routes/student.tsx`)

- Removed `eb_paid_students_v2` `localStorage` writes from `StudentStore.saveStudentSelf()`.
- `persistStudentUpdate()` in `src/routes/student.tsx` now captures `previous = student` and rolls back `setStudent(previous)` if the server rejects or fails the request.

---

## 7. Student Profile Serialization Safeguards

- Preserved Task 02.4 `sanitizeStudentProfileData()` across all student read/write paths; password hashes and internal credential fields are never returned in API responses.

---

## 8. Authenticated Browser Test Evidence (Playwright)

- **Unauthenticated `/student`:** Redirected (`302`) to `http://localhost:8080/login`.
- **Authenticated `/student` (local test HMAC cookie + mocked `/api/portal/me`):**
  - `1440×900` (`desktop`) and `390×844` (`mobile`): `finalUrl: "http://localhost:8080/student"`, `0` horizontal overflow, `0` console errors.
  - Document Vault: `uploadUnavailableNoticeVisible: true`, `fakePassportPdfAbsent: true`.
  - `localStorage`: `eb_paid_students_v2` absent (`localStorageHasPaidStudentsPii: false`).
  - Screenshots: `screenshots-task10b1/student-auth-desktop.png`, `screenshots-task10b1/student-auth-mobile.png` *(note: initial hydration on `ssr: false` `/student` showed loading footer flash before settling)*.

---

## 9. Before / After Data-State Example (Fake Test Account)

- **Before (`EB-APP-A`):** `POST /api/portal/student/update` with `universityCredentials: [{ universitySlug: "sapienza", status: "Submitted" }]` → returned `200`, but `GET /api/portal/me` returned `universityCredentials: []`. Default checklist showed `"Verified"` (`"ssc_certificate_marksheet.pdf"`).
- **After (`EB-APP-A`):** Validated `universityCredentials` persists and reloads via `GET /api/portal/me`; invalid `universitySlug` / `status` returns `400`; `DEFAULT_DOCUMENT_CHECKLIST` starts `Pending` with no fake filenames; self-`"Verified"` and new base64 `dataUrl` are stripped/downgraded.

---

## 10. Regression Verification Results

- `npx tsc --noEmit`: **PASS** (exit code `0`).
- `npm run lint`: **PASS** (exit code `0`, `0` errors, `8` pre-existing warnings in unrelated files).
- `npm test`: **PASS** (`30` test files, **325 / 325** passed, `0` failures; `portal-api.test.ts` `29/29`, `student-store.test.ts` `2/2`).
- `npm run build`: **PASS** (exit code `0`).

---

## 11. Files Modified & Next Step

- **Modified:** `src/lib/portal-api.ts`, `src/lib/portal-api.test.ts`, `src/lib/student-store.ts`, `src/routes/student.tsx`.
- **Created:** `src/lib/student-store.test.ts`, `design-redesign/TASK-10B.1-STUDENT-DATA-INTEGRITY-REPORT.md`, `design-redesign/TASK-10B.1-FILE-STORAGE-REQUIREMENTS.md`.
- **Remaining Limitation:** Private binary document upload requires Cloudflare R2 provisioning (`TASK-10B.1-FILE-STORAGE-REQUIREMENTS.md`).
- **STOP:** Waiting for approval before **TASK 10B.2 — Student Portal Visual Redesign**.
