# T14 — Integration, security and content consistency

The work ran on 14 December 2026, starting from HEAD `ea49ce6`. All seven earlier commits exist in a straight line:
`755066c` → `ceb4082` → `f5f31cf` → `50230df` → `4e56e8c` → `936a5f3` → `ea49ce6`.

Nothing was pushed or deployed, and `wrangler deploy` was not run. Neither WACRM (`gwazbigafcwvulorfgnm`) nor the default Study project (`khmmjhnwqgnvaqzngriy`) was touched.

## 1. Environment verified

| Item | Observed |
|---|---|
| Study staging Supabase | `ajzjvsdeqhzbrjmlzexm` (`study-in-italy-staging`). This is the linked CLI project; its credentials are in `.dev.vars`. A script refuses to run unless the host matches. |
| Default Study Supabase in `.env` | `khmmjhnwqgnvaqzngriy`. **Not staging.** The local dev server points here. |
| WACRM production `gwazbigafcwvulorfgnm` | Not configured anywhere in this project. Not contacted. |
| Staging Worker | `study-in-italy-edu-staging.nurha2u8.workers.dev`. `/__staging/health`: environment `staging`, commit **`bb5c86b`** (older than T9–T14), isolated D1, WhatsApp dispatch disabled, no Cron, missing secret `SUPABASE_SERVICE_ROLE_KEY`, Google Drive test "blocked: independent test-folder secrets required". |
| Staging D1 | `study-in-italy-edu-staging` / `21a82282-…`, reached only through `--config .wrangler/staging/wrangler.json` with the database named explicitly. Size before the test was 126,976 bytes, matching the T055 record. |

## 2. Verified on real staging (synthetic data only, cleaned up afterwards)

**Authentication — Worker plus staging D1.** Two synthetic students and one synthetic consultant were created and then deleted. The final counts were 0 students, 0 staff and 0 rate-limit rows.

| Check | Result |
|---|---|
| Correct password (student by ID, student by email, staff by email) | 200; roles `student` / `student` / `consultant`; `redirectTo: /student` for students |
| Wrong password; unknown user | 401 "Invalid credentials" in both cases (no account enumeration) |
| Session cookie | `HttpOnly`, `Secure`, `SameSite=Strict`, `Max-Age=86400` |
| `/api/portal/me` per student | Each returns only its own ID; no password hash in the response |
| No cookie or forged cookie | 401 |
| Student A requests B's documents (`?studentId=`) | 403 "cannot view another student's documents" |
| Student uses the staff document API | 403 |
| Student opens `/visitors` or `/admin` | 302 to `/login` |
| Staff opens `/visitors` | 200 |
| Logout | 200 and the cookie is cleared, **but the old token still works** (200 on `/me`). Sessions are stateless signed tokens with no server-side revocation; they last until `exp` (24 h). *Unresolved.* |
| Expired session | Not reproducible on staging without waiting 24 h or knowing the staging secret. Covered by unit tests (`portal-api.test.ts`, `t14-security.test.ts`). |

**Document upload — real request to staging with a synthetic 120-byte PDF.**
- **Upload:** `POST /api/portal/documents/upload` returned **503 "Document storage service is not configured."**
- **List:** `GET /api/portal/documents` returned the same 503.
- **Validation:** a `.exe` was rejected with **415** "Only PDF, JPG/JPEG, and PNG files are allowed."
- **Exposure:** no Drive ID, Google URL or token appeared in any response. Nothing was stored.

**Supabase reviews and consultation behaviour — staging REST API, publishable key versus service role.**

