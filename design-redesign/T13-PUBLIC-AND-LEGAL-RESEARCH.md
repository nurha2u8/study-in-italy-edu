# T13 — Public, authentication and legal pages

Scope:
- `/login`, `/visitors`, `/privacy-policy`, `/terms`;
- homepage consistency (reviews card, consultation labels);
- header and footer consultation labels;
- CIMEA links in the footer and the chatbot knowledge.

Sources were read on 14 December 2026. This builds on the Brandmotion notes and `T00-DESIGN-BASELINE.md`.

## 1. Observed reference patterns

| Reference | Observed |
|---|---|
| GOV.UK Design System — `/patterns/sign-in/` | **404**: the page no longer exists. The closest live pattern, **Passwords** (`/patterns/passwords/`), was used instead. |
| GOV.UK Design System — Passwords | Let users paste passwords. Do not reveal whether the username or the password was wrong. Do not keep the entered password after a failed attempt. Allow 5–10 attempts before locking. Explain any restrictions. Show/hide is handled by the Password input component. |
| GOV.UK Service Manual — Privacy notices | **404**. Not used. |
| GOV.UK — Content design (`/guidance/content-design`) | Redirects to "Writing to GOV.UK standards": plan from user needs, write plainly, and organise long content so people can find their part. This is an index page only. |
| Linear — Log in | One heading ("Log in to Linear"), one column of full-width options and a single help line ("Don't have an account? Sign up"). No marketing, badges or security slogans on the page. |

## 2. Audit of this project

| Area | Finding |
|---|---|
| `/login` | Calls `/api/portal/me` (redirects an active session) and `POST /api/auth/login`. Students sign in with portal ID, email or phone; staff with email. The server returns one generic "Invalid credentials". It locks an **IP** for 15 minutes after 5 failed attempts and gives a 24-hour session cookie. The edge also redirects signed-in users away from `/login`. |
| `/login` copy | "256-Bit SSL Encrypted Portal Gateway", "Anti-DDoS, brute-force rate-limiting & session isolation active" and "enrolled paid students" are marketing claims, not things the page can show. The 429 message says "Account locked", but the lock is per IP. There is no reset flow: "Forgot password?" opens WhatsApp to the team, which is a real human path. |
| `/login` form | Labels are not tied to the inputs (no `htmlFor`). Errors are not announced. The password is kept after a failure. The show/hide control is a 16px icon-only target. |
| `/visitors` | **Staff-only at the edge** (`src/server.ts`): no session or a student session is redirected to `/login`. Its metadata says "Public daily visitor … statistics", and its header says "Platform Transparency". **`GET /api/analytics/summary` has no authentication**, so the aggregate figures are public through the API even though the page is not. Recorded, not changed. |
| `/privacy-policy` | Four short sections, "Last updated: December 4, 2026". The consent statement is accurate (`VisitorTracker` only sends page views after "Accept All"). **Possibly incomplete — for the final review, not rewritten here:** it does not mention:<br>• the student portal (documents stored privately in Google Drive, metadata in Supabase, encrypted university-portal credentials);<br>• staff WhatsApp alerts for uploads;<br>• consultation and eligibility leads being added to the CRM at wp.alii.uk;<br>• public reviews storing name and country;<br>• any processors (Supabase, Google, Cloudflare, Meta/WhatsApp, the CRM);<br>• retention periods. |
| `/terms` | Four sections, consistent with the guidance pages (no guaranteed admission or visa). No problems found. |
| Homepage | The card says "Read reviews from students who navigated Italian admissions…" and "Read Student Reviews", but no reviews are published (`listReviews` returns `[]`). The consultation section eyebrow says "Free consultation". The FAQ answer "The first consultation is 100% free with no commitment" is a business statement that nothing in the project records. It is **flagged for the owner, not rewritten**. |
| Header and page-header buttons | "Free consultation" (desktop and mobile header). "Book Free Consultation" on `/` and `/eligibility`; "Book Document Review" on `/checklist`. There is no booking system. |
| CIMEA links | Footer "CIMEA" pointed to `www.cimea.it` (the institutional site). The chatbot knowledge said CIMEA statements are "issued online by … (cimea.it)". The online request service is **CIMEA Diplome, `https://cimea-diplome.it/`**, so both were corrected. `src/data/guides.ts` deliberately links both the CIMEA site ("CIMEA official site", "services & fees") and Diplome, so it was left as it is. |
| Chatbot content (outside this task) | `bot-knowledge.ts` still states "IELTS 6.0 mandatory" for the Dhaka embassy (its tests assert it). The embassy's 10 June 2026 notice does not say this (see T11). **Recorded for the final review.** |

## 3. Decisions
1. **Login** follows the Linear and GOV.UK patterns. One clear task under the shared header H1.
   - Labelled fields with autocomplete; pasting allowed.
   - A 44px "Show/Hide" text toggle with `aria-pressed`.
   - Errors announced with `role="alert"` and focus returned to the password field.
   - The password is cleared after a failed attempt.
   - A 429 is shown as "too many failed attempts from this connection — try again in 15 minutes".
   - Factual help instead of slogans: who can sign in, what happens next, how to get a password reset (WhatsApp to the team).
   - The API calls, payload, redirects, honeypot and session check are unchanged.
2. **Visitors** keeps its edge protection. Its metadata and header now say it is a staff report (noindex). The signed-out path is the edge redirect to `/login`, where the page explains that staff tools need a staff account. No query-string handover was added, because that would change the edge redirect.
3. **Legal pages** use one shared reading layout:
   - "Last updated" kept;
   - an "On this page" list;
   - a reading width of about 68 characters;
   - tokens, visible link underlines and focus.

   The **text of every section is unchanged.**
4. **Homepage and site labels:**
   - The reviews card now says what the page actually contains: students' own words, published when shared.
   - "Free consultation" and "Book …" become "Talk to an adviser" or "Ask an adviser".
5. **CIMEA** links point to the Diplome service where the reference is to requesting statements.
