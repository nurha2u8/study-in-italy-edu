# TASK 11B.2C — Cost Calculator Editorial Redesign & Financial Calculation Integrity

**Date:** 2026-12-11
**Branch:** `recovery/task-11-cost-calculator-editorial` (branched from `e4507a4`)
**Base Commit:** `e4507a4`

---

## 1. Git Preflight & Base Commit

- Repository root: `C:\Users\Asus\Music\study-in-italy-edu`
- Base branch & commit: `recovery/task-11-cities-regions-acceptance` (`e4507a4`)
- Created branch: `recovery/task-11-cost-calculator-editorial`
- Confirmed ancestry includes `e4507a4`, `d6debd2`, `a43fc60`, `9c2ae34`, `a857fcb`, `0d0bfcc`, `a02263d`, and `0549332`.

---

## 2. Original Calculation Audit (`src/routes/cost-calculator.tsx` Before Redesign)

1. **Fabricated `CITY_PROFILES`:** 45+ hardcoded city rent, transit, and grocery figures presented as `"Authoritative living cost benchmarks"` without source URLs or verification dates.
2. **Fabricated tuition tiers:** Hardcoded `€3,890`, `€2,800`, `€2,200`, and `€1,400` annual tuition estimates regardless of ISEE bracket or programme.
3. **Automatic DSU deduction & unsupported claim:** `hasScholarship` defaulted to `true`, automatically subtracted `€7,171/12` from monthly living costs, displayed `"Saves ~€7,800/yr!"`, and added an unverified `~€1,800/yr` canteen meal value.
4. **Unverified pre-arrival & settlement figures:** Hardcoded IELTS (`€190`), CIMEA (`€200`), legalisation (`€150`), flight (`€550`), `Permesso` (`€118`), and `SSN` (`€150`/`€700`), and mixed refundable housing deposits (`2 × monthlyRent`) into `totalSettlementEur`.
5. **Double counting / omission:** Annual tuition was excluded from the main monthly/annual living total, and `First Month Advance Rent` appeared in `settlementItems` alongside monthly rent.
6. **UI & SEO gaps:** Used `Ambient3DBackdrop`, `DepthSection`, `luxury-glass-card`, external Unsplash fallback URL, `prompt()` for BDT rate, lacked `og:url`, and rendered duplicate `PageVideoHero` from `__root.tsx`.

---

## 3. Changed Calculation Assumptions & Formulas

