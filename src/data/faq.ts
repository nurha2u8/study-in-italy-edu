export interface FaqItem {
  question: string;
  answer: string;
}

/**
 * Homepage FAQ. Every answer points to a page on this site or to the
 * counsellor helpline. Add a claim here only when the linked page supports it.
 */
export const HOME_FAQ: readonly FaqItem[] = [
  {
    question: "Which Italian universities can Bangladeshi students apply to?",
    answer:
      "This guide covers 47 Italian public universities. Each one has its own page with published entry requirements, fees and deadlines, and the sources are linked.",
  },
  {
    question: "Do I need IELTS to study in Italy?",
    answer:
      "It depends on the programme. Many English-taught programmes publish minimums for IELTS, TOEFL iBT, PTE or Duolingo, and some accept Medium of Instruction (MOI). Check the requirements of each programme before you apply.",
  },
  {
    question: "What is the DSU scholarship?",
    answer:
      "DSU regional scholarships (borse di studio DSU) are run by Italian regions. Eligibility depends on the region and on your ISEE income and wealth declaration. The scholarships page lists the current details.",
  },
  {
    question: "How much financial solvency and what visa/CIMEA deadlines apply for AY 2027/28?",
    answer:
      "The current Italian Ministry proof-of-funds threshold is €10,179.85/year (plus return travel; no blocked account required; relatives up to 4th degree allowed). For AY 2027/28, the visa deadline is 31 October 2027, and CIMEA DiploMe observes a submission pause from December 21, 2026 – January 17, 2027.",
  },
  {
    question: "How can I get a free profile evaluation?",
    answer:
      "Use the readiness check on the eligibility page, then tap Get Free Profile Evaluation on WhatsApp to reach a Euro-Bangla counsellor on +880 1410-005623.",
  },
];

export function buildFaqPageJsonLd(faq: readonly FaqItem[] = HOME_FAQ): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };
}
