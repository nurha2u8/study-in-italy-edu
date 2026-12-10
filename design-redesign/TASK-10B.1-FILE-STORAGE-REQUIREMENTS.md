# TASK 10B.1 — Private File Storage Requirements (Cloudflare R2)

**Date:** 2026-12-10
**Scope:** Future binary document upload architecture for `/student` Document Vault

---

## 1. Current State

- No Cloudflare R2 bucket or `R2Bucket` binding is configured in `scripts/prepare-deploy.mjs` or `src/lib/server-env.ts`.
- As of Task 10B.1, direct binary file upload is disabled in `src/routes/student.tsx`, and new base64 `dataUrl` payloads are blocked in `src/lib/portal-api.ts`. Students submit cloud reference links (`driveUrl`) for checklist tracking.

---

## 2. Required Infrastructure & Bindings

1. **Private R2 Bucket:** Create a dedicated private bucket (e.g. `eb-student-documents-prod`), with **public access disabled** and no `r2.dev` public subdomain enabled.
2. **Wrangler / `prepare-deploy.mjs` Binding:** Bind `STUDENT_DOCS_BUCKET` in `.output/server/wrangler.json` (`r2_buckets: [{ binding: "STUDENT_DOCS_BUCKET", bucket_name: "eb-student-documents-prod" }]`).

---

## 3. Required Application Controls Before Enabling Upload

1. **Authorization & Ownership:**
   - Upload (`POST /api/portal/student/documents/upload`), download (`GET /api/portal/student/documents/:docId`), and delete (`DELETE /api/portal/student/documents/:docId`) must verify `eb_portal_session` (`session.role === "student"` for own `session.id`, or staff role for assigned students).
2. **Non-Guessable Object Keys:**
   - Store objects under `students/{studentId}/{docId}/{crypto.randomUUID()}.{ext}` — never expose raw R2 keys publicly or use user-supplied filenames in storage paths.
3. **File Validation:**
   - Enforce server-side `Content-Length` limit (e.g., `<= 5 MB`), magic-byte + MIME allowlist (`application/pdf`, `image/jpeg`, `image/png`), and sanitized display filenames.
4. **Metadata Separation:**
   - Store `objectKey`, `fileName`, `mimeType`, `byteSize`, `uploadedAt`, and `status` in `portal_students.data` (or a dedicated D1 `student_documents` table), never base64 bytes.
