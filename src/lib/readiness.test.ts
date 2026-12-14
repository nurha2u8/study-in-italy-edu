import { describe, it, expect } from "vitest";
import {
  PATHWAY_LABEL,
  evaluateReadiness,
  readinessInputSchema,
  readinessTags,
  type ReadinessInput,
} from "./readiness";

const strong: ReadinessInput = {
  target: "master",
  pathway: "honours_16",
  english: "ielts",
  englishScore: "6.5",
  dsuIsee: "ready",
};

describe("readinessInputSchema", () => {
  it("accepts a complete answer set and trims the score", () => {
    const parsed = readinessInputSchema.parse({ ...strong, englishScore: "  6.5  " });
    expect(parsed.englishScore).toBe("6.5");
  });

  it("rejects values outside the allowed options", () => {
    expect(readinessInputSchema.safeParse({ ...strong, pathway: "10" }).success).toBe(false);
    expect(readinessInputSchema.safeParse({ ...strong, english: "GRE" }).success).toBe(false);
    expect(readinessInputSchema.safeParse({ ...strong, dsuIsee: "yes" }).success).toBe(false);
  });

  it("uses the exact pathway labels agreed for the checker", () => {
    expect(PATHWAY_LABEL.honours_16).toBe("4-Year Honours Bachelor's (16 years)");
    expect(PATHWAY_LABEL.degree_pass_16).toBe("Degree Pass + Master's (16 years total)");
  });
});

describe("evaluateReadiness", () => {
  it("treats the 4-Year Honours Bachelor's pathway as Ready for a Master's applicant", () => {
    const pathway = evaluateReadiness(strong).checklist.find((i) => i.id === "pathway");
    expect(pathway?.status).toBe("done");
    expect(pathway?.label).toBe("4-Year Honours Bachelor's (16 years)");
  });

  it("treats the Degree Pass + Master's pathway as Ready for a Master's applicant", () => {
    const result = evaluateReadiness({ ...strong, pathway: "degree_pass_16" });
    const pathway = result.checklist.find((i) => i.id === "pathway");
    expect(pathway?.status).toBe("done");
    expect(pathway?.label).toBe("Degree Pass + Master's (16 years total)");
    expect(result.score).toBe(88);
  });

  it("scores a fully prepared Master's applicant as high readiness", () => {
    const result = evaluateReadiness(strong);
    expect(result.checklist.map((i) => i.status)).toEqual(["done", "done", "done", "check"]);
    expect(result.score).toBe(88);
    expect(result.band).toBe("high");
    expect(result.nextStep).toMatch(/on track/i);
  });

  it("flags a Master's applicant on the HSC pathway as missing a Bachelor's", () => {
    const result = evaluateReadiness({ ...strong, pathway: "hsc_12" });
    const pathway = result.checklist.find((i) => i.id === "pathway");
    expect(pathway?.status).toBe("todo");
    expect(result.nextStep).toMatch(/Bachelor's/);
  });

  it("marks a Bachelor's applicant on the HSC pathway as Ready", () => {
    const result = evaluateReadiness({ ...strong, target: "bachelor", pathway: "hsc_12" });
    expect(result.checklist.find((i) => i.id === "pathway")?.status).toBe("done");
  });

  it("asks a Bachelor's applicant on a 16-year pathway to confirm with a counsellor", () => {
    const result = evaluateReadiness({ ...strong, target: "bachelor", pathway: "honours_16" });
    expect(result.checklist.find((i) => i.id === "pathway")?.status).toBe("check");
  });

  it("treats MOI as something to confirm with the programme, not as a pass", () => {
    const result = evaluateReadiness({ ...strong, english: "moi", englishScore: "" });
    const english = result.checklist.find((i) => i.id === "english");
    expect(english?.status).toBe("check");
    expect(english?.hint).toMatch(/Confirm the programme accepts MOI for admission/);
    expect(english?.hint).toMatch(/high-risk/);
    expect(english?.hint).toMatch(/IELTS 6\.0 unless the university records language verification on Universitaly/);
  });

  it("marks English as missing when no test is taken", () => {
    const result = evaluateReadiness({ ...strong, english: "none", englishScore: "" });
    expect(result.checklist.find((i) => i.id === "english")?.status).toBe("todo");
  });

  it("asks for a score when a test is named but the score is empty", () => {
    const result = evaluateReadiness({ ...strong, englishScore: "" });
    expect(result.checklist.find((i) => i.id === "english")?.status).toBe("check");
  });

  it("keeps the score inside 0 to 100 and bands it consistently", () => {
    const worst = evaluateReadiness({
      target: "master",
      pathway: "hsc_12",
      english: "none",
      englishScore: "",
      dsuIsee: "not_started",
    });
    expect(worst.score).toBeGreaterThanOrEqual(0);
    expect(worst.score).toBeLessThanOrEqual(100);
    expect(worst.band).toBe("low");
  });

  it("builds a WhatsApp link to the counsellor line with the summary pre-filled", () => {
    const result = evaluateReadiness(strong);
    const url = new URL(result.whatsappUrl);
    expect(url.origin + url.pathname).toBe("https://wa.me/8801410005623");
    expect(url.searchParams.get("text")).toBe(result.whatsappText);
    expect(result.whatsappText).toContain("Readiness score: 88%");
    expect(result.whatsappText).toContain("English: IELTS 6.5");
    expect(result.whatsappText).toContain("Target: Master's (4-Year Honours Bachelor's (16 years))");
  });

  it("never claims an admission decision", () => {
    const result = evaluateReadiness(strong);
    const text = result.whatsappText + result.checklist.map((i) => i.hint).join(" ");
    expect(text).not.toMatch(/you (will be|are) admitted|guaranteed|admission confirmed/i);
  });
});

describe("readinessTags", () => {
  it("produces stable, CRM-safe tags", () => {
    const tags = readinessTags(strong, evaluateReadiness(strong));
    expect(tags).toEqual(["web-readiness", "readiness-master", "readiness-high", "dsu-ready"]);
    expect(readinessTags({ ...strong, dsuIsee: "in_progress" }, evaluateReadiness(strong))).toContain("dsu-in-progress");
  });
});