| Check | Result |
|---|---|
| Public insert of a `pending` review | ok |
| Public insert of an `approved` review | **blocked** (42501) |
| Public sees the review while pending | 0 rows |
| Public update to `approved` | **blocked** (42501) |
| Staff (service role) approves | Status `approved`; public then sees 1 row |
| Staff rejects | Public sees 0 rows |
| Public delete | No rows deleted |
| Public consultation insert (the handler's insert) | ok; 1 row stored (verified with the service role) |
| Consultation insert with forged `status: contacted` | **rejected** (42501) |
| Public reading consultation requests | 0 rows |
| Cleanup | All synthetic rows deleted; 0 remaining |

## 3. Not verified (exact blockers)

| Item | Blocker |
|---|---|
| Real private Google Drive upload | Staging has no Google OAuth client or refresh token for a dedicated test Drive account. Its egress policy also denies Drive. Both need owner-provisioned secrets and a reviewed egress allowance. |
| Supabase document metadata and ownership on real data | Needs the upload above, plus `SUPABASE_SERVICE_ROLE_KEY` on the staging Worker (missing). Covered only by the existing mocked workflow tests. |
| Staff document review (`pending_review` → `verified` / `rejected`) | **No endpoint or UI exists to change a document's review status.** Staff can list a student's documents and open them through the proxy; nothing writes `review_status`. This is a functional gap, recorded rather than built. |
| Staff WhatsApp upload notification | Staging dispatch is disabled and the upload is blocked. The code sends WACRM only `recipient_id`, `idempotency_key` and category `staff_document_available`: no document, file name or student data (verified in source). The outbox schema only allows the `student_document_uploaded` event. |
| New T14 code on staging | Staging runs `bb5c86b`; deploying was not authorised. On staging, the visitor summary API still answers 200 without a session, which confirms the issue the code fix addresses. |

## 4. Changes made

1. **Visitor summary API.** `GET /api/analytics/summary` now requires a staff session server-side (`src/lib/staff-auth.ts`): 401 without a valid session, 403 for students, admin and consultant allowed. Responses stay `no-store`. Page-view recording (`POST /visit`) is unchanged; it is consent-gated in the browser. The only callers are `/visitors` and `/admin` (staff); `VisitorCounterBadge` is unused.
2. **Consultation reliability.**
   - **Success only on a confirmed save** to `consultation_requests`. A missing database, an insert error or an exception now returns the honest failure message.
   - **CRM sync removed.** `936a5f3` had added a CRM sync to wp.alii.uk; it is removed because T14 forbids connecting new Study features to WACRM.
   - **No hard-coded fallback.** The fallback to project `khmmjhnwqgnvaqzngriy` and its publishable key is gone from the submission client, so missing configuration fails instead of writing elsewhere.
   - **Duplicate suppression.** The same name, phone and level within 10 minutes is acknowledged without a second row. The memory is per server instance, alongside the existing client guard and IP rate limit.
   - **Logs** record only database error codes, never values.
   - The homepage and `/consultation` share the same `ConsultationForm` and the same contract.
3. **Review moderation lifecycle.**
   - **Migration** `supabase/migrations/20261214000001_reviews_moderation.sql`: `status` (default `pending`), `moderated_at`, `moderated_by`. Public reads return approved reviews only; public inserts must be `pending`; public UPDATE is revoked. Rollback steps are in the file header.
   - **Applied to Study staging only.** It is recorded in `supabase_migrations.schema_migrations` as `20261214000001` and verified, and has not been applied anywhere else.
   - **Submission.** `submitReview` inserts `status: pending` with the publishable key.
   - **Public listing.** `listReviews` returns approved reviews only, with a column filter plus the database policy (`src/lib/reviews-public.ts`).
   - **Staff API.** `GET /api/admin/reviews?status=…` and `POST /api/admin/reviews/:id/decision` (`src/lib/review-moderation-api.ts`): staff session required, same-origin writes, UUID validation, service role server-side, and 503 when the service role is missing.
   - **Admin panel.** A "Student reviews" panel (pending, published, rejected) in the admin "Students & Visitors" module.
   - **Reviews page wording.** It now says a review "will appear here only after a member of our team approves it".
4. **Chatbot.** Every "IELTS 6.0 mandatory for the Embassy" statement is replaced with the 10 June 2026 Dhaka notice. That covers the English and Bengali visa answers, the Bengali DOV reminder, and the AI system knowledge. The notice accepts certificates from globally recognised institutes or universities that state all four skills. The answers separate admission (programme-specific) from the visa (embassy) and set no universal score. Tests were updated.
5. **"Free" and "no commitment".** Claims removed or neutralised in:
   - the homepage FAQ;
   - the mobile menu;
   - the subject modal;
   - the FAQ data;
   - the CMS default call to action;
   - the readiness messages;
   - the blog, guides and university pages;
   - the chatbot;
   - `llms-full.txt`.

   No business document supports them.
6. **Privacy policy.** Corrected to match the inventory below. The date moves to 14 December 2026; the original sentences are kept.

## 5. Privacy data inventory (from code)

| Data | Where | Evidence |
|---|---|---|
| Student account (name, email, phone, study details, applications, notes) | Cloudflare D1 `portal_students` (`data` JSON) | `portal-api.ts`, `student-store.ts` |
| University-portal passwords | Encrypted AES-256-GCM; only the user ID is shown in the portal | `portal-credentials-crypto.ts`, `PortalApplicationsSection` |
| Session | Signed cookie `eb_portal_session`, 24 h, `HttpOnly`, `Secure`, `SameSite=Strict` (staging-verified) | `portal-api.ts` |
| Uploaded documents | Private Google Drive through a server-side OAuth connection; students list metadata, only staff open the content (proxy) | `student-documents-api.ts`, `google-drive.ts` |
| Document metadata | Supabase `student_documents`: category, filename, MIME type, size, status, review note, dates, Drive file ID (server-side only) | Migration `20261211000003` |
| Staff upload notification | Outbox, then WACRM `/api/v1/notifications/staff-document` with recipient ID, idempotency key and category only | `wacrm-notifications.ts` |
| Consultation requests | Supabase `consultation_requests` | `submissions.functions.ts` |
| Reviews | Supabase `reviews`; pending until approved; public sees approved only | This task |
| Readiness lead (phone, optional name, readiness tags) | CRM contact at wp.alii.uk (contacts endpoint only) | `readiness-api.ts` |
| CEnT-S seat alerts | D1 subscribers, CRM contact with tag, and WhatsApp alerts (WACRM messages endpoint or Meta) | `seat-alerts-api.ts` |
| Chatbot and assisted tools (finder, eligibility, checklist notes) | Text sent to an external AI service; chat is not stored in the site database | `bot-api.ts`, `agentrouter.ts`, `*.functions.ts` |
| Analytics | Only after "Accept All": a daily SHA-256 of a salt, the date, IP and user agent in D1; aggregates shown to staff | `analytics-api.ts`, `VisitorTracker.tsx` |
| IP address | Rate limiting (login, forms) and the analytics hash | `portal-api.ts`, `rate-limiter.ts` |

## 6. Decisions for the business or legal owner (not invented here)

- **Controller and legal basis:** the legal entity or controller identity, its contact details, and the legal bases for processing.
- **Retention:** periods for each category of data (accounts, documents, leads, reviews, seat alerts, analytics, AI providers).
- **Rights:** a rights process beyond the existing email contact (access, export, objection, complaints authority), and whether students under 18 may use the portal.
- **Transfers and providers:** international transfers, data-processing agreements with providers, and which AI providers are used in production.
- **Free consultation:** whether consultations really are free. If yes, the owner should confirm it in writing before the claim returns.
- **Default Study project:** whether production should keep `khmmjhnwqgnvaqzngriy`. Server forms now need `SUPABASE_URL` and a key in the environment; confirm production sets them before deploying.
- **Review moderation in production:** applying the migration to the production Study project needs separate owner approval; production review submissions will fail until it is applied.

## 7. Other findings recorded

- **Logout does not revoke a session** (§2).
- **Public table grants:** `anon` and `authenticated` hold default TRUNCATE, TRIGGER and REFERENCES grants on `public.reviews`. TRUNCATE is not reachable through the API; review for tightening.
- **IELTS claims elsewhere:** "IELTS … strictly mandatory / Dhaka Embassy requires 6.0" remains in `src/data/guides.ts`, `src/data/subject-details.ts` (16 places) and `src/components/Requirements.tsx`, all outside the T14 chatbot scope. The chatbot's Bengali university list on line ~1078 still names specific universities as IELTS-mandatory.
- **Unverified VFS details:** the chatbot's visa answer still contains the passport "6 months" and "A4" details that T11 could not verify against the VFS PDF.
- **No staff notification route for consultations or reviews:** the only Study-owned pathway, the outbox, is limited by a CHECK constraint to `student_document_uploaded`. Adding events needs a migration plus a WACRM contract change and owner approval.
