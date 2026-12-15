import { createFileRoute, Link } from "@tanstack/react-router";
import { useId, useMemo, useState, type ReactNode } from "react";
import {
  buildCalculatorUniversities,
  calculateBudgetBreakdown,
  CIMEA_DIPLOME_REFERENCE,
  createEmptyRecurringInputs,
  createInitialInputsForUniversity,
  formatEur,
  MAECI_VISA_FINANCIAL_REFERENCE,
  MUR_DSU_REFERENCE_MINIMUMS,
  PROGRAMME_LENGTH_OPTIONS,
  projectProgrammeTotal,
  roundEur,
  sanitizeNonNegativeAmount,
  type DsuScenarioMode,
  type InitialCostInputs,
  type RecurringCostInputs,
} from "@/lib/cost-calculator";
import { PRODUCTION_ORIGIN } from "@/lib/seo";
import { PageVideoHero } from "@/components/PageVideoHero";
import { ArrowRight, ExternalLink, RotateCcw, ShieldCheck } from "lucide-react";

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

/* ------------------------------------------------------------------ */
/* Shared styles                                                        */
/* ------------------------------------------------------------------ */

const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus-ring)]";

/** 16px on phones so iOS does not zoom on focus; 44px tall touch target. */
const controlClass = `min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] text-base text-[var(--foreground)] sm:text-sm ${focusRing}`;

const linkClass = `inline-flex items-center gap-1 font-semibold text-[var(--primary-text)] underline-offset-4 hover:underline ${focusRing}`;

const DEFAULT_YEARS = 2;

/* ------------------------------------------------------------------ */
/* Building blocks                                                      */
/* ------------------------------------------------------------------ */

function MoneyField({
  id,
  label,
  period,
  value,
  onChange,
  hint,
  monthly = false,
}: {
  id: string;
  label: string;
  period: string;
  value: number;
  onChange: (next: number) => void;
  hint?: string;
  monthly?: boolean;
}) {
  const yearly = monthly && value > 0 ? roundEur(value * 12) : null;
  const hintId = hint || yearly !== null ? `${id}-hint` : undefined;
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-sm font-semibold text-[var(--foreground)]">
          {label}
        </label>
        <span className="shrink-0 text-xs text-[var(--muted-foreground)]">{period}</span>
      </div>
      <div className="relative">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-[var(--muted-foreground)]"
        >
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
          aria-describedby={hintId}
          onChange={(e) => onChange(sanitizeNonNegativeAmount(e.target.value))}
          className={`${controlClass} pl-8 pr-3 tabular-nums placeholder:text-[var(--muted-foreground)]`}
        />
      </div>
      {(hint || yearly !== null) && (
        <p id={hintId} className="mt-1.5 text-xs leading-relaxed text-[var(--muted-foreground)]">
          {yearly !== null && (
            <span className="font-semibold text-[var(--foreground)]">= {formatEur(yearly)} a year. </span>
          )}
          {hint}
        </p>
      )}
    </div>
  );
}

function Step({
  index,
  title,
  description,
  children,
}: {
  index: string;
  title: string;
  description?: ReactNode;
  children: ReactNode;
}) {
  const headingId = useId();
  return (
    <section
      aria-labelledby={headingId}
      className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-5 sm:p-6"
    >
      <div className="flex items-baseline gap-3">
        <span className="font-display text-sm font-extrabold tabular-nums text-[var(--primary-text)]">{index}</span>
        <h2 id={headingId} className="font-display text-lg font-bold text-[var(--foreground)] sm:text-xl">
          {title}
        </h2>
      </div>
      {description && (
        <p className="mt-1.5 text-sm leading-relaxed text-[var(--muted-foreground)]">{description}</p>
      )}
      <div className="mt-5">{children}</div>
    </section>
  );
}

