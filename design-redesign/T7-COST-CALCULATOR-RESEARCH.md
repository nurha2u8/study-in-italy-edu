# T7 — /cost-calculator research and design decisions

Date: 2026-12-13 · Branch `recovery/local-sync-2026-12-12` · Base commit `765794c`

The Brandmotion notes (`brandmotion-analysis/*.md`) already cover Spire, Quietude and Terrace section by
section. Only Terrace has a calculator; this file records the calculator-specific details they do not
spell out, the audit of the current page, and the decisions.

## 1. New reference findings

| Reference | Frame | Detail | Adopted as |
|---|---|---|---|
| Terrace | `TERRACE/frames/14_12p0s.jpg` | Inputs left, one result card right. The card leads with **one large figure** ("Estimated monthly"), a 2-segment donut showing its composition, then a 3-column legend with colour dots (principal / interest / total) and one action. | Result panel: one large yearly figure, a 2-segment bar (fees vs living) with matching legend dots, then the secondary totals. A bar instead of a donut: it reads at 360px wide and needs no angle judgement. |
| Terrace | `TERRACE/frames/13_11p0s.jpg` | The disclaimer sits **beside the figure** ("An estimate with today's average…"), not in a footer. | "Estimate, not a quote" line directly under the big figure; source links stay at the end. |
| Terrace | same | Each slider label shows its current value on the right in the display face. | Each money field shows its period on the right, and monthly fields show the yearly equivalent under the input. Sliders rejected: costs have no sensible range and must accept exact amounts. |
| Spire | `SPIRE/frames/10_8p0s.jpg` | Hairline figure strip, each number with one line of explanation. | Secondary totals (per month, before you arrive, whole programme) as a hairline list, not cards. |
| Quietude | `QUIETUDE/frames/11_9p0s.jpg` | One pill row for a single choice. | Programme length as a 1–6 year pill row (radio group). |
| All three | — | Dark "island" for the tool. | Rejected: the daylight system stays; the result panel is a white surface with a hairline border. |

Asset: the header poster stays `eurobangla-scholarship-financial-planning` (desk, calculator, notebook — the
most relevant image in `design-reference-assets/`). The body image (`applicationDeadlines`) is removed: it
pushed the tool down and is about deadlines, not money.

## 2. Audit of the current page (verified before editing)

| Finding | Verified |
|---|---|
| Oversized hero pushes the tool below the fold | Yes. The root layout skips the global header for this route, so the page draws its own hero + H1 with a large image. 1440×900: first input at 649px, first result at 690px. 390×844: first input at **1,008px**, first result at **2,925px**; page 6,230px. |
| Separate palette | Yes: 11 private hex colours (`#18181B`, `#B4532A`, `#E6DFD3`, `#57534E`, `#FAF7F2`, `#F0EAE0`, `#065F46`, `#F4EFE6`, `#78716C`, `#44403C`, `#A8A29E`) and serif headings instead of the display face. |
| ~121 hard-coded colours | Yes: exactly 121 occurrences. |
| Results need clearer presentation | Yes: three equal-weight cards titled "1./2./3." plus a formula sentence; no visual composition; no total for the programme. |
| Also found | Inputs use 14px text (iOS zooms on focus) and 38px height; no study-length input; header default copy promises "EUR and BDT with DSU offsets", but there is no BDT conversion and the tool deliberately never subtracts DSU. |

## 3. Decisions

| Area | Decision |
|---|---|
| H1 | `PageVideoHero` rendered in the route (compact), as on /deadlines and /scholarships; body starts at H2. Default title/subtitle corrected to what the tool does. |
| First viewport | Tool starts directly under a compact header. Desktop: inputs left (7/12), sticky result panel right (5/12). |
| Input groups | Five numbered fieldsets: 1 University & programme length · 2 Yearly fees · 3 Monthly living · 4 Before you arrive · 5 Scholarship (optional). |
| Fields | 16px text on phones, 44px height, `inputMode="decimal"`, € prefix, period on the right, monthly fields show "= €X a year". Same sanitising function as before. |
| Study length | New input, 1–6 years (default 2). New pure helper `projectProgrammeTotal` = recurring yearly × years + one-time setup; refundable deposit shown apart. Existing `calculateBudgetBreakdown` untouched. |
| Results | Big yearly figure + monthly equivalent → fees/living bar with legend → before-you-arrive (setup + refundable deposit) → whole-programme total. Empty state until the first cost is entered. |
| Scholarship | Unchanged semantics: MUR category is a reference only; a confirmed award gives an illustrative balance; neither changes the estimate. |
| Visa means | Separate block, "proof of funds, not a cost", with the same MAECI figure and caveats. |
| Phones | A live total strip sticks above the bottom nav while the inputs are on screen, with a link to the full breakdown. |
| Reset | One "Start over" button in the result panel; it also resets programme length. |
| Colour | Only shared tokens (`--foreground`, `--muted-foreground`, `--primary`, `--primary-text`, `--surface`, `--surface-subtle`, `--background`, `--border-subtle`, `--border-strong`, status tokens). |

## 4. Financial content preserved (no value changed)

`calculateBudgetBreakdown`, `sanitizeNonNegativeAmount`, `roundEur`, `formatEur`, `parseKnownApplicationFee`,
`buildCalculatorUniversities`, `MAECI_VISA_FINANCIAL_REFERENCE` (€10,179.85), `MUR_DSU_REFERENCE_MINIMUMS`
(€7,171.11 / €4,190.71 / €2,890.16, MUR DD n. 175, AY 2026/27), `CIMEA_DIPLOME_REFERENCE` (€150 / €300).
No tuition, rent, exchange rate or university charge is pre-filled except the application fee the
directory already parsed.

## 5. Limitations

- No verified city rent or living benchmarks exist in the project (`city-life.json` has none), so all
  living costs stay user-entered.
- Programme total assumes the same costs every year; fees and rent can change.
- No BDT conversion: the project has no sourced exchange rate.

## 6. Results (local dev server)

| Width | First input (was) | First result (was) | Page height (was) | Notes |
|---|---|---|---|---|
| 1440×900 | 588px (649) | 558px (690) | 3,204px (2,711) | Tool and estimate in the first viewport; result panel sticky. |
| 768×1024 | 517px | — | 4,367px | Single column; live total strip shown. |
| 390×844 | 571px (1,008) | live strip from the first input; full panel 3,360px (2,925) | 6,246px (6,230) | Inputs 16px / 44px; "Breakdown" jumps to the panel. |

- No horizontal overflow at any width. One H1; eight H2s.
- Recalculation checked in the browser with the existing test fixture: €10,456/yr, €871.33/mo, €1,693 before
  arrival, €21,805 for 2 years, €32,261 for 3; DSU reference and a €4,000 confirmed grant leave the estimate
  unchanged (illustrative €6,456). Start over clears inputs, keeps the directory application fee, resets to 2 years.
- Contrast: step index, kicker and links 5.41; secondary text 6.64–7.56; labels 17.74. Focus: 2px #9A4319 ring,
  including on the visually hidden programme-length radios.
- Hard-coded hex colours in the route: 121 → 0.
- Tests: `src/routes/cost-calculator.test.tsx` (new, 5), `src/lib/cost-calculator.test.ts` (+1), H1 guard extended;
  535 passed / 2 skipped across lib, routes and component suites. `tsc`, ESLint and `vite build` clean.
