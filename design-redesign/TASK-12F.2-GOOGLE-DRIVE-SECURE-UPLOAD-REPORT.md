# TASK 12F.2 — Personal Google Drive OAuth & Secure Student Document Upload

## Summary

- **Starting branch / commit:** `recovery/task-12-supabase-rls-complete-acceptance` (`043c1e2`)
- **Task branch:** `recovery/task-12-google-drive-secure-upload`
- **Production status:** **PRODUCTION NOT MODIFIED** (no production Supabase, D1, Cloudflare Workers, or deployments modified; no WhatsApp messages sent)
- **Live Google Drive status:** **NOT CONFIGURED / NOT VERIFIED** (OAuth 2.0 and Drive v3 upload/stream flows are implemented and verified under mocked `fetch` unit tests; no live Google OAuth consent or real Drive uploads were executed)

## Files Created & Modified

| File | Purpose |
|---|---|
| `supabase/migrations/20261211000004_student_drive_folders.sql` | Adds `student_drive_folders` table (RLS forced, `service_role` only) and `upsert_student_drive_folder` RPC (`SECURITY DEFINER`, `SET search_path = ''`) |
| `src/integrations/supabase/types.ts` | Adds `student_drive_folders` table and `upsert_student_drive_folder` RPC types (27 tables, 7 RPCs) |
| `src/lib/supabase-foundation.test.ts` | Verifies all 27 tables and 7 RPCs in the Supabase schema/types foundation |
| `src/lib/google-drive.ts` | Server-only Google OAuth 2.0 (`drive.file`), `refreshGoogleAccessToken`, `createPrivateStudentFolder`, `deleteDriveFileOrFolder`, `uploadFileToDrive` (`<=5 MiB` multipart / `>5 MiB` resumable), and `fetchDriveFileStream` |
| `src/lib/student-documents.ts` | Magic-byte, MIME, and extension validation (`PDF`, `JPG`/`JPEG`, `PNG`), 10 MiB max size enforcement, filename sanitization, and SHA-256 checksum computation |
| `src/lib/student-documents-api.ts` | Handlers for `POST /api/portal/documents/upload`, `GET /api/portal/documents`, `GET /api/portal/admin/students/:id/documents`, `GET /api/portal/admin/students/:id/documents/:docId/content`, and admin-only OAuth `/start` & `/callback` |
| `src/lib/student-documents.test.ts` | Isolated unit tests (6/6 passing) covering validation, fail-closed OAuth/missing secrets, private folder upload + race-loss cleanup + RPC metadata registration, compensation delete on DB failure, rate limiting, and admin-only proxy stream |
| `src/server.ts` | Bypasses the 100 KiB `readLimitedBody` cap for `POST /api/portal/documents/upload` and routes `/api/portal/documents*` and `/api/portal/admin/*` document/OAuth endpoints to `handleStudentDocumentsApiRequest` |
| `docs/GOOGLE-DRIVE-SETUP.md` | Owner-only Google Cloud / OAuth 2.0 setup guide, required Worker secrets, and Testing-mode 7-day refresh token expiration warning |
| `design-redesign/TASK-12F.2-GOOGLE-DRIVE-SECURE-UPLOAD-REPORT.md` | This implementation and verification report |

## Staging Database Schema & Security Verification

- **Target:** Isolated Supabase staging project `ajzjvsdeqhzbrjmlzexm`
- **Migration applied:** `supabase/migrations/20261211000004_student_drive_folders.sql` (`--dry-run` + `--yes`)
- **RLS & Privilege Checks:**
  - `anon` access to `student_drive_folders` rejected with `HTTP 401` (SQLSTATE `42501`).
  - `anon` execution of `upsert_student_drive_folder` rejected with `HTTP 401` (SQLSTATE `42501`).

## Key Security & Architecture Properties

1. **Server-Side OAuth & Token Isolation:**
   - Uses scope `https://www.googleapis.com/auth/drive.file` with `access_type=offline`.
   - `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`, `GOOGLE_REFRESH_TOKEN`, and `GOOGLE_DRIVE_ROOT_FOLDER_ID` are read strictly from Worker runtime secrets and are never stored in Supabase or exposed in client responses/bundles.
   - **7-day Testing-mode warning:** Google Cloud OAuth apps left in `Testing` publishing status expire refresh tokens after 7 days; owner action is required to publish/verify or re-authorize as documented in `docs/GOOGLE-DRIVE-SETUP.md`.
2. **Strict File Validation & Upload Handling:**
   - Validates extension, MIME type, and file header magic bytes for `PDF`, `JPG`/`JPEG`, and `PNG` up to 10 MiB.
   - Sanitizes filenames, computes SHA-256 checksums for deduplication, and selects multipart (`<=5 MiB`) or resumable chunked (`>5 MiB`) Drive v3 upload.
   - `src/server.ts` bypasses the 100 KiB `readLimitedBody` limit specifically for `/api/portal/documents/upload`.
3. **Atomic Registration & Compensation:**
   - Registers document metadata and generic outbox event atomically via `register_student_document_with_outbox` RPC (no Drive URLs or file bytes stored in Supabase).
   - Compensates by deleting the uploaded Drive file if Supabase RPC registration fails.
   - Concurrent per-student folder creation races are resolved via `upsert_student_drive_folder`, deleting redundant Drive folders when another request wins the race.
4. **Admin-Only Authenticated Proxy:**
   - Student responses never include Drive file or folder IDs.
   - Admin document streaming (`GET /api/portal/admin/students/:id/documents/:docId/content`) requires an authenticated admin session and returns `Cache-Control: private, no-store` and `X-Content-Type-Options: nosniff`.

## Verification Results (Post-Final Edit)

| Check | Command | Result |
|---|---|---|
| TypeScript | `npx tsc --noEmit` | Passed (0 errors) |
| ESLint | `npm run lint` | Passed (0 errors, 7 pre-existing warnings) |
| Unit & Integration Tests | `npm test` | Passed: 39/39 files, 367/367 tests (`TEST_EXIT=0`) |
| Production Build | `npm run build` | Passed (`BUILD_EXIT=0`) |
| Client Bundle Secret Scan | `Select-String` on `.output/public/assets/*.js` | Clean (`BUNDLE_SCAN_CLEAN=true`) |

## Owner-Only Setup Remaining (Before Live Use)

1. Create a dedicated Google Cloud project and OAuth 2.0 Web Client for the project-only Personal Google Drive account.
2. Configure Worker secrets (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`, `GOOGLE_DRIVE_ROOT_FOLDER_ID`, `GOOGLE_REFRESH_TOKEN`).
3. Complete the admin-only OAuth flow at `/api/portal/admin/google-drive/oauth/start` and publish the OAuth consent screen to avoid 7-day Testing-mode refresh token expiration.
4. Proceed to Task 12F.3 (WACRM/WhatsApp notification delivery from `notification_outbox`) only after explicit approval.
