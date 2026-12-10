import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { EDITORIAL_IMAGES } from "@/data/editorial-assets";
import {
  buildCalculatorUniversities,
  calculateBudgetBreakdown,
  CIMEA_DIPLOME_REFERENCE,
  createEmptyRecurringInputs,
  createInitialInputsForUniversity,
  formatEur,
  MAECI_VISA_FINANCIAL_REFERENCE,
  MUR_DSU_REFERENCE_MINIMUMS,
  sanitizeNonNegativeAmount,
  type DsuScenarioMode,
  type InitialCostInputs,
  type RecurringCostInputs,
} from "@/lib/cost-calculator";
import { PRODUCTION_ORIGIN } from "@/lib/seo";
import {
  ArrowRight,
  Building2,
  Calculator,
  Coins,
  ExternalLink,
  Info,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";

export const Route = createFileRoute("/cost-calculator")({
  head: () => ({
    meta: [
      { title: "Study in Italy Budget & Cost Calculator | Euro-Bangla" },
      {
        name: "description",
        content:
          "Plan your Italy study budget with separate recurring costs, one-time initial expenses, refundable deposits, MUR DSU reference minimums, and the MAECI €10,179.85/year visa financial-means reference.",
      },
      { property: "og:title", content: "Study in Italy Budget & Cost Calculator | Euro-Bangla" },
      {
        property: "og:description",
        content:
          "Separate recurring annual expenditure, initial cash needs, optional hypothetical DSU scenarios, and MAECI student visa financial-means proof.",
      },
      { property: "og:url", content: `${PRODUCTION_ORIGIN}/cost-calculator` },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CostCalculatorPage,
});

function NumericField({
  id,
  label,
  periodLabel,
  value,
  onChange,
  hint,
}: {
  id: string;
  label: string;
  periodLabel: string;
  value: number;
  onChange: (next: number) => void;
  hint?: string;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-xs font-semibold text-[#18181B]">
          {label}
        </label>
        <span className="text-[11px] font-medium text-[#78716C]">{periodLabel}</span>
      </div>
      <div className="relative">
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#78716C]">
          €
        </span>
        <input
          id={id}
          type="number"
          min={0}
          step="1"
          inputMode="decimal"
          value={value === 0 ? "" : value}
          placeholder="0"
          onChange={(e) => onChange(sanitizeNonNegativeAmount(e.target.value))}
          className="w-full rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] py-2 pl-7 pr-3 text-sm font-medium text-[#18181B] placeholder:text-[#A8A29E] focus:border-[#B4532A] focus:outline-none"
        />
      </div>
      {hint && <p className="text-[11px] text-[#57534E]">{hint}</p>}
    </div>
  );
}

function CostCalculatorPage() {
  const universities = useMemo(() => buildCalculatorUniversities(), []);
  const [selectedSlug, setSelectedSlug] = useState<string>(
    () => universities.find((u) => u.slug === "polimi")?.slug ?? universities[0]?.slug ?? "polimi",
  );

  const selectedUniversity = useMemo(
    () => universities.find((u) => u.slug === selectedSlug) ?? universities[0]!,
    [universities, selectedSlug],
  );

  const [recurring, setRecurring] = useState<RecurringCostInputs>(createEmptyRecurringInputs);
  const [initial, setInitial] = useState<InitialCostInputs>(() =>
    createInitialInputsForUniversity(
      universities.find((u) => u.slug === "polimi") ?? universities[0],
    ),
  );
  const [dsuScenario, setDsuScenario] = useState<DsuScenarioMode>("none");
  const [confirmedMonetaryAwardEur, setConfirmedMonetaryAwardEur] = useState<number>(0);

  const handleUniversityChange = (nextSlug: string) => {
    setSelectedSlug(nextSlug);
    const nextUni = universities.find((u) => u.slug === nextSlug);
    setInitial((prev) => ({
      ...prev,
      applicationFeeEur: nextUni?.parsedApplicationFeeEur ?? 0,
    }));
  };

  const resetAll = () => {
    setRecurring(createEmptyRecurringInputs());
    setInitial(createInitialInputsForUniversity(selectedUniversity));
    setDsuScenario("none");
    setConfirmedMonetaryAwardEur(0);
  };

  const breakdown = useMemo(
    () =>
      calculateBudgetBreakdown(
        recurring,
        initial,
        dsuScenario,
        confirmedMonetaryAwardEur,
      ),
    [recurring, initial, dsuScenario, confirmedMonetaryAwardEur],
  );

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#18181B] pb-24">
      {/* 1. Introduction */}
      <section className="border-b border-[#E6DFD3] bg-[#F4EFE6]/70">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#B4532A]">
                Planning Budget Workspace · EUR
              </p>
              <h1 className="mt-3 font-serif text-3xl font-bold tracking-tight text-[#18181B] sm:text-5xl">
                Study in Italy Budget &amp; Cost Calculator
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#57534E]">
                Estimate your own recurring annual costs and one-time initial expenses using transparent, user-entered assumptions. This tool separates actual spending from refundable deposits, optional hypothetical DSU scholarship scenarios, and the official MAECI visa financial-means proof requirement.
              </p>
              <p className="mt-2 text-xs text-[#57534E]">
                Calculations run entirely in your browser and are planning estimates—not official tuition assessments, city cost guarantees, or visa approvals.
              </p>
            </div>

            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-2xl border border-[#E6DFD3] bg-white shadow-sm">
                <img
                  src={EDITORIAL_IMAGES.applicationDeadlines.src}
                  srcSet={EDITORIAL_IMAGES.applicationDeadlines.srcSet}
                  sizes="(min-width: 1024px) 440px, 100vw"
                  width={EDITORIAL_IMAGES.applicationDeadlines.width}
                  height={EDITORIAL_IMAGES.applicationDeadlines.height}
                  alt={EDITORIAL_IMAGES.applicationDeadlines.alt}
                  className="aspect-[16/10] w-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 pt-8 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
          {/* LEFT COLUMN: Inputs */}
          <div className="space-y-6 lg:col-span-7">
            {/* 2. Study Destination */}
            <section className="rounded-2xl border border-[#E6DFD3] bg-white p-5 sm:p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F0EAE0] pb-3">
                <h2 className="font-serif text-xl font-bold text-[#18181B] flex items-center gap-2">
                  <Building2 className="h-5 w-5 text-[#B4532A]" />
                  1. Study Destination
                </h2>
                <button
                  type="button"
                  onClick={resetAll}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6DFD3] bg-[#FAF7F2] px-3 py-1.5 text-xs font-semibold text-[#18181B] hover:border-[#B4532A]/40 transition-colors motion-reduce:transition-none"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset inputs
                </button>
              </div>

              <div>
                <label
                  htmlFor="university-select"
                  className="block text-xs font-semibold text-[#18181B] mb-1.5"
                >
                  Italian public university ({universities.length} in directory)
                </label>
                <select
                  id="university-select"
                  value={selectedSlug}
                  onChange={(e) => handleUniversityChange(e.target.value)}
                  className="w-full rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] px-3.5 py-2.5 text-sm font-medium text-[#18181B] focus:border-[#B4532A] focus:outline-none"
                >
                  {universities.map((u) => (
                    <option key={u.slug} value={u.slug}>
                      {u.name} — {u.city}, {u.region}
                    </option>
                  ))}
                </select>
              </div>

              <div className="rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] p-3.5 text-xs space-y-1.5 text-[#57534E]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span>
                    <strong className="text-[#18181B]">Location:</strong> {selectedUniversity.city},{" "}
                    {selectedUniversity.region}
                  </span>
                  <Link
                    to="/universities/$slug"
                    params={{ slug: selectedUniversity.slug }}
                    className="inline-flex items-center gap-1 font-semibold text-[#B4532A] hover:underline"
                  >
                    University dossier <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
                <p>
                  <strong className="text-[#18181B]">Directory application fee text:</strong>{" "}
                  {selectedUniversity.rawFeeText}
                  {selectedUniversity.parsedApplicationFeeEur === null &&
                    " (not auto-filled—enter your programme's fee below after checking the official call)"}
                </p>
                {selectedUniversity.dsuAgencies.length > 0 && (
                  <p>
                    <strong className="text-[#18181B]">Regional DSU agency:</strong>{" "}
                    {selectedUniversity.dsuAgencies.join(", ")}
                  </p>
                )}
              </div>
            </section>

            {/* 3. Your Costs (Recurring Annual & Monthly) */}
            <section className="rounded-2xl border border-[#E6DFD3] bg-white p-5 sm:p-6 shadow-sm space-y-4">
              <div className="border-b border-[#F0EAE0] pb-3">
                <h2 className="font-serif text-xl font-bold text-[#18181B]">
                  2. Recurring Annual &amp; Monthly Costs
                </h2>
                <p className="mt-1 text-xs text-[#57534E]">
                  Enter your own verified tuition, housing, and living assumptions. Tuition varies by university, programme, and ISEE bracket; city-life profiles do not publish verified rent benchmarks.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <NumericField
                  id="annual-tuition"
                  label="Tuition fees"
                  periodLabel="Per year"
                  value={recurring.annualTuitionEur}
                  onChange={(v) => setRecurring((p) => ({ ...p, annualTuitionEur: v }))}
                  hint="Check official university tuition & ISEE rules"
                />
                <NumericField
                  id="annual-regional-fees"
                  label="Regional tax & stamp duty"
                  periodLabel="Per year"
                  value={recurring.annualRegionalAndAdminFeesEur}
                  onChange={(v) => setRecurring((p) => ({ ...p, annualRegionalAndAdminFeesEur: v }))}
                  hint="University/regional administrative fees if applicable"
                />
                <NumericField
                  id="annual-health-insurance"
                  label="Health insurance / SSN"
                  periodLabel="Per year"
                  value={recurring.annualHealthInsuranceEur}
                  onChange={(v) => setRecurring((p) => ({ ...p, annualHealthInsuranceEur: v }))}
                />
                <NumericField
                  id="monthly-rent"
                  label="Accommodation & utilities"
                  periodLabel="Per month × 12"
                  value={recurring.monthlyRentAndUtilitiesEur}
                  onChange={(v) => setRecurring((p) => ({ ...p, monthlyRentAndUtilitiesEur: v }))}
                  hint="Do not include refundable deposit here"
                />
                <NumericField
                  id="monthly-food"
                  label="Food & groceries"
                  periodLabel="Per month × 12"
                  value={recurring.monthlyFoodEur}
                  onChange={(v) => setRecurring((p) => ({ ...p, monthlyFoodEur: v }))}
                />
                <NumericField
                  id="monthly-transit"
                  label="Local public transport"
                  periodLabel="Per month × 12"
                  value={recurring.monthlyLocalTransitEur}
                  onChange={(v) => setRecurring((p) => ({ ...p, monthlyLocalTransitEur: v }))}
                />
                <NumericField
                  id="monthly-misc"
                  label="SIM, internet & essentials"
                  periodLabel="Per month × 12"
                  value={recurring.monthlyCommunicationAndMiscEur}
                  onChange={(v) => setRecurring((p) => ({ ...p, monthlyCommunicationAndMiscEur: v }))}
                />
              </div>
            </section>

            {/* 4. Initial Expenses (One-Time & Refundable Deposit) */}
            <section className="rounded-2xl border border-[#E6DFD3] bg-white p-5 sm:p-6 shadow-sm space-y-4">
              <div className="border-b border-[#F0EAE0] pb-3">
                <h2 className="font-serif text-xl font-bold text-[#18181B]">
                  3. One-Time &amp; Initial Cash Expenses
                </h2>
                <p className="mt-1 text-xs text-[#57534E]">
                  Pre-departure and arrival expenses occur once and are never multiplied by 12. Refundable housing deposits are tracked separately from permanent costs.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <NumericField
                  id="initial-app-fee"
                  label="University application fee"
                  periodLabel="One-time"
                  value={initial.applicationFeeEur}
                  onChange={(v) => setInitial((p) => ({ ...p, applicationFeeEur: v }))}
                  hint={
                    selectedUniversity.parsedApplicationFeeEur !== null
                      ? `Pre-filled from directory (${selectedUniversity.rawFeeText})`
                      : "Enter fee from official university call"
                  }
                />
                <NumericField
                  id="initial-visa-vfs"
                  label="Visa & VFS service fees"
                  periodLabel="One-time"
                  value={initial.visaAndVfsFeesEur}
                  onChange={(v) => setInitial((p) => ({ ...p, visaAndVfsFeesEur: v }))}
                />
                <NumericField
                  id="initial-permit"
                  label="Residence permit (Permesso)"
                  periodLabel="One-time"
                  value={initial.residencePermitCostsEur}
                  onChange={(v) => setInitial((p) => ({ ...p, residencePermitCostsEur: v }))}
                />
                <NumericField
                  id="initial-travel"
                  label="Initial travel / flight"
                  periodLabel="One-time"
                  value={initial.initialTravelEur}
                  onChange={(v) => setInitial((p) => ({ ...p, initialTravelEur: v }))}
                />
                <NumericField
                  id="initial-other"
                  label="Translations, attestations & setup"
                  periodLabel="One-time"
                  value={initial.otherInitialSetupEur}
                  onChange={(v) => setInitial((p) => ({ ...p, otherInitialSetupEur: v }))}
                />
                <NumericField
                  id="initial-deposit"
                  label="Refundable housing deposit"
                  periodLabel="Refundable"
                  value={initial.refundableHousingDepositEur}
                  onChange={(v) => setInitial((p) => ({ ...p, refundableHousingDepositEur: v }))}
                  hint="Tracked separately from annual rent & permanent expenses"
                />
              </div>

              <div className="rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] p-3.5 space-y-3">
                <label className="flex items-start gap-2.5 text-xs font-semibold text-[#18181B] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={initial.requiresCimea}
                    onChange={(e) =>
                      setInitial((p) => ({ ...p, requiresCimea: e.target.checked }))
                    }
                    className="mt-0.5 h-4 w-4 rounded border-[#B4532A] text-[#B4532A] focus:ring-[#B4532A]"
                  />
                  <span>
                    My target university requires CIMEA DiploMe (not every applicant needs CIMEA—some accept DOV)
                  </span>
                </label>

                {initial.requiresCimea && (
                  <div className="space-y-2.5">
                    <NumericField
                      id="initial-cimea-fee"
                      label="CIMEA service fee"
                      periodLabel="One-time"
                      value={initial.cimeaFeeEur}
                      onChange={(v) => setInitial((p) => ({ ...p, cimeaFeeEur: v }))}
                      hint="ARDI Verification (€150) and Comparability & Verification (€300) are separate services, not cumulative."
                    />
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      <button
                        type="button"
                        onClick={() =>
                          setInitial((p) => ({
                            ...p,
                            cimeaFeeEur: CIMEA_DIPLOME_REFERENCE.ardiVerificationEur,
                          }))
                        }
                        className="rounded-lg border border-[#E6DFD3] bg-white px-2.5 py-1 font-semibold text-[#18181B] hover:border-[#B4532A]/40"
                      >
                        ARDI Verification ({formatEur(CIMEA_DIPLOME_REFERENCE.ardiVerificationEur)})
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setInitial((p) => ({
                            ...p,
                            cimeaFeeEur: CIMEA_DIPLOME_REFERENCE.comparabilityAndVerificationEur,
                          }))
                        }
                        className="rounded-lg border border-[#E6DFD3] bg-white px-2.5 py-1 font-semibold text-[#18181B] hover:border-[#B4532A]/40"
                      >
                        Comparability &amp; Verification ({formatEur(CIMEA_DIPLOME_REFERENCE.comparabilityAndVerificationEur)})
                      </button>
                      <a
                        href={CIMEA_DIPLOME_REFERENCE.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-[#B4532A] hover:underline"
                      >
                        CIMEA DiploMe services <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                )}
              </div>
            </section>
          </div>

          {/* RIGHT COLUMN: Separated Outputs */}
          <div className="space-y-6 lg:col-span-5 lg:sticky lg:top-24">
            {/* 5. Estimated Budget */}
            <section className="rounded-2xl border border-[#E6DFD3] bg-white p-5 sm:p-6 shadow-sm space-y-5">
              <div className="border-b border-[#F0EAE0] pb-3">
                <p className="text-xs font-bold uppercase tracking-wider text-[#B4532A] flex items-center gap-1.5">
                  <Calculator className="h-3.5 w-3.5" />
                  Estimated Budget (User Assumptions)
                </p>
                <h2 className="mt-1 font-serif text-2xl font-bold text-[#18181B]">
                  Separated Cost Summary
                </h2>
              </div>

              <div className="space-y-3 text-sm">
                <div className="rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] p-4">
                  <p className="text-xs font-semibold text-[#57534E]">
                    1. Estimated recurring annual expenditure
                  </p>
                  <p
                    data-testid="recurring-annual-total"
                    className="mt-1 font-serif text-3xl font-bold text-[#18181B]"
                  >
                    {formatEur(breakdown.estimatedRecurringAnnualExpenditureEur)}
                  </p>
                  <p className="mt-1 text-xs text-[#57534E]">
                    Monthly living × 12 ({formatEur(breakdown.recurringAnnualLivingEur)}) + annual fees &amp; insurance ({formatEur(breakdown.recurringAnnualFeesEur)})
                  </p>
                </div>

                <div className="rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] p-4">
                  <p className="text-xs font-semibold text-[#57534E]">
                    2. Estimated monthly equivalent (recurring ÷ 12)
                  </p>
                  <p
                    data-testid="monthly-equivalent-total"
                    className="mt-1 font-serif text-2xl font-bold text-[#18181B]"
                  >
                    {formatEur(breakdown.estimatedMonthlyEquivalentEur)} / month
                  </p>
                </div>

                <div className="rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] p-4">
                  <p className="text-xs font-semibold text-[#57534E]">
                    3. One-time setup expenses &amp; refundable housing deposit
                  </p>
                  <p
                    data-testid="initial-cash-total"
                    className="mt-1 font-serif text-2xl font-bold text-[#18181B]"
                  >
                    {formatEur(breakdown.estimatedInitialCashRequirementEur)}
                  </p>
                  <p className="mt-1 text-xs text-[#57534E]">
                    One-time setup expenses: <strong>{formatEur(breakdown.oneTimeSetupExpensesEur)}</strong> · Refundable housing deposit: <strong>{formatEur(breakdown.refundableDepositEur)}</strong>
                  </p>
                  <p className="mt-1 text-[11px] text-[#57534E]">
                    Excludes your first month&apos;s recurring rent &amp; living costs ({formatEur(breakdown.recurringMonthlyLivingEur)}/mo), which are tracked in recurring expenditure above.
                  </p>
                </div>
              </div>
            </section>

            {/* 6. Scholarship Information (Optional Hypothetical Scenario) */}
            <section className="rounded-2xl border border-[#E6DFD3] bg-white p-5 sm:p-6 shadow-sm space-y-4">
              <div className="flex items-start gap-2.5">
                <Coins className="mt-0.5 h-5 w-5 shrink-0 text-[#B4532A]" />
                <div>
                  <h2 className="font-serif text-lg font-bold text-[#18181B]">
                    DSU Scholarship Reference (Not Guaranteed Income)
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[#57534E]">
                    {MUR_DSU_REFERENCE_MINIMUMS.decree} (AY {MUR_DSU_REFERENCE_MINIMUMS.academicYear}) national reference minimums: Fuori sede{" "}
                    <strong>{formatEur(MUR_DSU_REFERENCE_MINIMUMS.fuori_sede)}</strong>, Pendolare{" "}
                    <strong>{formatEur(MUR_DSU_REFERENCE_MINIMUMS.pendolare)}</strong>, In sede{" "}
                    <strong>{formatEur(MUR_DSU_REFERENCE_MINIMUMS.in_sede)}</strong>. Actual awards depend on regional calls, ranking, ISEE, accommodation, and meal deductions—never subtracted automatically.
                  </p>
                </div>
              </div>

              <div>
                <label
                  htmlFor="dsu-scenario-select"
                  className="block text-xs font-semibold text-[#18181B] mb-1.5"
                >
                  MUR DSU category reference (does not reduce expenditure)
                </label>
                <select
                  id="dsu-scenario-select"
                  value={dsuScenario}
                  onChange={(e) => setDsuScenario(e.target.value as DsuScenarioMode)}
                  className="w-full rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] px-3 py-2 text-xs font-semibold text-[#18181B] focus:border-[#B4532A] focus:outline-none"
                >
                  <option value="none">None selected</option>
                  <option value="fuori_sede">Fuori sede reference ({formatEur(MUR_DSU_REFERENCE_MINIMUMS.fuori_sede)}/yr)</option>
                  <option value="pendolare">Pendolare reference ({formatEur(MUR_DSU_REFERENCE_MINIMUMS.pendolare)}/yr)</option>
                  <option value="in_sede">In sede reference ({formatEur(MUR_DSU_REFERENCE_MINIMUMS.in_sede)}/yr)</option>
                </select>
              </div>

              {breakdown.selectedMurReferenceEur !== null && (
                <div
                  data-testid="mur-reference-card"
                  className="rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] p-3.5 text-xs space-y-1 text-[#18181B]"
                >
                  <p className="font-semibold text-[#B4532A]">
                    {MUR_DSU_REFERENCE_MINIMUMS.decree} (AY {MUR_DSU_REFERENCE_MINIMUMS.academicYear}) reference minimum:{" "}
                    <strong>{formatEur(breakdown.selectedMurReferenceEur)} / year</strong>
                  </p>
                  <p className="text-[11px] text-[#57534E]">
                    National reference minimum only—actual cash and in-kind accommodation/meal benefits depend on your regional DSU call and eligibility. Your expenditure estimate above is unchanged.
                  </p>
                </div>
              )}

              <NumericField
                id="confirmed-monetary-award"
                label="Optional confirmed monetary award (illustrative cash flow)"
                periodLabel="Per year"
                value={confirmedMonetaryAwardEur}
                onChange={setConfirmedMonetaryAwardEur}
                hint="Defaults to €0. Only enter an officially confirmed monetary grant."
              />

              {breakdown.illustrativeCashFlowAfterConfirmedAwardEur !== null && (
                <div
                  data-testid="confirmed-award-cashflow-box"
                  className="rounded-xl border border-[#065F46]/25 bg-[#065F46]/5 p-3.5 text-xs space-y-1 text-[#18181B]"
                >
                  <p className="font-semibold text-[#065F46]">
                    Illustrative recurring balance after confirmed award ({formatEur(breakdown.confirmedMonetaryAwardEur)}/yr):{" "}
                    <strong>{formatEur(breakdown.illustrativeCashFlowAfterConfirmedAwardEur)} / year</strong>
                  </p>
                  <p className="text-[11px] text-[#57534E]">
                    Illustrative cash-flow only; does not change your estimated recurring expenditure ({formatEur(breakdown.estimatedRecurringAnnualExpenditureEur)}).
                  </p>
                </div>
              )}
            </section>

            {/* 7. Visa Financial Means Reference */}
            <section className="rounded-2xl border border-[#B4532A]/30 bg-[#F4EFE6] p-5 sm:p-6 space-y-3">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#B4532A]" />
                <div>
                  <h2 className="font-serif text-lg font-bold text-[#18181B]">
                    Visa Financial Means Reference (Separate Proof)
                  </h2>
                  <p className="mt-1 font-serif text-2xl font-bold text-[#B4532A]" data-testid="visa-proof-reference">
                    {formatEur(breakdown.visaFinancialMeansReferenceEur)} / year
                  </p>
                </div>
              </div>
              <p className="text-xs leading-relaxed text-[#44403C]">
                Official MAECI guidance for <strong>{MAECI_VISA_FINANCIAL_REFERENCE.academicYears}</strong> ({MAECI_VISA_FINANCIAL_REFERENCE.visaCategory}). {MAECI_VISA_FINANCIAL_REFERENCE.multiYearRule} This is a financial-means proof threshold—<strong>not</strong> an extra expense added to your budget and <strong>not</strong> a guarantee of visa approval.
              </p>
              <ul className="space-y-1 text-xs text-[#44403C] list-disc pl-4">
                <li>Bangladesh VFS checklist requires applicant and sponsor bank statements covering the previous 12 months.</li>
                <li>Provide justifiable source of funds and repatriation evidence (e.g., return ticket).</li>
                <li>A scholarship assignment does not automatically exempt you from proving financial means.</li>
              </ul>
            </section>
          </div>
        </div>

        {/* 8. Sources and Assumptions */}
        <section className="mt-10 rounded-2xl border border-[#E6DFD3] bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <Info className="h-4 w-4 text-[#B4532A]" />
            <h2 className="font-serif text-xl font-bold text-[#18181B]">
              Sources, Formula &amp; Related Guides
            </h2>
          </div>
          <p className="text-xs leading-relaxed text-[#57534E]">
            <strong>Formula:</strong> Recurring Annual = (Monthly Living × 12) + Annual Fees &amp; Insurance; Monthly Equivalent = Recurring Annual ÷ 12; Initial Cash = Non-Refundable One-Time Costs + Refundable Housing Deposit. Visa financial-means proof (€10,179.85/yr) and optional DSU reference minimums are never added to expenditure.
          </p>
          <div className="flex flex-wrap gap-3 text-xs font-semibold">
            <a
              href={MAECI_VISA_FINANCIAL_REFERENCE.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[#B4532A] hover:underline"
            >
              MAECI Study in Italy FAQ <ExternalLink className="h-3 w-3" />
            </a>
            <a
              href={MAECI_VISA_FINANCIAL_REFERENCE.vfsBangladeshUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[#B4532A] hover:underline"
            >
              VFS Bangladesh Pre-Enrolment PDF <ExternalLink className="h-3 w-3" />
            </a>
            <a
              href={MAECI_VISA_FINANCIAL_REFERENCE.embassyDhakaNoticeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[#B4532A] hover:underline"
            >
              Embassy of Italy in Dhaka Notice <ExternalLink className="h-3 w-3" />
            </a>
            <Link to="/guides/$slug" params={{ slug: "student-visa" }} className="text-[#18181B] underline hover:text-[#B4532A]">
              Student Visa Guide
            </Link>
            <Link to="/guides/$slug" params={{ slug: "scholarship-dsu" }} className="text-[#18181B] underline hover:text-[#B4532A]">
              DSU Scholarship Guide
            </Link>
            <Link to="/guides/$slug" params={{ slug: "accommodation" }} className="text-[#18181B] underline hover:text-[#B4532A]">
              Accommodation Guide
            </Link>
            <Link to="/cities" className="text-[#18181B] underline hover:text-[#B4532A]">
              Italian Cities
            </Link>
            <Link to="/regions" className="text-[#18181B] underline hover:text-[#B4532A]">
              Italian Regions
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
