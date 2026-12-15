# TASK 12F.2.1 — Google Drive Upload Security Acceptance & Gap Closure

## Summary

- **Starting branch / commit:** `recovery/task-12-google-drive-secure-upload` (`79023ed`)
- **Acceptance branch:** `recovery/task-12-google-drive-security-acceptance`
- **Staging project verified:** `ajzjvsdeqhzbrjmlzexm`
- **Production status:** **PRODUCTION NOT MODIFIED** (no production database, Worker, secret, or deployment changes; no live Google OAuth consent, live Drive uploads, or WhatsApp messages)

## 1. Upload Streaming & Body-Size Enforcement Findings

### Gap Identified & Remediated
- **Prior gap:** `src/server.ts` bypassed the global 100 KiB `readLimitedBody` limit for `/api/portal/documents/upload`, and `src/lib/student-documents-api.ts` called `request.formData()` directly without a `Content-Length` or streaming byte limit, and without rejecting extra file parts under other form field names.
- **Remediation:**
  - Exported `MAX_MULTIPART_OVERHEAD_BYTES` (`256 KiB`) and `MAX_DOCUMENT_UPLOAD_REQUEST_BYTES` (`10 MiB + 256 KiB = 10,747,904` bytes) in `src/lib/student-documents.ts`.
  - In `src/lib/student-documents-api.ts` (`POST /api/portal/documents/upload`), after authentication, role, and rate-limit checks and before `formData()`:
    1. Enforces `Content-Type: multipart/form-data` (`400` otherwise).
    2. Calls `readLimitedBody(request, MAX_DOCUMENT_UPLOAD_REQUEST_BYTES, 20_000)` — rejecting malformed `Content-Length` (`400`), oversized `Content-Length` (`413`), and streamed payloads exceeding `10.25 MiB` (`413`) even when `Content-Length` is missing or spoofed small.
    3. Parses `FormData` from the bounded `ArrayBuffer` and counts all file entries across `formData.entries()`, rejecting requests with multiple file parts (`400`).
    4. Preserves the `10 MiB` per-file limit, PDF/JPEG/PNG allowlist, extension/MIME matching, and magic-byte validation in `validateUploadedDocumentFile`.
- **Cloudflare Worker Compatibility & Runtime Constraints:**
  - Uses standard Web Fetch `ReadableStream` (`getReader()` + `cancel()`), `Request`, and `FormData` APIs.
  - Peak isolate memory for a maximum `10 MiB` upload (~`10.25 MiB` bounded stream buffer + parsed `File` + `Uint8Array` + `2 MiB` resumable chunks) stays around `30–35 MiB`, within Cloudflare Workers' `128 MiB` isolate memory limit.
  - `readLimitedBody` also enforces a `20,000 ms` body read timeout (`408`) and a `4096`-chunk cap (`413`).

## 2. Staging PostgreSQL Permissions — All Roles (`ajzjvsdeqhzbrjmlzexm`)

Verified directly against staging PostgreSQL catalog (`pg_class`, `pg_policies`, `information_schema.role_table_grants`, `information_schema.role_routine_grants`, `has_table_privilege`, `has_function_privilege`) and direct PostgREST HTTP probes:

| Object | RLS Enabled | Force RLS | `anon` | `authenticated` | `service_role` |
|---|---|---|---|---|---|
| `public.student_drive_folders` | `true` | `false` | Denied (`false` / PostgREST `HTTP 401`, SQLSTATE `42501`) | Denied (`false`, 0 policies) | Allowed (`SELECT/INSERT/UPDATE/DELETE`, PostgREST `HTTP 200`) |
| `public.student_documents` | `true` | `false` | Denied (`false` / PostgREST `HTTP 401`, SQLSTATE `42501`) | Denied (`false`, 0 policies) | Allowed (`SELECT/INSERT/UPDATE/DELETE`, PostgREST `HTTP 200`) |
| `upsert_student_drive_folder(text, text)` | N/A (`SECURITY DEFINER`) | N/A | Denied (`EXECUTE = false` / PostgREST `HTTP 401`, SQLSTATE `42501`) | Denied (`EXECUTE = false`) | Allowed (`EXECUTE = true`) |
| `register_student_document_with_outbox(...)` | N/A (`SECURITY DEFINER`) | N/A | Denied (`EXECUTE = false` / PostgREST `HTTP 401`, SQLSTATE `42501`) | Denied (`EXECUTE = false`) | Allowed (`EXECUTE = true`) |

