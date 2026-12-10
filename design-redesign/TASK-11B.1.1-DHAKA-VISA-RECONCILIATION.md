# TASK 11B.1.1 — Bangladesh Student Visa Checklist Reconciliation Report

**Branch:** `recovery/task-11-visa-checklist-reconciliation` (branched from `0549332`)  
**Scope:** Reconcile Bangladesh-specific Italian student visa financial, sponsor, scholarship, and official document links across guides, checklists, FAQs, cost calculator, portal checklist labels, and chatbot knowledge.  
**Status:** Complete — all pages, official links, regression tests, Playwright verification, and sequential `tsc`/`lint`/`test`/`build` checks passing.

---

## 1. Official Sources Used

1. **Embassy of Italy in Dhaka — Notice dated 10 June 2026:**  
   `https://ambdhaka.esteri.it/it/news/dall_ambasciata/2026/06/comunicato-avviso-per-i-richiedenti-visto-per-studio/`
2. **VFS Global Bangladesh — Study Visa Information:**  
   `https://visa.vfsglobal.com/one-pager/italy/bangladesh/english/index.html`
3. **VFS Global Bangladesh — Current University Pre-Enrolment Checklist (PDF):**  
   `https://visa.vfsglobal.com/one-pager/italy/bangladesh/english/pdf/STUDY-VISA-University-pre-enrolment_updated.pdf`

---

## 2. Old vs New Claims & Unresolved Source Discrepancies

| Area | Previous Wording | Reconciled Wording | Source Basis |
|---|---|---|---|
| **Bank Statements Duration** | `6-month active bank statement` (`guides.ts`, `student-store.ts`, `bot-knowledge.ts`) | **Applicant AND sponsor bank statements covering the previous 12 months**, plus justifiable sources of funds | VFS Global Bangladesh University Pre-Enrolment Checklist |
| **Fixed Euro Threshold** | Cited `€10,179.85/year` (`guides.ts`, `faq.ts`, `HomeExtras.tsx`, `cost-calculator.tsx`, `checklist.functions.ts`, `bot-knowledge.ts`) or `€6,079.45/year` without noting Bangladesh checklist status | Current Bangladesh pre-enrolment checklist **specifies no fixed euro threshold**. Any `€6,079.45/year` (Directive 1.3.2000) figure is explicitly distinguished as a **general legal reference whose application as a Bangladesh-specific requirement is not confirmed by the current checklist**; `€10,179.85` removed everywhere | VFS Global Bangladesh University Pre-Enrolment Checklist |
| **Repatriation Funds** | Mentioned `"plus return travel"` in passing | Explicitly requires **repatriation funds or return-ticket evidence** | VFS Global Bangladesh University Pre-Enrolment Checklist |
| **Scholarship Exemption** | Omitted or implied scholarship offsets proof of means | Explicitly states **receiving or applying for a scholarship does NOT exempt the applicant from proving financial means** | VFS Global Bangladesh University Pre-Enrolment Checklist |
| **Sponsor Eligibility (Unresolved Discrepancy)** | `"relatives up to 4th degree allowed"` / `"parents"` | **Unresolved discrepancy documented:** The **10 June 2026 Embassy notice** accepts guarantees from **parents, grandparents, siblings, aunts/uncles, and cousins** (including residents/citizens in Italy), whereas the **VFS checklist wording** describes *"immediate family member (or legally residing Italian/foreign national, or recognized institution)"*. Applicants are instructed to follow the latest written Embassy/VFS instructions and confirm sponsor documents directly before applying. | Embassy Dhaka Notice (10 June 2026) vs VFS Bangladesh Checklist PDF |
| **Checklist PDF URL** | Legacy `assets.ctfassets.net/.../Study_-_University_pre-enrolment.pdf` (`guides.ts:154,269`, `checklist.tsx:235`) | Updated to `https://visa.vfsglobal.com/one-pager/italy/bangladesh/english/pdf/STUDY-VISA-University-pre-enrolment_updated.pdf`, plus direct links to the 10 June 2026 Embassy notice and VFS Study Visa portal | Official Embassy Dhaka & VFS Global Bangladesh URLs |

---

## 3. Modified Files & Chatbot Pipeline Trace

- **Chatbot Runtime Trace:** `src/lib/bot-api.ts` imports `BOT_SYSTEM_PROMPT` (sent to AgentRouter) and `generateSmartEducationalFallback` (deterministic offline/fallback response) directly from `src/lib/bot-knowledge.ts`. Updating `src/lib/bot-knowledge.ts` (English & Bengali templates + system prompt) governs both runtime paths.
- **Files Modified:**
  - [src/data/guides.ts](file:///c:/Users/Asus/Music/study-in-italy-edu/src/data/guides.ts)
  - [src/routes/checklist.tsx](file:///c:/Users/Asus/Music/study-in-italy-edu/src/routes/checklist.tsx)
  - [src/lib/checklist.functions.ts](file:///c:/Users/Asus/Music/study-in-italy-edu/src/lib/checklist.functions.ts)
  - [src/components/HomeExtras.tsx](file:///c:/Users/Asus/Music/study-in-italy-edu/src/components/HomeExtras.tsx)
  - [src/data/faq.ts](file:///c:/Users/Asus/Music/study-in-italy-edu/src/data/faq.ts)
  - [src/routes/cost-calculator.tsx](file:///c:/Users/Asus/Music/study-in-italy-edu/src/routes/cost-calculator.tsx)
  - [src/lib/student-store.ts](file:///c:/Users/Asus/Music/study-in-italy-edu/src/lib/student-store.ts)
  - [src/lib/bot-knowledge.ts](file:///c:/Users/Asus/Music/study-in-italy-edu/src/lib/bot-knowledge.ts)
  - [src/lib/bot-api.test.ts](file:///c:/Users/Asus/Music/study-in-italy-edu/src/lib/bot-api.test.ts)
  - [src/lib/financial-integrity.test.ts](file:///c:/Users/Asus/Music/study-in-italy-edu/src/lib/financial-integrity.test.ts)

---

## 4. Verification Results

- **Playwright & `/api/bot` Verification (`1440×900`):**
  - `/guides/student-visa`: `has12Months: true`, `has10179: false`, `has6MonthBankStatement: false`, `hasVfsUpdatedPdf: true`, `hasEmbassyJune2026Notice: true`, `hasOldCtfassetsPreEnrol: false`, `hasOverflow: false`.
  - `/checklist`: `hasVfsUpdatedPdf: true`, `hasEmbassyJune2026Notice: true`, `hasOldCtfassetsPreEnrol: false`, `hasOverflow: false`.
  - `/cost-calculator`: `has10179: false`, `has6MonthBankStatement: false`, `hasOverflow: false`.
  - `POST /api/bot` (`"how much bank balance is required for Italy student visa?"`): `status: 200`, `has12Months: true`, `hasNoFixedThreshold: true`, `hasScholarshipNonExemption: true`, `has10June2026: true`, `has10179: false`.
  - Screenshots saved in `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task11b1-1\`.
- **Sequential Suite (after final edit):**
  - `npx tsc --noEmit` — **PASS** (`0` errors)
  - `npm run lint` — **PASS** (`0` errors, `8` pre-existing warnings in unrelated files)
  - `npm test` — **PASS** (`31` test files, `328/328` tests passed)
  - `npm run build` — **PASS** (Vite client + Nitro SSR build succeeded)
