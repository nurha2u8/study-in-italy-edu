# TASK 11B.1.2 — MAECI Financial Threshold Reconciliation Report

**Branch:** `recovery/task-11-visa-threshold-correction` (branched from `a02263d`)  
**Scope:** Reconcile official MAECI national financial resource requirements (`€10,179.85/year` for AY 2026–2027 and 2027–2028 university-enrolment visas) with the VFS Global Bangladesh documentary checklist, scholarship rules, sponsor discrepancy, and historical 30 November 2026 deadline.  
**Status:** Complete — public pages, chatbot knowledge, regression tests, Playwright verification, and sequential `tsc`/`lint`/`test`/`build` checks passing.

---

## 1. Authoritative Sources Reconciled

1. **MAECI Official National Requirement:**  
   `https://www.esteri.it/en/ministero/sportello_info/domandefrequenti/studiare-in-italia/` (*"What financial resources do I need to prove to obtain a student visa?"*)  
   - **Academic-year & visa-type scope:** Academic years **2026–2027 and 2027–2028**, **university-enrolment student visa**.  
   - **Minimum financial resources:** **€10,179.85 per year** (demonstrated for the first year for multi-year courses).
2. **VFS Global Bangladesh University Pre-Enrolment Checklist (Documentary Evidence):**  
   `https://visa.vfsglobal.com/one-pager/italy/bangladesh/english/pdf/STUDY-VISA-University-pre-enrolment_updated.pdf`  
   - Applicant's personal bank statements covering **12 months**.  
   - Sponsor's personal bank statements covering **12 months**.  
   - Supporting proof of financial solvency and justifiable sources of funds.  
   - Repatriation funds (which may be demonstrated through a return ticket).  
   - Scholarship assignment does **not** exempt applicants from proving financial means.
3. **Embassy of Italy in Dhaka Notice (10 June 2026):**  
   `https://ambdhaka.esteri.it/it/news/dall_ambasciata/2026/06/comunicato-avviso-per-i-richiedenti-visto-per-studio/`

---

## 2. Old vs Corrected Statements

| Topic | Task 11B.1.1 Wording | Reconciled Task 11B.1.2 Wording |
|---|---|---|
| **Annual Financial Threshold** | Stated `"no fixed euro threshold"` and referenced `€6,079.45/year` (Directive 1.3.2000) | States official **MAECI** minimum of **€10,179.85/year** specifically scoped to **AY 2026–2027 and 2027–2028 university-enrolment student visas** (first year for multi-year courses), paired as complementary with VFS Bangladesh's 12-month documentary evidence (`€6,079.45` and `"no fixed euro threshold"` removed). |
| **Scholarship Treatment** | Stated scholarship does not exempt applicant from financial means | Retained and clarified: disclose and document any scholarship; receiving or expecting a DSU award does **not** replace proof of financial capacity. |
| **Sponsor Discrepancy** | Noted discrepancy between 10 June 2026 Embassy notice and VFS checklist | Preserved explicit distinction: **10 June 2026 Embassy notice** (parents, grandparents, siblings, uncles/aunts, cousins) vs **VFS checklist** (parents, qualifying Italian-resident sponsors, qualifying institutions/authorities); applicants must confirm sponsor category with Embassy/VFS before applying. |
| **Historical Deadline** | Unverified `31 October 2027` remained in `bot-knowledge.ts:199` | Removed `31 October 2027`; marked **30 November 2026** (from the 10 June 2026 Embassy notice) explicitly as a **historical deadline for that cycle**, directing users to the latest Embassy announcements for subsequent cycles. |

---

## 3. Files Modified

- [src/data/guides.ts](file:///c:/Users/Asus/Music/study-in-italy-edu/src/data/guides.ts) (added MAECI FAQ link + reconciled `application-requirements-documents` & `student-visa`)
- [src/routes/checklist.tsx](file:///c:/Users/Asus/Music/study-in-italy-edu/src/routes/checklist.tsx) (added MAECI FAQ link card)
- [src/lib/checklist.functions.ts](file:///c:/Users/Asus/Music/study-in-italy-edu/src/lib/checklist.functions.ts)
- [src/data/faq.ts](file:///c:/Users/Asus/Music/study-in-italy-edu/src/data/faq.ts)
- [src/routes/cost-calculator.tsx](file:///c:/Users/Asus/Music/study-in-italy-edu/src/routes/cost-calculator.tsx)
- [src/components/HomeExtras.tsx](file:///c:/Users/Asus/Music/study-in-italy-edu/src/components/HomeExtras.tsx)
- [src/lib/bot-knowledge.ts](file:///c:/Users/Asus/Music/study-in-italy-edu/src/lib/bot-knowledge.ts) (both `BOT_SYSTEM_PROMPT` and English/Bengali `generateSmartEducationalFallback` consumed by `src/lib/bot-api.ts`)
- [src/lib/bot-api.test.ts](file:///c:/Users/Asus/Music/study-in-italy-edu/src/lib/bot-api.test.ts)
- [src/lib/financial-integrity.test.ts](file:///c:/Users/Asus/Music/study-in-italy-edu/src/lib/financial-integrity.test.ts)

---

## 4. Verification Results

- **Playwright & `/api/bot` (`1440×900`):**
  - `/guides/student-visa`: `has10179: true`, `has12Months: true`, `has6079: false`, `hasNoFixedThreshold: false`, `hasMaeciLink: true`, `hasVfsPdf: true`, `hasOverflow: false`.
  - `/checklist`: `hasMaeciLink: true`, `hasVfsPdf: true`, `has6079: false`, `hasNoFixedThreshold: false`, `hasOverflow: false`.
  - `/cost-calculator` & `/guides`: `has6079: false`, `hasNoFixedThreshold: false`, `hasOverflow: false`.
  - `POST /api/bot` (`"how much bank balance is required for Italy student visa?"`): `status: 200`, `has10179: true`, `hasAyScope: true` (`2026–2027 and 2027–2028`), `has12Months: true`, `hasScholarshipNonExemption: true`, `hasHistoricalDeadlineNote: true`, `hasNoFixedThreshold: false`.
  - Screenshots saved in `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task11b1-2\`.
- **Sequential Suite (after final edit):**
  - `npx tsc --noEmit` — **PASS** (`0` errors)
  - `npm run lint` — **PASS** (`0` errors, `8` pre-existing warnings in unrelated files)
  - `npm test` — **PASS** (`31` test files, `328/328` tests passed)
  - `npm run build` — **PASS** (Vite client + Nitro SSR build succeeded)

### Outstanding Uncertainties
- Embassy of Italy in Dhaka submission deadline and any updated sponsor circular for the AY 2027–2028 cycle have not yet been published and must be checked directly when announced.
