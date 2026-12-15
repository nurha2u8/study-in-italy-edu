import callsData from "@/data/calls.json";
import scholarshipsData from "@/data/scholarships.json";
import { universities, type University } from "@/data/universities";
import { resolveCanonicalUniversitySlug } from "@/lib/deadlines";

export const MAECI_VISA_FINANCIAL_REFERENCE = {
  annualAmountEur: 10179.85,
  academicYears: "2026–2027 and 2027–2028",
  visaCategory: "University-enrolment student visa (Type D)",
  multiYearRule: "For multi-year courses, the requirement is demonstrated for the first year.",
  sourceUrl: "https://www.esteri.it/en/ministero/sportello_info/domandefrequenti/studiare-in-italia/",
  vfsBangladeshUrl:
    "https://visa.vfsglobal.com/one-pager/italy/bangladesh/english/pdf/STUDY-VISA-University-pre-enrolment_updated.pdf",
  embassyDhakaNoticeUrl:
    "https://ambdhaka.esteri.it/it/news/dall_ambasciata/2026/06/comunicato-avviso-per-i-richiedenti-visto-per-studio/",
} as const;

export const MUR_DSU_REFERENCE_MINIMUMS = {
  academicYear: "2026/27",
  decree: "MUR DD n. 175",
  fuori_sede: 7171.11,
  pendolare: 4190.71,
  in_sede: 2890.16,
} as const;

export const CIMEA_DIPLOME_REFERENCE = {
  sourceUrl: "https://cimea-diplome.it/page-services",
  ardiVerificationEur: 150,
  comparabilityAndVerificationEur: 300,
} as const;

export type DsuScenarioMode = "none" | "fuori_sede" | "pendolare" | "in_sede";

export interface RecurringCostInputs {
  annualTuitionEur: number;
  annualRegionalAndAdminFeesEur: number;
  annualHealthInsuranceEur: number;
  monthlyRentAndUtilitiesEur: number;
  monthlyFoodEur: number;
  monthlyLocalTransitEur: number;
  monthlyCommunicationAndMiscEur: number;
}

export interface InitialCostInputs {
  applicationFeeEur: number;
  requiresCimea: boolean;
  cimeaFeeEur: number;
  visaAndVfsFeesEur: number;
  residencePermitCostsEur: number;
  initialTravelEur: number;
  otherInitialSetupEur: number;
  refundableHousingDepositEur: number;
}

export interface UniversityCalculatorRecord {
  slug: string;
  name: string;
  city: string;
  region: string;
  website: string;
  rawFeeText: string;
  parsedApplicationFeeEur: number | null;
  dsuAgencies: string[];
}

export interface BudgetBreakdownResult {
  recurringMonthlyLivingEur: number;
  recurringAnnualLivingEur: number;
  recurringAnnualFeesEur: number;
  estimatedRecurringAnnualExpenditureEur: number;
  estimatedMonthlyEquivalentEur: number;
  oneTimeSetupExpensesEur: number;
  nonRefundableInitialCostsEur: number;
  refundableDepositEur: number;
  estimatedInitialCashRequirementEur: number;
  visaFinancialMeansReferenceEur: number;
  selectedMurReferenceEur: number | null;
  confirmedMonetaryAwardEur: number;
  illustrativeCashFlowAfterConfirmedAwardEur: number | null;
}

/**
 * Round to 2 decimal places for EUR precision without floating-point drift.
 */
export function roundEur(value: number): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  return Math.round(value * 100) / 100;
}

/**
 * Sanitize numeric user inputs: rejects NaN, Infinity, and negative values.
 */
export function sanitizeNonNegativeAmount(value: unknown): number {
  if (typeof value === "number") {
    return roundEur(value);
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return 0;
    const parsed = Number(trimmed);
    return roundEur(parsed);
  }
  return 0;
}

/**
 * Format EUR amount cleanly without false decimal precision when whole euros.
 */
export function formatEur(amount: number): string {
  const safe = roundEur(amount);
  const isWhole = Math.abs(safe - Math.round(safe)) < 0.005;
  return new Intl.NumberFormat("en-IE", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: isWhole ? 0 : 2,
    maximumFractionDigits: isWhole ? 0 : 2,
  }).format(safe);
}

