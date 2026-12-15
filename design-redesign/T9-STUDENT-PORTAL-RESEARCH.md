# T9 — Student portal (/student) research and design decisions

Date: 2026-12-13 · Branch `recovery/local-sync-2026-12-12` · Base commit `0c17123`

## 1. References — observed (O) vs. decided (D)

| Source | Observed | What we did with it |
|---|---|---|
| EduCtrl student panel (live page, 13 Dec 2026) | O: a six-step guided journey (profile → course → documents → evaluation → SOP → applications); a left "student menu" with ~10 items; documents flagged as required and replaceable; staff **document requests** appear on the dashboard; live application status with a dated timeline; many extras (fees, chat, webinars, referrals, multi-language). | D: adopt the ordered journey and "staff request appears where the student acts" ideas. Reject the 10-item menu and every extra we have no data or backend for (chat, tickets, SOP requests, invoices UI, referrals). |
| Oceaned case study (thefemijohn.com) | O (text): an 8-stage lifecycle; dashboard built around a progress timeline + document checklist with *uploaded / pending review / approved*; upload "with clear file validation, explicit upload confirmation and step-by-step status feedback". O (image `oceaned-dasboard.png`): the shipped screenshot is actually a table of pending applications with four money tiles and status pills — denser and more admin-like than the copy describes. | D: take the copy's principles (journey first, document states, explicit upload feedback); avoid the screenshot's tiles-and-table pattern, which is the "generic CRM" look the brief rules out. |
| Xorin Lab case study | Not inspected: the page returned Cloudflare **HTTP 530 / error 1033 (tunnel unavailable)** on 13 Dec 2026. | No decisions rely on it. |
| Spire / Quietude (existing notes) | `SPIRE-PRODUCTIVITY.md` already maps its 3-panel workspace to `/student`; `QUIETUDE-MEDITATION.md` covers calm pacing and single pill rows. | D: one focal panel per screen ("Your next step"), a single pill row for portal sections; no dark islands. |

Asset: `eurobangla-application-workspace.jpg` (home desk: laptop, calendar, passport and folders) is the only
image used — as the header poster at ≥1024px (the CMS header video URL is kept because
`admin-cms.test.ts` requires one for every managed route). No imagery inside the workspace body.

## 2. Audit of the existing portal (verified before editing)

| Area | Finding |
|---|---|
| Architecture | `src/routes/student.tsx` (client-only) boots from `GET /api/portal/me` (cookie session; non-student or failure → `/login`), saves the whole record through `StudentStore.saveStudentSelf` → `POST /api/portal/student/update` with optimistic update + rollback, changes password through `/api/portal/student/change-password`, signs out with `/api/portal/logout`. |
| Headings | The root portal layout skips the global header for `/student`; the page rendered its own H1 *inside a second `<main>`* (nested landmark). |
| Overview | Four count tiles (saved, tracked, checklist, remaining) + deadlines + activity + five resource links. No journey, no adviser contact (data exists: `assignedConsultant*`). |
| Documents | UI said "Secure in-platform file storage not yet configured" and only accepted an **external link**. Yet the server already implements the private flow: `POST /api/portal/documents/upload` (student session, ownership check, 10 MiB, PDF/JPEG/PNG magic-byte validation, rate limit, SHA-256 dedup, Google Drive upload with server OAuth, metadata-only Supabase row, outbox → staff notification) and `GET /api/portal/documents` (own rows only; no Drive IDs). States: `pending_review`, `verified`, `rejected` + `review_note`. No UI called it. |
| Applications | Students add university + programme, set status from a fixed list, edit deadline/notes, remove. Portal user IDs/passwords are never rendered (credentials are encrypted server-side and decrypted only for the owner). Saved shortlist is a separate tab. |
| Session expiry | A 401 on save surfaces as a generic red message ("Session expired or invalid") with no way back to sign-in. |
| Local dev | `/api/portal/*` returns 503 without a D1 binding; the in-memory adapter is Vitest-only. Browser checks therefore use a page-level `fetch`/XHR stub with a synthetic student. |

