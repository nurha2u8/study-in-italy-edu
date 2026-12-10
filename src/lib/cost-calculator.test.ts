import fs from "node:fs";
import path from "node:path";
import {
  buildCalculatorUniversities,
  calculateBudgetBreakdown,
  createEmptyRecurringInputs,
  createInitialInputsForUniversity,
  formatEur,
  MAECI_VISA_FINANCIAL_REFERENCE,
  MUR_DSU_REFERENCE_MINIMUMS,
  parseKnownApplicationFee,
  sanitizeNonNegativeAmount,
} from "@/lib/cost-calculator";
import { buildCanonicalUrl, PRODUCTION_ORIGIN } from "@/lib/seo";

describe("Task 11B.2C Cost Calculator Financial Logic & Integrity", () => {
  it("computes recurring annual, monthly equivalent, and one-time initial cash without double counting", () => {
    const recurring = {
      annualTuitionEur: 1200,
      annualRegionalAndAdminFeesEur: 156,
      annualHealthInsuranceEur: 700,
      monthlyRentAndUtilitiesEur: 400,
      monthlyFoodEur: 200,
      monthlyLocalTransitEur: 25,
      monthlyCommunicationAndMiscEur: 75,
    };
    const initial = {
      applicationFeeEur: 30,
      requiresCimea: false,
      cimeaFeeEur: 200, // ignored because requiresCimea is false
      visaAndVfsFeesEur: 95,
      residencePermitCostsEur: 118,
      initialTravelEur: 550,
      otherInitialSetupEur: 100,
      refundableHousingDepositEur: 800,
    };

    const result = calculateBudgetBreakdown(recurring, initial);

    expect(result.recurringMonthlyLivingEur).toBe(700);
    expect(result.recurringAnnualLivingEur).toBe(8400);
    expect(result.recurringAnnualFeesEur).toBe(2056);
    expect(result.estimatedRecurringAnnualExpenditureEur).toBe(10456);
    expect(result.estimatedMonthlyEquivalentEur).toBe(871.33);

    // CIMEA excluded when requiresCimea=false; refundable deposit separated
    expect(result.nonRefundableInitialCostsEur).toBe(893);
    expect(result.refundableDepositEur).toBe(800);
    expect(result.estimatedInitialCashRequirementEur).toBe(1693);

    // Visa financial proof is never added to expenditure
    expect(result.visaFinancialMeansReferenceEur).toBe(10179.85);
    expect(result.estimatedRecurringAnnualExpenditureEur).not.toBe(10456 + 10179.85);

    // DSU scholarship is never automatically subtracted
    expect(result.hypotheticalDsuReferenceEur).toBeNull();
    expect(result.hypotheticalAnnualAfterDsuEur).toBeNull();
  });

  it("includes CIMEA only when opted in and computes optional DSU scenario separately", () => {
    const recurring = {
      ...createEmptyRecurringInputs(),
      monthlyRentAndUtilitiesEur: 500,
      monthlyFoodEur: 200,
      annualTuitionEur: 1000,
    };
    const initial = {
      ...createInitialInputsForUniversity(null),
      requiresCimea: true,
      cimeaFeeEur: 150,
    };

    const result = calculateBudgetBreakdown(recurring, initial, "fuori_sede");
    expect(result.nonRefundableInitialCostsEur).toBe(150);
    expect(result.estimatedRecurringAnnualExpenditureEur).toBe(9400);
    expect(result.hypotheticalDsuReferenceEur).toBe(MUR_DSU_REFERENCE_MINIMUMS.fuori_sede);
    expect(result.hypotheticalAnnualAfterDsuEur).toBe(2228.89);
  });

  it("handles zero, negative, NaN, Infinity, and blank inputs safely", () => {
    expect(sanitizeNonNegativeAmount("")).toBe(0);
    expect(sanitizeNonNegativeAmount("-250")).toBe(0);
    expect(sanitizeNonNegativeAmount(NaN)).toBe(0);
    expect(sanitizeNonNegativeAmount(Infinity)).toBe(0);
    expect(sanitizeNonNegativeAmount("123.456")).toBe(123.46);

    const zeroResult = calculateBudgetBreakdown(
      createEmptyRecurringInputs(),
      createInitialInputsForUniversity(null),
    );
    expect(zeroResult.estimatedRecurringAnnualExpenditureEur).toBe(0);
    expect(zeroResult.estimatedMonthlyEquivalentEur).toBe(0);
    expect(zeroResult.estimatedInitialCashRequirementEur).toBe(0);
    expect(zeroResult.visaFinancialMeansReferenceEur).toBe(10179.85);
  });

  it("parses known application fees honestly and leaves unknown fees null", () => {
    expect(parseKnownApplicationFee("Free")).toBe(0);
    expect(parseKnownApplicationFee("€30")).toBe(30);
    expect(parseKnownApplicationFee("Check portal")).toBeNull();
    expect(parseKnownApplicationFee(undefined)).toBeNull();

    const unis = buildCalculatorUniversities();
    expect(unis.length).toBeGreaterThanOrEqual(47);
  });

  it("formats EUR cleanly and preserves MAECI/MUR constants and canonical SEO", () => {
    expect(formatEur(0)).toBe("€0");
    expect(formatEur(1250)).toBe("€1,250");
    expect(formatEur(10179.85)).toBe("€10,179.85");
    expect(MAECI_VISA_FINANCIAL_REFERENCE.academicYears).toBe("2026–2027 and 2027–2028");
    expect(MUR_DSU_REFERENCE_MINIMUMS.fuori_sede).toBe(7171.11);
    expect(MUR_DSU_REFERENCE_MINIMUMS.pendolare).toBe(4190.71);
    expect(MUR_DSU_REFERENCE_MINIMUMS.in_sede).toBe(2890.16);

    expect(PRODUCTION_ORIGIN).toBe("https://it.alii.uk");
    expect(buildCanonicalUrl("/cost-calculator")).toBe("https://it.alii.uk/cost-calculator");

    const routeSrc = fs.readFileSync(
      path.resolve(import.meta.dirname, "..", "routes", "cost-calculator.tsx"),
      "utf8",
    );
    expect(routeSrc).not.toContain("€8,500");
    expect(routeSrc).not.toContain("€7,400");
    expect(routeSrc).not.toContain("€7,800");
    expect(routeSrc).not.toContain("https://alii.uk");
    expect(routeSrc).not.toContain('rel: "canonical"');
    expect(routeSrc).not.toMatch(/to=["']\/blog\/\$slug["']/);
  });
});
