# TASK 11B.2C.1 — Cost Calculator Financial Scenario & Calculation Acceptance

**Date:** 2026-12-11
**Branch:** `recovery/task-11-cost-calculator-acceptance` (branched from `c1f0d8f`)
**Starting Commit:** `c1f0d8f`

---

## 1. DSU Scenario Formula & Corrected Behavior

### Finding in `c1f0d8f`
Previously, selecting `fuori_sede` in `calculateBudgetBreakdown()` computed `hypotheticalAnnualAfterDsuEur = 8400 - 7171.11 = 1228.89` directly from the MUR national minimum reference.

### Corrected Behavior ([cost-calculator.ts](file:///c:/Users/Asus/Music/study-in-italy-edu/src/lib/cost-calculator.ts) & [cost-calculator.tsx](file:///c:/Users/Asus/Music/study-in-italy-edu/src/routes/cost-calculator.tsx))
- Selecting `Fuori sede`, `Pendolare`, or `In sede` now displays the **MUR DD n. 175 (AY 2026/27) reference minimum** (`€7,171.11`, `€4,190.71`, or `€2,890.16`) strictly as a separate reference card (`data-testid="mur-reference-card"`), **without** reducing the expenditure total or computing a net-cost estimate from the MUR figure alone.
- Added an optional **Confirmed monetary award (illustrative cash flow)** numeric input (`confirmedMonetaryAwardEur`, defaulting to `€0`). Only when a user enters a positive confirmed monetary award does the UI show an explicitly labelled illustrative cash-flow box (`€8,400 - €4,000 = €4,400 / year`), while `estimatedRecurringAnnualExpenditureEur` (`€8,400`) remains unchanged.

---

## 2. Actual MUR Reference Amount Display

Preserved and source-attributed under **MUR DD n. 175 (AY 2026/27)**:
- **Fuori sede:** `€7,171.11 / year`
- **Pendolare:** `€4,190.71 / year`
- **In sede:** `€2,890.16 / year`

---

## 3. Initial Cash Formula & Exact Exclusions

- **Formula:** `estimatedInitialCashRequirementEur = oneTimeSetupExpensesEur + refundableDepositEur`
- **Included in `oneTimeSetupExpensesEur`:** `applicationFeeEur` + (`requiresCimea ? cimeaFeeEur : 0`) + `visaAndVfsFeesEur` + `residencePermitCostsEur` + `initialTravelEur` + `otherInitialSetupEur`.
- **Separated:** `refundableHousingDepositEur` is tracked separately from permanent one-time setup expenses and never added to recurring annual rent.
- **Explicitly excluded:** First month's recurring rent and living costs (`recurringMonthlyLivingEur`) are NOT included in the initial setup total; the UI now labels card 3 **"3. One-time setup expenses & refundable housing deposit"** and explicitly notes: *"Excludes your first month's recurring rent & living costs (€X/mo), which are tracked in recurring expenditure above."*

---

## 4. CIMEA Fee Behavior

- CIMEA remains opt-in (`requiresCimea: false` by default).
- When opted in, the UI cites `https://cimea-diplome.it/page-services` (`CIMEA_DIPLOME_REFERENCE`) and provides separate quick-select options for **ARDI Verification (`€150`)** and **Comparability & Verification (`€300`)**, explicitly noting they are separate services and not automatically cumulative fees.

---

## 5. Application Fee Handling

- `parseKnownApplicationFee()` pre-fills `applicationFeeEur` only when `calls.json` or `universities.json` contains an explicit numeric fee or `"Free"` (`0`).
- `"Check portal"`, `"TBA"`, `"Varies"`, and missing values return `null` (`0` editable).

---

## 6. Formula Regression Results

Verified in [cost-calculator.test.ts](file:///c:/Users/Asus/Music/study-in-italy-edu/src/lib/cost-calculator.test.ts):
- Monthly × 12 + annual fees (`€8,400` example), monthly equivalent (`€871.33` on `€10,456/yr`), one-time expenses, refundable deposit separation, CIMEA opt-in/opt-out, zero/negative/`NaN`/`Infinity`/blank sanitization, MAECI `€10,179.85/yr` separation, MUR category selection never reducing expenditure, and optional confirmed monetary award (`€4,000` → `€4,400/yr` illustrative cash flow while recurring stays `€8,400`).

---

## 7. Playwright Interactions (Wrangler Worker Preview `http://localhost:4173`)

- Filled `€1,200` tuition + `€400/mo` rent + `€200/mo` food + `€95` visa/VFS + `€800` deposit:
  - Selected `fuori_sede`: `mur-reference-card` rendered `€7,171.11 / year`; `recurring-annual-total` remained `€8,400`; `confirmed-award-cashflow-box` remained absent.
  - Entered `€4,000` confirmed monetary award: `confirmed-award-cashflow-box` rendered `€4,400 / year`; `recurring-annual-total` remained `€8,400`.
  - Clicked `Reset inputs`: `recurring-annual-total` returned to `€0`; both `mur-reference-card` and `confirmed-award-cashflow-box` disappeared.

---

## 8. Screenshots & Viewport Checks

Captured on `/cost-calculator` at `http://localhost:4173` (`h1s: 1`, `hasOverflow: false`, `brokenImgs: 0`, `hasVideoHero: false`, canonical & `og:url` = `https://it.alii.uk/cost-calculator`):
- Desktop (`1440×900`): `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task11b2c1\cost-calculator-desktop-1440.png`
- Tablet (`768×1024`): `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task11b2c1\cost-calculator-tablet-768.png`
- Mobile (`390×844`): `C:\Users\Asus\.gemini\antigravity\brain\44c4438d-8746-40f0-815a-1e6a5872b8e8\scratch\screenshots-task11b2c1\cost-calculator-mobile-390.png`

---

## 9. Shared Root Layout Results

Verified across all 9 routes on `http://localhost:4173` (`0` console/page errors, `hasOverflow: false`, `h1s: 1`, single `https://it.alii.uk` canonical & `og:url` on each):
- `PageVideoHero` present (`hasVideoHero: true`): `/`, `/checklist`, `/student` (redirects to `/login`)
- `PageVideoHero` skipped (`hasVideoHero: false`): `/guides`, `/guides/student-visa`, `/guides/scholarship-dsu`, `/cities`, `/regions`, `/cost-calculator`

---

## 10. Sequential Verification Results & Remaining Limitations

- `npx tsc --noEmit`: **PASS** (`0` errors)
- `npm run lint`: **PASS** (`0` errors, `7` pre-existing warnings)
- `npm test`: **PASS** (`35` test files, `346/346` tests passed)
- `npm run build`: **PASS** (exit `0`)
- **Limitations:** Living, tuition, and pre-departure fee inputs remain user-entered assumptions where verified per-university/per-city datasets do not exist; Playwright verification ran locally against the Wrangler Worker preview, not live production.
