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
    question: "What financial solvency and sponsor rules apply for a Bangladesh student visa?",
    answer:
      "The current VFS Global Bangladesh University Pre-Enrolment Checklist requires applicant and sponsor bank statements covering the previous 12 months, justifiable sources of funds, and repatriation funds or return-ticket evidence. It does not publish a fixed euro threshold (any €6,079.45/year Directive 1.3.2000 reference is only a general legal benchmark, not a confirmed Bangladesh-specific minimum), and receiving a scholarship does not remove the requirement to prove financial means. Because the 10 June 2026 Embassy of Italy in Dhaka notice (listing parents, grandparents, siblings, aunts/uncles, and cousins) and the VFS checklist wording differ on sponsor scope, confirm sponsor documents directly with the Embassy/VFS before applying.",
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