No staging migration remediation was required.

## 3. OAuth Token Handling Findings

- Refresh tokens (`GOOGLE_REFRESH_TOKEN`) are read exclusively from Worker Secrets / `.dev.vars` via `resolveGoogleDriveConfig`.
- No refresh tokens or access tokens are stored in Supabase or returned in any HTTP response.
- **Remediation applied:**
  - `GET /api/portal/admin/google-drive/oauth/callback` now clears `eb_gdrive_oauth_state` (`Max-Age=0`) on every callback response so the state cookie is single-use (in addition to `Max-Age=600`, `HttpOnly`, `SameSite=Lax`, and `Secure` over HTTPS).
  - `oauth/start` and `oauth/callback` strictly validate `redirectUri` against `GOOGLE_REDIRECT_URI` when configured.
- `docs/GOOGLE-DRIVE-SETUP.md` and `oauth/callback` explicitly state that a Worker cannot update Cloudflare Worker Secrets automatically and warn about the 7-day Testing-mode refresh token expiration.

## 4. Folder Concurrency, Compensation & Authorization Findings

- `student_drive_folders` enforces a unique `student_id` primary key; `upsert_student_drive_folder` resolves concurrent first-upload races and `resolveOrCreateStudentDriveFolder` deletes redundant Drive folders on race loss.
- Failed `register_student_document_with_outbox` triggers Drive file deletion compensation (`deleteDriveFileOrFolder`).
- Idempotent `sha256_checksum` + `idempotencyKey` checks prevent duplicate student documents on retries.
- No `anyoneWithLink` permissions are created; Drive file/folder IDs and URLs are never exposed to student responses.
- Student identity comes strictly from `verifySessionToken`; mismatched `studentId` form fields or query parameters are rejected (`403`).
- Admin document proxy (`GET /api/portal/admin/students/:id/documents/:docId/content`) enforces staff/admin role, re-sanitizes `Content-Disposition` filename via `sanitizeDocumentFilename`, and sets `Cache-Control: private, no-store` and `X-Content-Type-Options: nosniff`.

## 5. Secret & Source Scan

Scanned `.output/public/assets/*.js`, `src/routes/`, `src/components/`, `docs/*.md`, and `.output/server/` for `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STAGING_SECRET_KEY`, `SUPABASE_STAGING_DB_URL`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN`, `GOOGLE_DRIVE_ROOT_FOLDER_ID`, and token/project-ref literals:

- `src/routes/` & `src/components/`: **0 hits**
- `docs/*.md` literal tokens/credentials: **0 hits**
- `.output/server/` staging literals: **0 hits**
- `.output/public/assets/*.js`: **1 benign hit** (`index-CD3eAesx.js:21`, `@supabase/supabase-js`'s built-in `e.startsWith("sb_secret_")` browser key-prefix guard); **0 secret values or env keys**.

## 6. Verification Results (Post-Final Edit)

| Check | Command | Result |
|---|---|---|
| TypeScript | `npx tsc --noEmit` | Passed (0 errors) |
| ESLint | `npm run lint` | Passed (0 errors, 7 pre-existing warnings) |
| Focused Security Tests | `npx vitest run src/lib/student-documents.test.ts` | Passed (`8/8` tests) |
| Full Test Suite | `npm test` | Passed (`39/39` files, `369/369` tests, `TEST_EXIT=0`) |
| Production Build | `npm run build` | Passed (`BUILD_EXIT=0`) |

## 7. Remaining Limitations

- Live Google OAuth consent and real Drive uploads remain **NOT CONFIGURED / NOT VERIFIED** until the project owner provisions the Google Cloud OAuth client and Worker secrets per `docs/GOOGLE-DRIVE-SETUP.md`.