/**
 * Parse an explicit numeric or free application fee from calls/university data.
 * Returns null when the fee is unverified ("Check portal" / missing).
 */
export function parseKnownApplicationFee(rawFee?: string | null): number | null {
  if (!rawFee) return null;
  const s = rawFee.trim().toLowerCase();
  if (!s || s.includes("check") || s.includes("tba") || s.includes("varies")) {
    return null;
  }
  if (s === "0" || s.includes("free") || s.includes("no fee")) {
    return 0;
  }
  const match = s.match(/€\s*(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*€|^(\d+(?:\.\d+)?)$/);
  const numeric = match?.[1] ?? match?.[2] ?? match?.[3];
  if (!numeric) return null;
  const parsed = Number(numeric);
  return Number.isFinite(parsed) && parsed >= 0 ? roundEur(parsed) : null;
}

/**
 * Build the 47-university list using only verified directory, call, and agency records.
 */
export function buildCalculatorUniversities(): UniversityCalculatorRecord[] {
  const callsList = callsData as Array<{ university_slug?: string; fee?: string }>;
  const scholarshipsList = scholarshipsData as Array<{ region?: string; agency?: string }>;

  return [...universities]
    .map((u: University) => {
      const matchingCall = callsList.find(
        (c) => c.university_slug && resolveCanonicalUniversitySlug(c.university_slug) === u.slug,
      );
      const rawFeeText = matchingCall?.fee || u.fee || "Check official portal";
      const parsedApplicationFeeEur = parseKnownApplicationFee(rawFeeText);
      const dsuAgencies = scholarshipsList
        .filter((s) => s.region?.trim().toLowerCase() === u.region.trim().toLowerCase() && s.agency)
        .map((s) => s.agency!);

      return {
        slug: u.slug,
        name: u.name,
        city: u.city,
        region: u.region,
        website: u.website,
        rawFeeText,
        parsedApplicationFeeEur,
        dsuAgencies,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function createEmptyRecurringInputs(): RecurringCostInputs {
  return {
    annualTuitionEur: 0,
    annualRegionalAndAdminFeesEur: 0,
    annualHealthInsuranceEur: 0,
    monthlyRentAndUtilitiesEur: 0,
    monthlyFoodEur: 0,
    monthlyLocalTransitEur: 0,
    monthlyCommunicationAndMiscEur: 0,
  };
}

export function createInitialInputsForUniversity(
  uni?: UniversityCalculatorRecord | null,
): InitialCostInputs {
  return {
    applicationFeeEur: uni?.parsedApplicationFeeEur ?? 0,
    requiresCimea: false,
    cimeaFeeEur: 0,
    visaAndVfsFeesEur: 0,
    residencePermitCostsEur: 0,
    initialTravelEur: 0,
    otherInitialSetupEur: 0,
    refundableHousingDepositEur: 0,
  };
}

/**
 * Pure calculation engine keeping recurring, one-time, refundable deposit,
 * visa financial-means proof, and optional hypothetical DSU scenario strictly separate.
 */
export function calculateBudgetBreakdown(
  recurring: RecurringCostInputs,
  initial: InitialCostInputs,
  dsuScenario: DsuScenarioMode = "none",
  confirmedMonetaryAwardInput: number = 0,
): BudgetBreakdownResult {
  const annualTuition = sanitizeNonNegativeAmount(recurring.annualTuitionEur);
  const annualRegional = sanitizeNonNegativeAmount(recurring.annualRegionalAndAdminFeesEur);
  const annualInsurance = sanitizeNonNegativeAmount(recurring.annualHealthInsuranceEur);

  const monthlyRent = sanitizeNonNegativeAmount(recurring.monthlyRentAndUtilitiesEur);
  const monthlyFood = sanitizeNonNegativeAmount(recurring.monthlyFoodEur);
  const monthlyTransit = sanitizeNonNegativeAmount(recurring.monthlyLocalTransitEur);
  const monthlyMisc = sanitizeNonNegativeAmount(recurring.monthlyCommunicationAndMiscEur);

  const recurringMonthlyLivingEur = roundEur(
    monthlyRent + monthlyFood + monthlyTransit + monthlyMisc,
  );
  const recurringAnnualLivingEur = roundEur(recurringMonthlyLivingEur * 12);
  const recurringAnnualFeesEur = roundEur(annualTuition + annualRegional + annualInsurance);
  const estimatedRecurringAnnualExpenditureEur = roundEur(
    recurringAnnualLivingEur + recurringAnnualFeesEur,
  );
  const estimatedMonthlyEquivalentEur = roundEur(estimatedRecurringAnnualExpenditureEur / 12);

  const appFee = sanitizeNonNegativeAmount(initial.applicationFeeEur);
  const cimeaFee = initial.requiresCimea ? sanitizeNonNegativeAmount(initial.cimeaFeeEur) : 0;
  const visaVfs = sanitizeNonNegativeAmount(initial.visaAndVfsFeesEur);
  const permit = sanitizeNonNegativeAmount(initial.residencePermitCostsEur);
  const travel = sanitizeNonNegativeAmount(initial.initialTravelEur);
  const otherInitial = sanitizeNonNegativeAmount(initial.otherInitialSetupEur);
  const refundableDepositEur = sanitizeNonNegativeAmount(initial.refundableHousingDepositEur);

  const oneTimeSetupExpensesEur = roundEur(
    appFee + cimeaFee + visaVfs + permit + travel + otherInitial,
  );
  const estimatedInitialCashRequirementEur = roundEur(
    oneTimeSetupExpensesEur + refundableDepositEur,
  );

  // MUR category selection provides the national minimum reference ONLY;
  // it never subtracts from expenditure or produces a net-cost estimate on its own.
  const selectedMurReferenceEur =
    dsuScenario === "none" ? null : MUR_DSU_REFERENCE_MINIMUMS[dsuScenario];

  const confirmedMonetaryAwardEur = sanitizeNonNegativeAmount(confirmedMonetaryAwardInput);
  const illustrativeCashFlowAfterConfirmedAwardEur =
    confirmedMonetaryAwardEur > 0
      ? roundEur(Math.max(0, estimatedRecurringAnnualExpenditureEur - confirmedMonetaryAwardEur))
      : null;

  return {
    recurringMonthlyLivingEur,
    recurringAnnualLivingEur,
    recurringAnnualFeesEur,
    estimatedRecurringAnnualExpenditureEur,
    estimatedMonthlyEquivalentEur,
    oneTimeSetupExpensesEur,
    nonRefundableInitialCostsEur: oneTimeSetupExpensesEur,
    refundableDepositEur,
    estimatedInitialCashRequirementEur,
    visaFinancialMeansReferenceEur: MAECI_VISA_FINANCIAL_REFERENCE.annualAmountEur,
    selectedMurReferenceEur,
    confirmedMonetaryAwardEur,
    illustrativeCashFlowAfterConfirmedAwardEur,
  };
}

export const PROGRAMME_LENGTH_OPTIONS = [1, 2, 3, 4, 5, 6] as const;
export type ProgrammeLengthYears = (typeof PROGRAMME_LENGTH_OPTIONS)[number];

export interface ProgrammeTotalResult {
  years: number;
  recurringForProgrammeEur: number;
  programmeTotalEur: number;
}

/**
 * Whole-programme projection built only from an existing breakdown:
 * recurring yearly expenditure × years + one-time setup expenses.
 * The refundable deposit is excluded (it is expected back), and nothing else
 * (visa proof, DSU reference, confirmed award) is added or subtracted.
 */
export function projectProgrammeTotal(
  breakdown: Pick<BudgetBreakdownResult, "estimatedRecurringAnnualExpenditureEur" | "oneTimeSetupExpensesEur">,
  years: number,
): ProgrammeTotalResult {
  const safeYears = Number.isFinite(years) && years > 0 ? Math.min(Math.floor(years), 10) : 1;
  const recurringForProgrammeEur = roundEur(breakdown.estimatedRecurringAnnualExpenditureEur * safeYears);
  return {
    years: safeYears,
    recurringForProgrammeEur,
    programmeTotalEur: roundEur(recurringForProgrammeEur + breakdown.oneTimeSetupExpensesEur),
  };
}