Implemented pure helpers in [cost-calculator.ts](file:///c:/Users/Asus/Music/study-in-italy-edu/src/lib/cost-calculator.ts):
- **User-entered assumptions:** All living, tuition, regional fee, insurance, and non-directory initial costs start at `0` (user-editable) rather than fabricated city/tuition defaults.
- **Directory-backed application fee:** `parseKnownApplicationFee()` pre-fills `applicationFeeEur` only when `calls.json` or `universities.json` states an explicit numeric or `"Free"` fee (e.g., `€50` for PoliMi); `"Check portal"` resolves to `null` (`0` editable).
- **Formulas:**
  - `recurringMonthlyLivingEur = monthlyRentAndUtilitiesEur + monthlyFoodEur + monthlyLocalTransitEur + monthlyCommunicationAndMiscEur`
  - `recurringAnnualLivingEur = roundEur(recurringMonthlyLivingEur * 12)`
  - `recurringAnnualFeesEur = roundEur(annualTuitionEur + annualRegionalAndAdminFeesEur + annualHealthInsuranceEur)`
  - `estimatedRecurringAnnualExpenditureEur = roundEur(recurringAnnualLivingEur + recurringAnnualFeesEur)`
  - `estimatedMonthlyEquivalentEur = roundEur(estimatedRecurringAnnualExpenditureEur / 12)`
  - `nonRefundableInitialCostsEur = roundEur(applicationFeeEur + (requiresCimea ? cimeaFeeEur : 0) + visaAndVfsFeesEur + residencePermitCostsEur + initialTravelEur + otherInitialSetupEur)`
  - `estimatedInitialCashRequirementEur = roundEur(nonRefundableInitialCostsEur + refundableHousingDepositEur)`

---

## 4. Official Financial Source Matrix

| Item | Amount | Period | Scope / AY | Official Source | Status |
|---|---|---|---|---|---|
| MAECI Student Visa Financial Means | `€10,179.85` | Annual (1st year rule for multi-year) | AY `2026–2027` and `2027–2028`, Type D university-enrolment | `esteri.it` Study in Italy FAQ | Officially verified |
| Bangladesh Visa Bank Statements & Repatriation | Documentary (12-month applicant + sponsor statements) | Pre-departure | Bangladesh Type D University Pre-Enrolment | `visa.vfsglobal.com` Bangladesh PDF & `ambdhaka.esteri.it` | Officially verified |
| MUR DSU Reference Minimum — Fuori sede | `€7,171.11` | Annual reference minimum | AY `2026/27`, MUR DD n. 175 | National MUR decree reference | Reference minimum (not guaranteed award) |
| MUR DSU Reference Minimum — Pendolare | `€4,190.71` | Annual reference minimum | AY `2026/27`, MUR DD n. 175 | National MUR decree reference | Reference minimum (not guaranteed award) |
| MUR DSU Reference Minimum — In sede | `€2,890.16` | Annual reference minimum | AY `2026/27`, MUR DD n. 175 | National MUR decree reference | Reference minimum (not guaranteed award) |
| University Application Fees | Varies (`€0`–numeric or `"Check portal"`) | One-time | Per university call | `calls.json` / `universities.json` | Directory-sourced where explicit |

---

## 5. Recurring vs. One-Time Expense Definitions

- **Recurring Annual Costs:** Tuition fees, regional tax/stamp duty, health insurance/SSN (annual inputs) + accommodation & utilities, food, local transit, SIM/internet/essentials (monthly inputs × 12).
- **One-Time / Initial Cash Costs:** University application fee, optional CIMEA fee (only when opted in), visa & VFS fees, residence permit costs, initial travel, translations/attestations, and **separately** refundable housing deposit (never counted as annual rent or permanent expense).

---

## 6. Financial-Proof Separation

- `MAECI_VISA_FINANCIAL_REFERENCE` (`€10,179.85 / year`) is rendered in its own **Visa Financial Means Reference (Separate Proof)** panel.
- Verified in both unit tests and Playwright (`recurringText: "€8,400"`, `visaText: "€10,179.85 / year"`) that the visa proof amount is never added to recurring or initial totals.

---

## 7. DSU Scholarship Treatment

- Default `dsuScenario` is `"none"` (`hypothetical-dsu-box` not rendered).
- Selecting an optional hypothetical scenario (`fuori_sede`, `pendolare`, `in_sede`) computes a separate hypothetical recurring balance (`€8,400 - €7,171.11 = €1,228.89/year`) without altering `estimatedRecurringAnnualExpenditureEur` (`€8,400`), and explicitly notes it is hypothetical until an award is confirmed.

---

## 8. UI & Interaction Redesign (`src/routes/cost-calculator.tsx`)

- Warm ivory editorial design (`#FAF7F2` / `#F4EFE6`, terracotta `#B4532A`, `EDITORIAL_IMAGES.applicationDeadlines`), 8 clear sections, sticky separated summary on desktop, accessible `<label htmlFor>` bindings on all inputs, and `Reset inputs` button.
- Skipped `PageVideoHero` on `/cost-calculator` in `src/routes/__root.tsx` so only one `<h1>` renders.

---

## 9. Screenshots & Viewport Results (Wrangler Preview `http://localhost:4173`)

- Before screenshots:
  - `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task11b2c\before-desktop-1440.png`
  - `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task11b2c\before-mobile-390.png`
- After screenshots (`hasOverflow: false`, `brokenImgs: 0`, `h1s: 1`, `hasVideoHero: false`):
  - Desktop (`1440×900`): `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task11b2c\after-desktop-1440.png`
  - Tablet (`768×1024`): `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task11b2c\after-tablet-768.png`
  - Mobile (`390×844`, `reducedMotion: true`): `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task11b2c\after-mobile-390.png`

---

## 10. SEO & Accessibility Checks

- Single canonical `<link rel="canonical" href="https://it.alii.uk/cost-calculator">` and `og:url = https://it.alii.uk/cost-calculator` (`0` apex `https://alii.uk` links).
- All 5 related routes (`/guides/student-visa`, `/guides/scholarship-dsu`, `/checklist`, `/cities`, `/regions`) verified with `h1s: 1`, `hasOverflow: false`, and single `https://it.alii.uk` canonical.

---

## 11. Automated Tests & Build

- Added [cost-calculator.test.ts](file:///c:/Users/Asus/Music/study-in-italy-edu/src/lib/cost-calculator.test.ts) (5 test suites exercising real calculation helpers, sanitization, CIMEA opt-in, refundable deposits, DSU/MAECI separation, EUR formatting, and SEO).
- `npx tsc --noEmit`: **PASS** (`0` errors)
- `npm run lint`: **PASS** (`0` errors, `7` pre-existing warnings)
- `npm test`: **PASS** (`35` test files, `346/346` tests passed)
- `npm run build`: **PASS** (exit `0`)

---

## 12. Remaining Unverified Costs & Data Gaps

- University-specific standard tuition schedules, regional tax amounts, city-specific rent/food/transit costs, and CIMEA/VFS/Permesso fee updates remain user-entered assumptions because verified per-university/per-city datasets do not exist in the repository.

---

## 13. Explicit Limitations

- Browser verification ran locally against the Wrangler production Worker preview (`http://localhost:4173`), not live production.
- Currency display is standardized to EUR so unverified/static BDT exchange rates are not presented as live market rates.
