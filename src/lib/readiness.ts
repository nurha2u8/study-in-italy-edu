import { z } from "zod";

/**
 * Readiness check, not an admission decision. It describes what a student
 * has in hand and what is still missing. Programme-specific rules stay with
 * the university pages and the human counsellor.
 */

export const COUNSELLOR_WHATSAPP = "8801410005623";

export const PATHWAY_LABEL = {
  hsc_12: "HSC / 12-year schooling",
  honours_16: "4-Year Honours Bachelor's (16 years)",
  degree_pass_16: "Degree Pass + Master's (16 years total)",
} as const;

export type Pathway = keyof typeof PATHWAY_LABEL;

/** Pathways that count as Ready for a Master's applicant. */
const MASTERS_READY_PATHWAYS: readonly Pathway[] = ["honours_16", "degree_pass_16"];

export const readinessInputSchema = z.object({
  target: z.enum(["bachelor", "master"]),
  pathway: z.enum(["hsc_12", "honours_16", "degree_pass_16"]),
  english: z.enum(["ielts", "toefl", "duolingo", "pte", "moi", "none"]),
  englishScore: z.string().trim().max(12).default(""),
  dsuIsee: z.enum(["ready", "in_progress", "not_started", "unsure"]),
});

export type ReadinessInput = z.infer<typeof readinessInputSchema>;

export type ChecklistStatus = "done" | "check" | "todo";

export interface ChecklistItem {
  id: "pathway" | "english" | "dsu" | "documents";
  label: string;
  status: ChecklistStatus;
  hint: string;
}

export interface ReadinessResult {
  score: number;
  band: "high" | "medium" | "low";
  checklist: ChecklistItem[];
  nextStep: string;
  whatsappText: string;
  whatsappUrl: string;
}

const ENGLISH_LABEL: Record<ReadinessInput["english"], string> = {
  ielts: "IELTS",
  toefl: "TOEFL iBT",
  duolingo: "Duolingo",
  pte: "PTE",
  moi: "MOI (medium of instruction)",
  none: "No English proof yet",
};

const DSU_LABEL: Record<ReadinessInput["dsuIsee"], string> = {
  ready: "ISEE ready",
  in_progress: "ISEE in progress",
  not_started: "ISEE not started",
  unsure: "ISEE unsure",
};

function pathwayItem(input: ReadinessInput): ChecklistItem {
  const label = PATHWAY_LABEL[input.pathway];

  if (input.target === "master") {
    if (MASTERS_READY_PATHWAYS.includes(input.pathway)) {
      return {
        id: "pathway",
        label,
        status: "done",
        hint: "Your pathway is a Ready academic pathway for Master's applicants.",
      };
    }
    return {
      id: "pathway",
      label,
      status: "todo",
      hint: "A Master's usually needs a completed Bachelor's degree (16 years in total). Tell us if you are still finishing it.",
    };
  }

  if (input.pathway === "hsc_12") {
    return {
      id: "pathway",
      label,
      status: "done",
      hint: "Your schooling pathway matches a Bachelor's application.",
    };
  }
  return {
    id: "pathway",
    label,
    status: "check",
    hint: "You picked a 16-year pathway for a Bachelor's. A counsellor can confirm which pathway applies to you.",
  };
}

function englishItem(input: ReadinessInput): ChecklistItem {
  const hasScore = input.englishScore.trim().length > 0;
  if (input.english === "none") {
    return {
      id: "english",
      label: "English proof",
      status: "todo",
      hint: "Plan for IELTS: the Embassy of Italy in Dhaka needs IELTS 6.0 for the visa unless your university records language verification on Universitaly. Your programme may accept other proof for admission.",
    };
  }
  if (input.english === "moi") {
    return {
      id: "english",
      label: ENGLISH_LABEL.moi,
      status: "check",
      hint: "Confirm the programme accepts MOI for admission. For the visa, MOI alone is high-risk: the Embassy needs IELTS 6.0 unless the university records language verification on Universitaly.",
    };
  }
  return {
    id: "english",
    label: ENGLISH_LABEL[input.english],
    status: hasScore ? "done" : "check",
    hint: hasScore
      ? "Score recorded. Compare it with each programme's published minimum."
      : "Add your overall score so we can compare it with published minimums.",
  };
}

function dsuItem(input: ReadinessInput): ChecklistItem {
  const status: ChecklistStatus =
    input.dsuIsee === "ready" ? "done" : input.dsuIsee === "in_progress" ? "check" : "todo";
  return {
    id: "dsu",
    label: `DSU scholarship (${DSU_LABEL[input.dsuIsee]})`,
    status,
    hint:
      status === "done"
        ? "Your ISEE is ready. Keep the original documents available."
        : "ISEE is the income and wealth declaration used for DSU scholarships. Ask a counsellor which documents apply.",
  };
}

const documentsItem: ChecklistItem = {
  id: "documents",
  label: "Document checklist",
  status: "check",
  hint: "Passport, certificates, transcripts and translations. Review the full checklist before applying.",
};

const WEIGHT: Record<ChecklistStatus, number> = { done: 1, check: 0.5, todo: 0 };

export function evaluateReadiness(input: ReadinessInput): ReadinessResult {
  const checklist = [pathwayItem(input), englishItem(input), dsuItem(input), documentsItem];
  const total = checklist.reduce((sum, item) => sum + WEIGHT[item.status], 0);
  const score = Math.round((total / checklist.length) * 100);
  const band: ReadinessResult["band"] = score >= 75 ? "high" : score >= 45 ? "medium" : "low";

  const firstTodo = checklist.find((item) => item.status === "todo");
  const nextStep = firstTodo
    ? firstTodo.hint
    : "You are on track. Ask a counsellor to review your profile and confirm the details.";

  const whatsappText = [
    "Hi Euro-Bangla, I checked my readiness on it.alii.uk.",
    `Target: ${input.target === "master" ? "Master's" : "Bachelor's"} (${PATHWAY_LABEL[input.pathway]})`,
    `English: ${ENGLISH_LABEL[input.english]}${input.englishScore.trim() ? ` ${input.englishScore.trim()}` : ""}`,
    `DSU: ${DSU_LABEL[input.dsuIsee]}`,
    `Readiness score: ${score}%`,
    "Please review my profile.",
  ].join("\n");

  return {
    score,
    band,
    checklist,
    nextStep,
    whatsappText,
    whatsappUrl: `https://wa.me/${COUNSELLOR_WHATSAPP}?text=${encodeURIComponent(whatsappText)}`,
  };
}

/** Tags applied to the CRM contact when a student shares their details. */
export function readinessTags(input: ReadinessInput, result: ReadinessResult): string[] {
  return [
    "web-readiness",
    `readiness-${input.target}`,
    `readiness-${result.band}`,
    `dsu-${input.dsuIsee.replace("_", "-")}`,
  ];
}
