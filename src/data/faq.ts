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
      "It depends on the programme. Many English-taught programmes publish minimums for IELTS, TOEFL iBT, PTE or Duolingo, and some accept Medium of Instruction (MOI). Check the requirements of each programme before you apply. The visa is a separate check: the Embassy of Italy in Dhaka needs IELTS 6.0, not older than two years, unless your university has verified your language level and recorded a report on Universitaly. An MOI accepted for admission does not replace this.",
  },
  {
    question: "What is the DSU scholarship?",
    answer:
      "DSU regional scholarships (borse di studio DSU) are run by Italian regions. Eligibility depends on the region and on your ISEE income and wealth declaration. The scholarships page lists the current details.",
  },
  {
    question: "What financial solvency and sponsor rules apply for a Bangladesh university student visa?",
    answer:
      "Under official MAECI guidance for AY 2026–2027 and 2027–2028 university-enrolment student visas, the minimum national financial resource requirement is €10,179.85 per year (demonstrated for the first year for multi-year courses; not a universal figure for all visa types or other academic years). Complementarily, the VFS Global Bangladesh checklist requires applicant and sponsor personal bank statements covering the previous 12 months, supporting proof of financial solvency, justifiable sources of funds, and repatriation funds (which may be shown via a return ticket). Disclose and document any scholarship, as scholarship assignment does not exempt you from proving financial means. Because the 10 June 2026 Embassy Dhaka notice (listing parents, grandparents, siblings, uncles/aunts, and cousins) and the VFS checklist (parents, qualifying Italian-resident sponsors, and qualifying institutions/authorities) differ on sponsor categories, confirm acceptable sponsor documentation with Embassy/VFS before applying.",
  },
  {
    question: "How can I get my profile reviewed?",
    answer:
      "Use the readiness check on the eligibility page, then tap Ask a counsellor on WhatsApp to reach a Euro-Bangla counsellor on +880 1410-005623.",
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
