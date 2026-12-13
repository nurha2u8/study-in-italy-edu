# T11 — Student guidance research

Scope: `/checklist`, `/eligibility` and `/erasmus`.

Builds on the Brandmotion notes, `T00-DESIGN-BASELINE.md` and the earlier financial and visa reconciliations (`TASK-11B.1.1`, `TASK-11B.1.2`). Those are not repeated here.

All sources were read on **13 December 2026** with the built-in browser.

## 1. Observed patterns (UX only)

| Reference | Observed |
|---|---|
| Universitaly — First steps (`universitaly.it/en/first-steps`) | One ordered path. Each step is a heading with a short paragraph and a single link: find a programme → check entry requirements → Italian language → check the visa → contact the institution → pre-enrol on Universitaly → apply for the visa → permit of stay → finalise enrolment. No decoration and no checkboxes. |
| Universitaly — International students (`/en/studenti-stranieri`) | A dense legal preamble that sets out who decides what (institution, consulate, Ministry of the Interior), then deadlines, then annexes and forms as plain links. |
| European Commission — Studying abroad | Short sections: who can apply, duration, costs, recognition. "There's no central application form" is stated plainly. |
| EC Programme Guide — Higher education mobility | Long reference page. The facts sit in prose and tables (grant ranges, country groups, top-ups). Hard to scan without a summary. |
| GOV.UK — Student visa documents | "You must provide" and "You may also need to provide" as two separate lists. A step-by-step sidebar shows where you are. The page defers to the full guidance for the exhaustive list. |

## 2. Verified information (official sources)

### Universitaly — procedures for AY 2026/27 and 2027/28
- **Visa decision:** the visa decision belongs exclusively to the embassy or consulate.
- **Pre-enrolment validation:** a validated pre-enrolment does not guarantee a visa appointment or a visa.
- **Migration risk:** the consulate also assesses migration risk.
- **Qualifications:** the evaluation of foreign qualifications belongs exclusively to the institution (L. 148/2002).
- **Supporting documents:** documents from embassies or other bodies are not binding on the institution.
- **Visa deadlines for degree programmes:** 30 November 2026 (2026/27) and 31 October 2027 (2027/28). Institutions may set earlier dates.
- **Pre-enrolment channel:** pre-enrolment goes only through Universitaly, which is free.

### Universitaly — First steps
- **Sequence:** the sequence above.
- **Letter of eligibility:** issued by the institution when it evaluates the application positively.
- **Permit of stay:** apply within 8 working days of arrival on a type D study visa.
- **Teaching language:** most undergraduate programmes are taught in Italian.

### Embassy of Italy in Dhaka — notice of 10 June 2026
- **Appointments:** VFS Global emails students registered on Universitaly.
- **Sponsors:** the embassy accepts economic guarantees from the applicant, parents, grandparents, siblings, uncles and aunts, or cousins.
- **Language certificates:** accepted from globally recognised institutes or universities, stating all four skills.
- **Recognition:** a CIMEA certificate or a Declaration of Value is required.
- **Deadline:** last day 30 November 2026.
- **Inconsistency in the notice:** the English text calls that day "Thursday" and the Bengali text "Monday". The date is a Monday.

### European Commission — Studying abroad and the Programme Guide
- **Eligibility:** for students enrolled at a participating institution.
- **Duration:** 2–12 months per study cycle (24 months for single-cycle programmes).
- **How to apply:** there is no central application.
- **Fees:** no tuition, registration or exam fees at the host.
- **Grant ranges (European mobility):** €292–606 a month, or €348–674 to a higher-cost country.
- **Top-up:** €250 a month for students with fewer opportunities.
- **Bangladesh:** a Region 5 "third country not associated to the programme".
- **Incoming students from Regions 1–3 and 5–12 to Group 1 countries (Italy):** €900 a month.
- **Agreements:** an inter-institutional agreement between the two institutions is required.

### EC Programme Guide — Erasmus Mundus
- **Scholarship amount:** €1,400 a month × the length of the programme.
- **What it covers:** travel, visa, installation and subsistence.
- **Fees:** no application fees, and no tuition for scholarship holders.
- **Consortium:** at least 3 institutions in 3 countries.

### EACEA — Erasmus Mundus catalogue
- **Application window:** most programmes take applications between October and January.
- **Scholarships:** not every programme still offers them.
- **Where to apply:** through each programme's own website.

### MAECI — financial means
- **Minimum:** €10,179.85 a year for AY 2026/27 and 2027/28 university-enrolment visas (already verified in `TASK-11B.1.2`).
- **Sponsor lists differ:** the VFS checklist and the embassy notice list sponsors differently. The page says so and does not choose between them.

## 3. Audit — problems found and how they were resolved

