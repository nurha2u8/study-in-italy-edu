# T8 — /cents-seat-tracker research and design decisions

Date: 2026-12-13 · Branch `recovery/local-sync-2026-12-12` · Base commit `eff9b0d`

The Brandmotion notes already document Spire, Quietude and Riva section by section, and
`SPIRE-PRODUCTIVITY.md` already flags its 3-panel workspace for this route. This file records only the
status- and form-specific details they leave out, the audit, and the decisions.

## 1. New reference findings

| Reference | Frame | Detail | Adopted as |
|---|---|---|---|
| Spire | `SPIRE/frames/01_0p0s.jpg` | Hero status card: coloured dot + small caps state ("IN FOCUS"), a counter ("SESSION 3/4"), one large value, one line of context, a hairline meta row. One card = one state. | Two separate header cards: **Seat data** (where the sessions come from and when the server fetched them) and **WhatsApp alerts** (your sign-up on this device + service note). Never merged, so "fetched" is never read as "we are watching for you". |
| Riva | `RIVA/frames/19_17p5s.jpg` | Booking card: one full-width pill submit, and a single reassurance line directly beneath it ("Free cancellation up to 7 days…"). | Alert form: full-width submit, the existing "turn off any time / acceptance ≠ delivery" wording directly beneath it. |
| Quietude | `QUIETUDE/frames/11_9p0s.jpg` | One pill row filter beside the title. | Session status pills on one row under search and selects (kept from the current page). |

Assets (viewed, not chosen by name):
- `eurobangla-cents-exam.jpg` shows a **paper exam in a hall**: wrong for @CASA, which is taken at home on a laptop.
- `eurobangla-computer-science-lab.jpg` shows group work in a lab: also not an at-home exam.
- `eurobangla-application-workspace.jpg` shows a home desk with laptop, calendar and documents: the closest
  match. It replaces the exam-hall image as the header poster. The header video (`cents-exam-loop.mp4`) is
  CMS-managed and left as is; it only plays from 1024px with motion allowed.

## 2. Audit (verified before editing)

| Area | Finding |
|---|---|
| H1 / first viewport | Root layout skips the global header for this route; the page drew its own hero, H1, a large exam-hall image and a 4-tile strip. Data source and "last checked" sat below the tiles. |
| "Live" honesty | Sessions come from a server-side cache: CISIA calendar → mirror → saved baseline, refetched at most every 2 minutes; the open page re-reads it every 60 s while visible. "Last checked" was a client clock: after **Refresh** it showed *now* even when the server returned the cached copy or the baseline. |
| Monitoring vs notification | The production-cron caveat ("background monitoring currently unconfirmed") sat inside the alert section only; nothing at the top separated seat data from alert delivery. |
| Form on phones | 14px inputs (iOS zoom), no `autocomplete`, no `inputMode`, generic error box not tied to fields, 16px checkbox. |
| Floating collision | The "newly detected" toast was fixed bottom-right, on top of the help-bot button (phones and desktop). |
| Palette | Legacy `--ink-*`/`--bg-*` aliases, Tailwind emerald/amber/rose literals, serif headings. |

## 3. Decisions

| Area | Decision |
|---|---|
| Header | `PageVideoHero` (compact, single H1) rendered in the route; its children are the two status cards. Default subtitle and poster updated for this route only. |
| Seat data card | Source label from `liveSource`/`liveCached` (CISIA, cached CISIA copy, mirror, saved baseline, checking), with tone; time shown is the server `fetchedAt` in the visitor's clock, or "not available". Explains the 2-minute server copy / 60-second page refresh. Refresh + official calendar. |
| Alerts card | "On for this device" / "Not set up" from the existing saved state, plus the existing production-monitoring caveat. Link to the form. |
| Order | 01 Sessions (counts, filters, cards) → 02 WhatsApp alerts → 03 Check your programme (lookup + three facts) → next steps. |
| Session cards | Seat count is the largest element; status via shared `StatusBadge`; registration close and city in a hairline row; "Book on CISIA" only when bookable. |
| States | Loading line while the first fetch runs; amber banner when the source is the baseline or an error; existing empty state. |
| Form | 16px/48px fields, `autocomplete` name/tel/email, `inputMode="tel"`, error linked to the form with `role="alert"`, 20px consent checkbox, reassurance line under submit. Submission, honeypot, consent check, phone normalisation, API body, success/unsubscribe flow and `localStorage` keys unchanged. |
| Toast | Bottom-left above the mobile nav, clear of the help bot; bottom-left on desktop. |
| Colour | Shared tokens and `StatusBadge` only. |

## 4. Preserved (not touched)

`src/lib/cents.ts` (scraper, sources, cache, filters), `src/lib/seat-alerts-api.ts`, `seat-alert-delivery.ts`,
`seat-alerts-phone.ts`, `/api/seat-alerts/register` contract (`full_name`, `name`, `phone`, `email`, `consent`;
`action: "unsubscribe"`), server cron schedule, D1/Supabase/WACRM code. Existing copy kept verbatim where it
carries a fact: €55 CISIA fee, 2:00 PM CET/CEST registration close, consent text, production-cron caveat.

## 5. Results (own dev server, live CISIA source, 13 Dec 2026)

- Source resolved to the official CISIA calendar: 5 @CASA sessions, all "Registration Closed", 0 bookable — rendered
  as published, nothing invented. First load on a cold dev server stayed on "Checking…" for ~20 s, which the page
  now says honestly instead of showing a time.
- 1440×900: header, both status cards and the chapter start in the first viewport; page 4,892px.
  768×1024: 7,187px. 390×844: 10,745px; the first screen shows title, purpose and the seat-data card.
  No horizontal overflow at any width; one H1.
- Form (fetch stubbed in the page, no provider call): missing consent and an invalid number show linked
  `role="alert"` errors without a request; a valid submit posted exactly `{full_name, name, phone, email, consent}`
  with the normalised number; success screen, header card ("Alerts on for this device") and `eb_cents_subscriber`
  updated; unsubscribe posted `{phone, action: "unsubscribe"}` and cleared both.
- Fields 16px / 48px; toast at 12–322px vs help bot at 334–378px on a 390px screen, above the bottom nav.
- Contrast: links 5.41, badges 6.87, secondary text 7.18–7.56, labels 17.74. Focus: 2px #9A4319 ring.
- Tests: `src/routes/cents-seat-tracker.test.tsx` (new, 4; CEnT-S source and `fetch` mocked, global network
  isolation active), H1 guard extended; with `cents`, `seat-alerts-api`, `seat-alert-delivery`,
  network-isolation, routing, CMS and header suites: 90 passed. `tsc`, ESLint, `vite build` clean.