function ResultRow({
  label,
  value,
  note,
  dot,
  testId,
}: {
  label: string;
  value: string;
  note?: ReactNode;
  dot?: string;
  testId?: string;
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-t border-[var(--border-subtle)] py-3">
      <div className="min-w-0">
        <dt className="flex items-center gap-2 text-sm font-semibold text-[var(--foreground)]">
          {dot && <span aria-hidden="true" className={`h-2.5 w-2.5 shrink-0 rounded-full ${dot}`} />}
          {label}
        </dt>
        {note && <p className="mt-0.5 text-xs leading-relaxed text-[var(--muted-foreground)]">{note}</p>}
      </div>
      <dd data-testid={testId} className="shrink-0 font-display text-base font-extrabold tabular-nums text-[var(--foreground)]">
        {value}
      </dd>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                 */
/* ------------------------------------------------------------------ */

function CostCalculatorPage() {
  const universities = useMemo(() => buildCalculatorUniversities(), []);
  const defaultUniversity = universities.find((u) => u.slug === "polimi") ?? universities[0];
  const [selectedSlug, setSelectedSlug] = useState<string>(() => defaultUniversity?.slug ?? "polimi");

  const selectedUniversity = useMemo(
    () => universities.find((u) => u.slug === selectedSlug) ?? universities[0]!,
    [universities, selectedSlug],
  );

  const [recurring, setRecurring] = useState<RecurringCostInputs>(createEmptyRecurringInputs);
  const [initial, setInitial] = useState<InitialCostInputs>(() => createInitialInputsForUniversity(defaultUniversity));
  const [dsuScenario, setDsuScenario] = useState<DsuScenarioMode>("none");
  const [confirmedMonetaryAwardEur, setConfirmedMonetaryAwardEur] = useState<number>(0);
  const [years, setYears] = useState<number>(DEFAULT_YEARS);

  const handleUniversityChange = (nextSlug: string) => {
    setSelectedSlug(nextSlug);
    const nextUni = universities.find((u) => u.slug === nextSlug);
    setInitial((prev) => ({ ...prev, applicationFeeEur: nextUni?.parsedApplicationFeeEur ?? 0 }));
  };

  const resetAll = () => {
    setRecurring(createEmptyRecurringInputs());
    setInitial(createInitialInputsForUniversity(selectedUniversity));
    setDsuScenario("none");
    setConfirmedMonetaryAwardEur(0);
    setYears(DEFAULT_YEARS);
  };

  const breakdown = useMemo(
    () => calculateBudgetBreakdown(recurring, initial, dsuScenario, confirmedMonetaryAwardEur),
    [recurring, initial, dsuScenario, confirmedMonetaryAwardEur],
  );
  const programme = useMemo(() => projectProgrammeTotal(breakdown, years), [breakdown, years]);

  const annual = breakdown.estimatedRecurringAnnualExpenditureEur;
  const hasRecurring = annual > 0;
  const hasAnything = hasRecurring || breakdown.estimatedInitialCashRequirementEur > 0;
  const feesShare = hasRecurring ? (breakdown.recurringAnnualFeesEur / annual) * 100 : 0;

  const setRec = (key: keyof RecurringCostInputs) => (v: number) => setRecurring((p) => ({ ...p, [key]: v }));
  const setIni = (key: keyof InitialCostInputs) => (v: number) => setInitial((p) => ({ ...p, [key]: v }));

  return (
    <div className="pb-16">
      <PageVideoHero routePath="/cost-calculator" headingAs="h1" compact />

      <div className="mx-auto w-full max-w-7xl px-4 pt-8 sm:px-6 lg:px-8 lg:pt-10">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-start lg:gap-8">
          {/* Inputs */}
          <div className="space-y-5 lg:col-span-7">
            <Step index="01" title="University and programme length">
              <div className="space-y-5">
                <div>
                  <label htmlFor="university-select" className="mb-1.5 block text-sm font-semibold text-[var(--foreground)]">
                    Italian public university
                  </label>
                  <select
                    id="university-select"
                    value={selectedSlug}
                    onChange={(e) => handleUniversityChange(e.target.value)}
                    className={`${controlClass} px-3.5`}
                  >
                    {universities.map((u) => (
                      <option key={u.slug} value={u.slug}>
                        {u.name} — {u.city}
                      </option>
                    ))}
                  </select>
                  <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                    <div>
                      <dt className="text-xs text-[var(--muted-foreground)]">Location</dt>
                      <dd className="font-medium text-[var(--foreground)]">
                        {selectedUniversity.city}, {selectedUniversity.region}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[var(--muted-foreground)]">Application fee in our directory</dt>
                      <dd className="font-medium text-[var(--foreground)]">
                        {selectedUniversity.parsedApplicationFeeEur !== null
                          ? formatEur(selectedUniversity.parsedApplicationFeeEur)
                          : selectedUniversity.rawFeeText}
                      </dd>
                    </div>
                    {selectedUniversity.dsuAgencies.length > 0 && (
                      <div>
                        <dt className="text-xs text-[var(--muted-foreground)]">Regional DSU agency</dt>
                        <dd className="font-medium text-[var(--foreground)]">{selectedUniversity.dsuAgencies.join(", ")}</dd>
                      </div>
                    )}
                    <div className="flex items-end">
                      <Link
                        to="/universities/$slug"
                        params={{ slug: selectedUniversity.slug }}
                        className={`${linkClass} min-h-11 text-sm`}
                      >
                        University page <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </dl>
                </div>

                <fieldset>
                  <legend className="mb-1.5 text-sm font-semibold text-[var(--foreground)]">Programme length</legend>
                  <div className="flex flex-wrap gap-2">
                    {PROGRAMME_LENGTH_OPTIONS.map((n) => {
                      const active = years === n;
                      return (
                        <label
                          key={n}
                          className={`relative inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-full border px-4 text-sm font-semibold transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[color:var(--focus-ring)] ${
                            active
                              ? "border-[var(--foreground)] bg-[var(--foreground)] text-[var(--background)]"
                              : "border-[var(--border-strong)] bg-[var(--surface)] text-[var(--foreground)] hover:border-[var(--primary-text)]"
                          }`}
                        >
                          <input
                            type="radio"
                            name="programme-length"
                            value={n}
                            checked={active}
                            onChange={() => setYears(n)}
                            className="sr-only"
                          />
                          {n} {n === 1 ? "year" : "years"}
                        </label>
                      );
                    })}
                  </div>
                  <p className="mt-1.5 text-xs text-[var(--muted-foreground)]">
                    Bachelor&apos;s usually 3 years, Master&apos;s 2, single-cycle degrees 5–6.
                  </p>
                </fieldset>
              </div>
            </Step>

            <Step
              index="02"
              title="Yearly fees"
              description="Tuition depends on your university, programme and ISEE bracket; check the official fee rules."
            >
              <div className="grid gap-5 sm:grid-cols-2">
                <MoneyField id="annual-tuition" label="Tuition" period="Per year" value={recurring.annualTuitionEur} onChange={setRec("annualTuitionEur")} />
                <MoneyField
                  id="annual-regional-fees"
                  label="Regional tax and stamp duty"
                  period="Per year"
                  value={recurring.annualRegionalAndAdminFeesEur}
                  onChange={setRec("annualRegionalAndAdminFeesEur")}
                />
                <MoneyField
                  id="annual-health-insurance"
                  label="Health insurance / SSN"
                  period="Per year"
                  value={recurring.annualHealthInsuranceEur}
                  onChange={setRec("annualHealthInsuranceEur")}
                />
              </div>
            </Step>

            <Step
              index="03"
              title="Monthly living costs"
              description="Use quotes or listings for your city. We multiply these by 12; there are no built-in city averages."
            >
              <div className="grid gap-5 sm:grid-cols-2">
                <MoneyField
                  id="monthly-rent"
                  label="Rent and utilities"
                  period="Per month"
                  monthly
                  value={recurring.monthlyRentAndUtilitiesEur}
                  onChange={setRec("monthlyRentAndUtilitiesEur")}
                  hint="Leave the deposit for step 04."
                />
                <MoneyField id="monthly-food" label="Food and groceries" period="Per month" monthly value={recurring.monthlyFoodEur} onChange={setRec("monthlyFoodEur")} />
                <MoneyField
                  id="monthly-transit"
                  label="Local transport"
                  period="Per month"
                  monthly
                  value={recurring.monthlyLocalTransitEur}
                  onChange={setRec("monthlyLocalTransitEur")}
                />
                <MoneyField
                  id="monthly-misc"
                  label="Phone, internet and essentials"
                  period="Per month"
                  monthly
                  value={recurring.monthlyCommunicationAndMiscEur}
                  onChange={setRec("monthlyCommunicationAndMiscEur")}
                />
              </div>
            </Step>

            <Step index="04" title="Before you arrive" description="Paid once. The refundable deposit is shown apart because you should get it back.">
              <div className="grid gap-5 sm:grid-cols-2">
                <MoneyField
                  id="initial-app-fee"
                  label="Application fee"
                  period="Once"
                  value={initial.applicationFeeEur}
                  onChange={setIni("applicationFeeEur")}
                  hint={
                    selectedUniversity.parsedApplicationFeeEur !== null
                      ? "Pre-filled from our directory; check the official call."
                      : "Not in our directory: enter the fee from the official call."
                  }
                />
                <MoneyField id="initial-visa-vfs" label="Visa and VFS fees" period="Once" value={initial.visaAndVfsFeesEur} onChange={setIni("visaAndVfsFeesEur")} />
                <MoneyField
                  id="initial-permit"
                  label="Residence permit (permesso)"
                  period="Once"
                  value={initial.residencePermitCostsEur}
                  onChange={setIni("residencePermitCostsEur")}
                />
                <MoneyField id="initial-travel" label="Flight to Italy" period="Once" value={initial.initialTravelEur} onChange={setIni("initialTravelEur")} />
                <MoneyField
                  id="initial-other"
                  label="Translations, attestations, setup"
                  period="Once"
                  value={initial.otherInitialSetupEur}
                  onChange={setIni("otherInitialSetupEur")}
                />
                <MoneyField
                  id="initial-deposit"
                  label="Housing deposit"
                  period="Refundable"
                  value={initial.refundableHousingDepositEur}
                  onChange={setIni("refundableHousingDepositEur")}
                />
              </div>

              <div className="mt-5 rounded-xl bg-[var(--surface-subtle)] p-4">
                <label className="flex cursor-pointer items-start gap-3 text-sm font-semibold text-[var(--foreground)]">
                  <input
                    type="checkbox"
                    checked={initial.requiresCimea}
                    onChange={(e) => setInitial((p) => ({ ...p, requiresCimea: e.target.checked }))}
                    className={`mt-0.5 h-5 w-5 shrink-0 accent-[var(--primary)] ${focusRing}`}
                  />
                  <span>
                    My university asks for CIMEA DiploMe
                    <span className="block text-xs font-normal text-[var(--muted-foreground)]">
                      Not every applicant needs it; some universities accept a DOV instead.
                    </span>
                  </span>
                </label>

                {initial.requiresCimea && (
                  <div className="mt-4 space-y-3">
                    <MoneyField
                      id="initial-cimea-fee"
                      label="CIMEA service fee"
                      period="Once"
                      value={initial.cimeaFeeEur}
                      onChange={setIni("cimeaFeeEur")}
                      hint="The two services are alternatives, not added together."
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      {[
                        { label: "ARDI Verification", value: CIMEA_DIPLOME_REFERENCE.ardiVerificationEur },
                        { label: "Comparability & Verification", value: CIMEA_DIPLOME_REFERENCE.comparabilityAndVerificationEur },
                      ].map((opt) => (
                        <button
                          key={opt.label}
                          type="button"
                          aria-pressed={initial.cimeaFeeEur === opt.value}
                          onClick={() => setInitial((p) => ({ ...p, cimeaFeeEur: opt.value }))}
                          className={`inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-semibold transition-colors ${focusRing} ${
                            initial.cimeaFeeEur === opt.value
                              ? "border-[var(--foreground)] bg-[var(--foreground)] text-[var(--background)]"
                              : "border-[var(--border-strong)] bg-[var(--surface)] text-[var(--foreground)] hover:border-[var(--primary-text)]"
                          }`}
                        >
                          {opt.label} · {formatEur(opt.value)}
                        </button>
                      ))}
                      <a href={CIMEA_DIPLOME_REFERENCE.sourceUrl} target="_blank" rel="noopener noreferrer" className={`${linkClass} min-h-11 text-sm`}>
                        CIMEA prices <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
                        <span className="sr-only">(opens in a new tab)</span>
                      </a>
                    </div>
                  </div>
                )}
              </div>
            </Step>

            <Step
              index="05"
              title="Scholarship (optional)"
              description="DSU grants are never subtracted automatically: they depend on your region's call, ranking and ISEE."
            >
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="dsu-scenario-select" className="mb-1.5 block text-sm font-semibold text-[var(--foreground)]">
                    DSU category, for reference
                  </label>
                  <select
                    id="dsu-scenario-select"
                    value={dsuScenario}
                    onChange={(e) => setDsuScenario(e.target.value as DsuScenarioMode)}
                    className={`${controlClass} px-3.5`}
                  >
                    <option value="none">None selected</option>
                    <option value="fuori_sede">Out-of-town (fuori sede)</option>
                    <option value="pendolare">Commuter (pendolare)</option>
                    <option value="in_sede">In-town (in sede)</option>
                  </select>
                  <p className="mt-1.5 text-xs text-[var(--muted-foreground)]">Shows the national minimum; your estimate does not change.</p>
                </div>
                <MoneyField
                  id="confirmed-monetary-award"
                  label="Confirmed grant"
                  period="Per year"
                  value={confirmedMonetaryAwardEur}
                  onChange={setConfirmedMonetaryAwardEur}
                  hint="Only an amount an agency has confirmed to you."
                />
              </div>
            </Step>

            {/* Phones: live total while filling in the form. Sits above the bottom nav and chat button. */}
            <div className="sticky bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-30 mr-14 lg:hidden">
              <a
                href="#estimate"
                className={`flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-3 shadow-soft ${focusRing}`}
              >
                <span className="min-w-0">
                  <span className="block text-xs text-[var(--muted-foreground)]">Estimated per year</span>
                  <span className="block font-display text-lg font-extrabold tabular-nums text-[var(--foreground)]" data-testid="sticky-annual-total">
                    {formatEur(annual)}
                  </span>
                </span>
                <span className="inline-flex shrink-0 items-center gap-1 text-sm font-bold text-[var(--primary-text)]">
                  Breakdown <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </span>
              </a>
            </div>
          </div>

          {/* Results */}
          <aside aria-labelledby="estimate-title" className="space-y-5 lg:sticky lg:top-24 lg:col-span-5">
            <section id="estimate" className="scroll-mt-24 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-5 shadow-soft sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <h2 id="estimate-title" className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--primary-text)]">
                  Your estimate
                </h2>
                <button
                  type="button"
                  onClick={resetAll}
                  className={`-mr-2 -mt-2 inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-[var(--foreground)] hover:bg-[var(--surface-subtle)] ${focusRing}`}
                >
                  <RotateCcw aria-hidden="true" className="h-4 w-4" />
                  Start over
                </button>
              </div>

              <div aria-live="polite">
                <p className="mt-2 font-display text-4xl font-extrabold tabular-nums leading-none tracking-[-0.02em] text-[var(--foreground)] sm:text-5xl" data-testid="recurring-annual-total">
                  {formatEur(annual)}
                </p>
                <p className="mt-2 text-sm text-[var(--muted-foreground)]">
                  per year, about{" "}
                  <span className="font-semibold text-[var(--foreground)]" data-testid="monthly-equivalent-total">
                    {formatEur(breakdown.estimatedMonthlyEquivalentEur)}
                  </span>{" "}
                  a month
                </p>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-[var(--muted-foreground)]">
                An estimate from the amounts you enter, not a quote or a guaranteed cost.
              </p>

              {hasRecurring ? (
                <>
                  <div className="mt-5 flex h-3 overflow-hidden rounded-full bg-[var(--surface-subtle)]" aria-hidden="true">
                    <div className="bg-[var(--primary)]" style={{ width: `${feesShare}%` }} />
                    <div className="bg-[var(--foreground)]" style={{ width: `${100 - feesShare}%` }} />
                  </div>
                  <dl className="mt-4">
                    <ResultRow
                      dot="bg-[var(--primary)]"
                      label="Fees and insurance"
                      value={formatEur(breakdown.recurringAnnualFeesEur)}
                      note="Tuition, regional tax, health insurance"
                    />
                    <ResultRow
                      dot="bg-[var(--foreground)]"
                      label="Living costs"
                      value={formatEur(breakdown.recurringAnnualLivingEur)}
                      note={`${formatEur(breakdown.recurringMonthlyLivingEur)} a month × 12`}
                    />
                  </dl>
                </>
              ) : (
                <p className="mt-5 rounded-xl bg-[var(--surface-subtle)] p-4 text-sm text-[var(--muted-foreground)]" data-testid="estimate-empty">
                  {hasAnything ? "Add yearly fees or monthly costs to see your yearly estimate." : "Enter your fees and monthly costs to see your estimate."}
                </p>
              )}

              <dl className="mt-2">
                <ResultRow
                  label="Before you arrive"
                  value={formatEur(breakdown.estimatedInitialCashRequirementEur)}
                  testId="initial-cash-total"
                  note={
                    <>
                      {formatEur(breakdown.oneTimeSetupExpensesEur)} one-time costs + {formatEur(breakdown.refundableDepositEur)} refundable deposit.
                      Your first month&apos;s rent is in the yearly figure.
                    </>
                  }
                />
                <ResultRow
                  label={`Whole programme, ${programme.years} ${programme.years === 1 ? "year" : "years"}`}
                  value={formatEur(programme.programmeTotalEur)}
                  testId="programme-total"
                  note={`Yearly estimate × ${programme.years} + one-time costs. Assumes costs stay the same each year; deposit not included.`}
                />
              </dl>

              {breakdown.selectedMurReferenceEur !== null && (
                <div data-testid="mur-reference-card" className="mt-3 rounded-xl bg-[var(--surface-subtle)] p-4 text-sm">
                  <p className="font-semibold text-[var(--foreground)]">
                    DSU national minimum: {formatEur(breakdown.selectedMurReferenceEur)} a year
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--muted-foreground)]">
                    {MUR_DSU_REFERENCE_MINIMUMS.decree}, AY {MUR_DSU_REFERENCE_MINIMUMS.academicYear}. A reference only: your region&apos;s call decides the amount, and housing or meals can be deducted. Your estimate is unchanged.
                  </p>
                </div>
              )}

              {breakdown.illustrativeCashFlowAfterConfirmedAwardEur !== null && (
                <div
                  data-testid="confirmed-award-cashflow-box"
                  className="mt-3 rounded-xl border border-[var(--status-success-border)] bg-[var(--status-success-bg)] p-4 text-sm"
                >
                  <p className="font-semibold text-[var(--status-success-fg)]">
                    After your confirmed grant: {formatEur(breakdown.illustrativeCashFlowAfterConfirmedAwardEur)} a year
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--foreground)]">
                    {formatEur(annual)} estimate − {formatEur(breakdown.confirmedMonetaryAwardEur)} grant. Illustrative only; the estimate above does not change.
                  </p>
                </div>
              )}
            </section>

            <section aria-labelledby="visa-means-title" className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-5 sm:p-6">
              <div className="flex items-start gap-3">
                <ShieldCheck aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-[var(--primary-text)]" />
                <div>
                  <h2 id="visa-means-title" className="text-sm font-bold text-[var(--foreground)]">
                    Visa proof of funds, not a cost
                  </h2>
                  <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-[var(--foreground)]" data-testid="visa-proof-reference">
                    {formatEur(breakdown.visaFinancialMeansReferenceEur)} <span className="text-base font-bold text-[var(--muted-foreground)]">a year</span>
                  </p>
                </div>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-[var(--muted-foreground)]">
                MAECI guidance for {MAECI_VISA_FINANCIAL_REFERENCE.academicYears} ({MAECI_VISA_FINANCIAL_REFERENCE.visaCategory}).{" "}
                {MAECI_VISA_FINANCIAL_REFERENCE.multiYearRule} You show this money for the visa; it is not added to your budget and does not guarantee approval.
              </p>
              <ul className="mt-2 list-disc space-y-1 pl-4 text-xs leading-relaxed text-[var(--muted-foreground)]">
                <li>VFS Bangladesh asks for applicant and sponsor bank statements for the previous 12 months.</li>
                <li>Show where the funds come from, and repatriation means such as a return ticket.</li>
                <li>A scholarship does not automatically exempt you from proving funds.</li>
              </ul>
            </section>
          </aside>
        </div>

        {/* Sources */}
        <section aria-labelledby="calc-sources" className="mt-10 border-t border-[var(--border-subtle)] pt-8">
          <h2 id="calc-sources" className="font-display text-lg font-bold text-[var(--foreground)]">
            How this is calculated
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[var(--muted-foreground)]">
            Yearly estimate = monthly living × 12 + yearly fees and insurance. Per month = yearly ÷ 12. Before you arrive =
            one-time costs + refundable deposit. Whole programme = yearly × years + one-time costs. The visa proof of funds
            ({formatEur(MAECI_VISA_FINANCIAL_REFERENCE.annualAmountEur)} a year) and DSU references are never added or
            subtracted. Everything runs in your browser; nothing is saved or sent.
          </p>
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm">
            <a href={MAECI_VISA_FINANCIAL_REFERENCE.sourceUrl} target="_blank" rel="noopener noreferrer" className={`${linkClass} min-h-11`}>
              MAECI study in Italy FAQ <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
            </a>
            <a href={MAECI_VISA_FINANCIAL_REFERENCE.vfsBangladeshUrl} target="_blank" rel="noopener noreferrer" className={`${linkClass} min-h-11`}>
              VFS Bangladesh checklist <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
            </a>
            <a href={MAECI_VISA_FINANCIAL_REFERENCE.embassyDhakaNoticeUrl} target="_blank" rel="noopener noreferrer" className={`${linkClass} min-h-11`}>
              Embassy of Italy in Dhaka notice <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
            </a>
            <Link to="/guides/$slug" params={{ slug: "student-visa" }} className={`${linkClass} min-h-11`}>
              Student visa guide
            </Link>
            <Link to="/guides/$slug" params={{ slug: "scholarship-dsu" }} className={`${linkClass} min-h-11`}>
              DSU scholarship guide
            </Link>
            <Link to="/guides/$slug" params={{ slug: "accommodation" }} className={`${linkClass} min-h-11`}>
              Accommodation guide
            </Link>
            <Link to="/cities" className={`${linkClass} min-h-11`}>
              Italian cities
            </Link>
            <Link to="/regions" className={`${linkClass} min-h-11`}>
              Italian regions
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