## 3. Decisions

**Information architecture** (5 sections, one pill row, URL hash for back/deep links):
1. **Overview** — "Your next step" (adviser message first, else derived), **journey** (6 steps derived only from
   real fields), updates (staff document reviews + activity log), your adviser (if assigned), deadlines for your
   universities (3).
2. **Applications** — tracker with per-status guidance, then the saved shortlist (former separate tab).
3. **Documents** — summary, secure upload, your uploaded files with review state and staff note, checklist with
   "Upload for this item" and the existing "share a link instead" kept as a secondary path.
4. **Deadlines** — unchanged data, restyled.
5. **Profile** — unchanged fields, validation and password flow, restyled.

**Journey steps** (no new data): account created → universities chosen (`universityCredentials.length`) →
documents ready (every checklist item Verified, Submitted or linked — the same rule the old page used; uploads
do not tick checklist items automatically, because checklist status is staff-owned) → applications submitted (any status from Submitted onward) → offer or
admission (Admitted / Offer Received / Pre-enrolled) → visa (Visa In-Progress / Approved). The staff-set
`currentStage` is shown as its own label, never overwritten.

**Upload UI** (client only; server contract untouched): category select limited to `ALLOWED_DOCUMENT_CATEGORIES`;
`accept=".pdf,.jpg,.jpeg,.png"`; client pre-check of type and `MAX_STUDENT_DOCUMENT_BYTES` (server still validates);
`XMLHttpRequest` for real progress; outcomes mapped from status codes (201 new, 200 dedup, 400/413 validation,
401 session expired → sign-in link, 403, 429, 503 storage not configured). The file list never shows Drive IDs or
links. If the list endpoint answers 503, upload is hidden and the link path is offered, honestly.

**Mobile**: 44px+ targets, 16px fields, sticky pill row under the site header, no new floating controls,
"Your next step" first on the overview.

**Removed**: count tiles, nested `<main>`, the five generic resource links (kept two contextual links).

## 4. Preserved (not touched)

`portal-api.ts`, `student-store.ts`, `student-documents*.ts`, `google-drive.ts`, `portal-credentials-*`, server
routing, OAuth scope/secrets, Supabase/D1 schema, WhatsApp/WACRM outbox, application status list and business
rules, password rules (8+ characters, confirmation), optimistic save + rollback.

## 5. Results (own dev server; synthetic student via a page-level fetch/XHR stub)

- Reached `/student` through the real login hand-off (login page → `/api/portal/me` → router navigation).
- 1440: header, pill bar and "Your next step" + adviser + updates in the first viewport; one H1, one `<main>`.
  390: next step starts at 619px; 768 and 390: no horizontal overflow; no control under 40px.
- Upload: .docx and an 11 MB PDF rejected before sending; "Upload for this item" preselected *identity*;
  progress 25→100%; success message; list refreshed. Applications: guidance per status, "portal login is on file"
  shown without the stored ID. Profile save succeeded; a 401 on the next save showed the sign-in banner and kept
  the typed value. Focus ring 2px #9A4319; contrast 5.41–17.74.
- Tests: `student.test.tsx` (5), `PortalDocumentsSection.test.tsx` (5), `student-journey.test.ts` (6), H1 guard;
  with store, portal API, documents, Drive workflow, credential crypto/migration, network isolation, routing, CMS
  and header suites: 104 passed. `tsc`, ESLint, `vite build` clean.

## 6. Limitations

- Real login and the real upload/Drive path could not be exercised locally (`/api/portal/*` answers 503 without a
  D1 binding); they were verified with stubs and unit tests only.
- Uploads are per *category*; the API has no checklist-item link, so checklist items stay staff-updated.
- Students still set their own application status (existing business rule).