| Where | Problem | Resolution |
|---|---|---|
| `/checklist`, checklist generator | "IELTS 6.0 is mandatory for the Embassy" — **not in the embassy notice**, which accepts certificates from recognised institutes *or universities* stating the four skills. | Replaced with the notice's wording. Removed everywhere in scope. |
| Checklist generator | CIMEA "accepted by all 47 Italian public universities" — no source. | Now: the embassy asks for CIMEA or DOV, and some universities ask for one. |
| Checklist generator | "Upload your admission letter and request embassy pre-enrolment validation" — wrong actor. | The student submits pre-enrolment; the university validates it; validation is not a visa decision. |
| Checklist generator | Passport "6 months" and "A4 photocopy set" — could not be checked (the VFS PDF was unreadable: 403 to fetch, blank in the viewer). | Replaced with "follow the current VFS checklist". |
| Checklist generator | Permesso "within 8 days". | "Within 8 working days" (Universitaly). |
| Checklist generator | "Book your appointment at VFS". | VFS emails Universitaly-registered students. |
| Checklist generator | The AI step was labelled "⭐ AI Personalized Advisor Guidance". | "Assistant suggestion (not official guidance)", shown with a dashed border and a note. |
| `/checklist` | Progress ring and bar implied completion. Ticks are not saved anywhere. | The progress label now says "ticked as prepared by you". The page states that ticks stay on the page, clear on reload, and are not approvals. |
| `/checklist` | Fake timed "Retrieving official guidelines…" messages. | Removed. |
| Page-header defaults for `/checklist` | "MoFA apostille". | Removed; the header now describes the official stages. |
| `/eligibility` hero | "mandatory IELTS 6.0 Embassy rules … in 60 seconds". | Rewritten. |
| `/eligibility` comparison | "Below the typical minimum competitive threshold", "credentials align well" when nothing is published, and "holistic evaluation". | Factual wording. Fit labels changed: "Meets published requirements" → "No published minimum missed". |
| `/eligibility` | "Profile readiness" ring scored how many form fields were filled in. | Removed. |
| `/erasmus` | "100% Fully Funded" and "€1,000–3,000 travel grant". The current guide includes travel in the €1,400. | Corrected. |
| `/erasmus` | "Pick 3 programmes" — not in the current Programme Guide. | Removed. |
| `/erasmus` | Exchange grant "€350–600" and "+€400 top-up". | €292–606 / €348–674 and €250. |
| `/erasmus` | Erasmus+ presented as a scholarship route on a "scholarships" page with no audience distinction. | The page now separates full degree, exchange and Erasmus Mundus. It explains what each means for a student at a Bangladeshi university. |
| `/erasmus` | MAECI "€900/month", PhD "3-year", and the call link `studyinitaly.esteri.it/en/call-for-procedure`. | The link returns 404 and the amounts could not be verified. The page now points to the Study in Italy site and the current call, with no figures. |
| `/erasmus` | Invest Your Talent in Italy: `postgradinitaly.esteri.it` does not resolve, and "guaranteed internship at Ferrari, Eni…" has no source. | Removed. |
| Erasmus hero | "fully funded EU exchange semesters". The "Explore Scholarships" call to action framed Erasmus as a scholarship. | Rewritten. The call to action now asks "Applying for a full degree?" and links to `/eligibility`. |

## 4. Design decisions
1. **One guidance suite.** A shared switcher (Eligibility · Checklist · Erasmus+) and a shared vocabulary: every rule is tagged *General guidance*, *University decides*, *Programme-specific* or *Embassy decides*. This is the Universitaly preamble turned into visible labels.
2. **Long-form layout.** An "On this page" list sits in a sticky left rail on desktop and becomes a horizontal scroll row on mobile. Sections use H2 headings under the single header H1.
3. **Checklist structure.** The five stages follow Universitaly's order. Each stage has "You need" and "Only in some cases" lists (the GOV.UK pattern) and a source line. The personal checklist keeps the existing server generator, checkboxes, copy and print.
4. **Verified content in one place.** Everything lives in `src/data/student-guidance.ts`, with a `checked` date. The visa deadline shows "now closed" once its date has passed.
5. **Erasmus leads with the distinction.** The page opens with a callout that Erasmus+ is not a degree scholarship, then a three-route comparison (a table on desktop, stacked lists on mobile). Facts are tied to the Programme Guide, and a "common misunderstandings" section answers the usual confusions.
6. **Assets:**
   - `eurobangla-application-deadlines` is the `/checklist` header poster (a preparation desk).
   - `eurobangla-admissions-consultation` is the `/eligibility` header poster (guidance conversation).
   - `/erasmus` keeps its arrival image. `scholarship-financial-planning` was not used, because it would suggest funding on a page that must not promise it.
   - `application-workspace` is already the student-portal poster.
   - No images inside the content.

## 5. Not changed
- **Back end and services:** server-function contracts (`generateChecklist`, `checkEligibility`), the readiness scoring and CRM tags, the eligibility lead endpoint, the student portal, Drive, auth, DSU data, university data, the scrapers and the database.
- **Comparison logic:** the eligibility comparison logic is unchanged; only its explanation strings were reworded.
- **Known limitation:** the readiness score still counts an unstarted ISEE as "Missing" although DSU is optional. Fixing that would change `readiness.ts` scoring and lead tags, so it is left for a separate task.
