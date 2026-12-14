import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  EMBASSY_CHECKLIST_URL,
  EMBASSY_LANGUAGE,
  EMBASSY_LANGUAGE_BN,
  EMBASSY_NOTICE_URL,
} from "./embassy-language-policy";
import { guides } from "./guides";

const read = (p: string) => readFileSync(resolve(__dirname, p), "utf8");

describe("Embassy of Italy in Dhaka language policy", () => {
  it("states IELTS only, 6.0, two years, the Universitaly exception, the June 10 notice and the MOI risk", () => {
    expect(EMBASSY_LANGUAGE.rule).toMatch(/IELTS certificate with a score of at least 6\.0/);
    expect(EMBASSY_LANGUAGE.rule).toMatch(/accepts only IELTS/);
    expect(EMBASSY_LANGUAGE.rule).toMatch(/must not be older than two years on the date you apply for the visa/);
    expect(EMBASSY_LANGUAGE.rule).toMatch(/recorded a report on Universitaly/);
    expect(EMBASSY_LANGUAGE.exception).toMatch(/offer letter, conditional admission, an MOI upload/);
    expect(EMBASSY_LANGUAGE.notice).toMatch(/oral comprehension, written comprehension, speaking and writing/);
    expect(EMBASSY_LANGUAGE.notice).toMatch(/does not make TOEFL, PTE, Duolingo or other English tests acceptable/);
    expect(EMBASSY_LANGUAGE.moiRisk).toMatch(/high-risk/);
    expect(EMBASSY_LANGUAGE.moiRisk).toMatch(/No one can guarantee a visa/);
    expect(EMBASSY_LANGUAGE_BN.rule).toMatch(/শুধুমাত্র IELTS/);
    expect(EMBASSY_LANGUAGE_BN.rule).toMatch(/দুই বছরের বেশি পুরোনো/);
    expect(EMBASSY_CHECKLIST_URL).toMatch(/^https:\/\/ambdhaka\.esteri\.it\//);
    expect(EMBASSY_NOTICE_URL).toMatch(/^https:\/\/ambdhaka\.esteri\.it\//);
    expect(Object.values(EMBASSY_LANGUAGE).join(" ")).not.toMatch(/one year|guaranteed/i);
  });

  it("the student visa guide uses the shared rule and offers no other English test for the visa", () => {
    const visa = guides.find((g) => g.slug === "student-visa")!;
    const text = JSON.stringify(visa);
    expect(text).toContain(EMBASSY_LANGUAGE.rule);
    expect(text).toContain(EMBASSY_LANGUAGE.exception);
    expect(text).toContain(EMBASSY_LANGUAGE.notice);
    expect(text).toContain(EMBASSY_LANGUAGE.moiRisk);
    expect(text).not.toMatch(/TOEFL iBT/);
  });

  it("no user-facing file keeps the old contradictory claims", () => {
    const files = [
      "./guides.ts",
      "./subject-details.ts",
      "./faq.ts",
      "./student-guidance.ts",
      "../components/Requirements.tsx",
      "../components/HomeExtras.tsx",
      "../components/SubjectDetailModal.tsx",
      "../routes/blog.$slug.tsx",
      "../routes/blog.index.tsx",
      "../routes/guides.index.tsx",
      "../routes/eligibility.tsx",
      "../lib/bot-knowledge.ts",
      "../lib/checklist.functions.ts",
      "../lib/readiness.ts",
      "../lib/student-store.ts",
    ];
    for (const f of files) {
      const text = read(f);
      expect(text, f).not.toMatch(/MOI[^.]{0,40}never accepted|NEVER Accepted|No IELTS Required|IELTS প্রয়োজন নেই/i);
      expect(text, f).not.toMatch(/strictly (MANDATORY|mandatory|enforce)|IELTS[^.]{0,30}Mandatory/);
      expect(text, f).not.toMatch(/TOEFL iBT equivalent|or TOEFL iBT\.|Min\. 5\.5–6\.0|minimum 5\.5–6\.0/);
    }
  });

  it("Requirements keeps university admission data separate from the embassy rule", () => {
    const req = read("../components/Requirements.tsx");
    expect(req).toContain("University Admission English Proof");
    expect(req).toContain("EMBASSY_LANGUAGE.rule");
    expect(req).toContain("EMBASSY_LANGUAGE.moiRisk");
    expect(req).not.toMatch(/Dhaka Embassy min\. 6\.0|Academic Mandatory/);
  });
});
