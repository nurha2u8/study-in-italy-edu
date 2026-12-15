# T12 — Reviews and consultation research

Scope: `/reviews`, `/consultation` and the shared `ConsultationForm` (`src/components/Consultation.tsx`, also used on the homepage).

References inspected on 14 December 2026 with the built-in browser. This builds on the Brandmotion notes and `T00-DESIGN-BASELINE.md`.

## 1. Observed patterns

| Reference | Observed |
|---|---|
| ApplyBoard — Student testimonials | A grid of identical cards: an initials avatar, first name plus last initial, and a long unedited quote. There is no date, programme, outcome or source, and nothing marks a quote as verified. One card leaks raw markup (`<span data-metadata=…>`) into the name — a CMS fault, visible to visitors. |
| IDP Bangladesh — Students share their study-abroad journeys | One long editorial article: published and updated dates, "On this page", themed chapters (“Art, analytics & unexpected friendships”). Each student has an identity line — full name, country, programme, university — and students are paired around a theme rather than ranked. |
| Sunrise Study Abroad (Bangladesh) | Each story has an outcome label ("Visa granted 08/2026"), destination, programme and intake. A link goes out to the third-party source ("4.3 ★ Read our Google reviews ↗"). The site states "Only the embassy decides a visa… no visa guarantees". Its large numbers are self-reported ("1,200+ students placed", "90%+ visa success rate in our own records"), and a named founder reviews the page. |
| Calendly — About scheduling | Booking depends on event types, the host's availability and a connected calendar. A booking exists only once the invitee picks a real free slot. |

## 2. Audit of this project

| Area | Finding |
|---|---|
| Review data | `listReviews` (`src/lib/scholarships.ts`) **always returns an empty list**; its comment says `public.reviews` is not provisioned. There are no testimonials, stories, student photos, outcomes or external review profiles anywhere in the repository. |
| Review submission | `submitReview` inserts straight into `public.reviews`. The policy is "anyone can review", with no approval column and no moderation step. The page said "It has been posted", which can never be true while the list is not connected. |
| Rating display | Showed an average of zero reviews in theory. The header promised "Verified Student Community" and feedback on "visa approvals". |
| Consultation submission | `submitConsultationRequest` inserts into `consultation_requests` with status `new`. It **returns success even when the insert fails or no database client exists** ("Never block student from opening WhatsApp"). There is no CRM or notification step in this handler. |
| Booking | There is no scheduling, calendar or availability. Only a request form. |
| Success state | Said "Your consultation request was saved". Its "Open WhatsApp Now" button pointed to `href="#"`, so it opened nothing. |
| Form | Field-level errors were missing: one message for the whole form. Labels were 12px, inputs had no `autocomplete` or `inputMode`, and the submit button was styled as WhatsApp although it is not. |
| "Free" | The header and the form say "free" and "Book a Free … Consultation". Nothing in the code or brand data records that consultation is free, or that a booking happens. |
| Homepage (outside scope) | Says "Read reviews from students who navigated Italian admissions…" while no reviews exist, and labels its section "Free consultation". Noted, not changed. |

## 3. Decisions

1. **Reviews become an honest, documentary page.**
   - Lead with what a story on this site will and will not contain.
   - Show a clear empty state ("No student stories are published yet") instead of filler.
   - When reviews exist, render them as quotations: name and country as given, date, and the rating as text. Each is labelled "In the student's own words — not independently verified". Outcomes are never added to a quote.
2. **Keep the review form and its contract.** The copy now says the review is *sent*, not *posted*, and that it may be shown publicly with the name and country given. The rating uses real radio buttons. Link the guidance pages for students who want the real journey now.
3. **Consultation is a first conversation, not a booking.** The page explains:
   - who it is for;
   - what you can ask;
   - the three real steps — send a request, the team reads it, an adviser contacts you;
   - what to have ready;
   - privacy.

   No "free", no time promise, no calendar.
4. **Three honest states after submitting:** "Request sent" ✓ · "Appointment not booked yet" · "Follow-up pending". Because the server can report success without saving, the success copy says *sent* and offers WhatsApp as a backup with a working link. That link carries a generic pre-filled message with no personal details.
5. **Form usability:**
   - labels and required markers;
   - field-level errors with `aria-invalid` and `aria-describedby`, and focus moved to the first error;
   - `autocomplete` and `inputMode=tel`;
   - 16px inputs and 44px+ controls;
   - a busy state;
   - the same schema, honeypot, 10-second resubmit guard and payload.
6. **Visuals:** daylight tokens; the existing reviews poster (an empty cloister — no people presented as students); no avatars, stars-as-decoration or counts.

## 4. Backend issues documented, not changed
- `listReviews` returns `[]`. Submitted reviews can never appear until the table and a moderation step exist.
- `submitConsultationRequest` reports success when nothing was saved. The UI no longer claims "saved", but the handler should return a distinct status so staff do not lose leads.
- Neither handler notifies staff. Requests are visible only to whoever reads `consultation_requests`.
