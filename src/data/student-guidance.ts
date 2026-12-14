/**
 * Verified guidance content for /checklist, /eligibility and /erasmus.
 * Every statement here is traceable to an official source in OFFICIAL_SOURCES.
 * Sources were read on 13 December 2026 (see design-redesign/T11-STUDENT-GUIDANCE-RESEARCH.md).
 * When a rule changes, update the text and the `checked` date together.
 */

export const GUIDANCE_CHECKED_ON = "13 December 2026";

export interface OfficialSource {
  id: string;
  title: string;
  publisher: string;
  url: string;
  /** What the student uses it for. */
  use: string;
}

export const OFFICIAL_SOURCES = {
  universitalyProcedures: {
    id: "universitalyProcedures",
    title: "Procedures for international students, AY 2026/27 and 2027/28",
    publisher: "Universitaly (Ministry of University and Research)",
    url: "https://www.universitaly.it/en/studenti-stranieri",
    use: "The rules universities, embassies and police follow, the visa deadlines and the official annexes and forms.",
  },
  universitalyFirstSteps: {
    id: "universitalyFirstSteps",
    title: "First steps in Italy",
    publisher: "Universitaly (Ministry of University and Research)",
    url: "https://www.universitaly.it/en/first-steps",
    use: "The order of steps from choosing a programme to the permit of stay.",
  },
  universitalyPortal: {
    id: "universitalyPortal",
    title: "Universitaly pre-enrolment portal",
    publisher: "Ministry of University and Research",
    url: "https://www.universitaly.it/",
    use: "Create your account and submit the pre-enrolment application (free).",
  },
  embassyDhakaNotice: {
    id: "embassyDhakaNotice",
    title: "Notice for student visa applicants (10 June 2026)",
    publisher: "Embassy of Italy in Dhaka",
    url: "https://ambdhaka.esteri.it/it/news/dall_ambasciata/2026/06/comunicato-avviso-per-i-richiedenti-visto-per-studio/",
    use: "Appointments through VFS Global, accepted sponsors, language certificates, CIMEA or DOV, and the 30 November 2026 deadline.",
  },
  embassyStudyChecklist: {
    id: "embassyStudyChecklist",
    title: "Check-list for study visa – university pre-enrolment (PDF, July 2026)",
    publisher: "Embassy of Italy in Dhaka",
    url: "https://ambdhaka.esteri.it/wp-content/uploads/2026/07/Study-University-pre-enrolment.pdf",
    use: "Item 6 sets the visa language rule: IELTS 6.0, not older than two years, unless the university's language verification is recorded on Universitaly.",
  },
  vfsBangladesh: {
    id: "vfsBangladesh",
    title: "Italy visa information for Bangladesh",
    publisher: "VFS Global (Embassy of Italy service provider)",
    url: "https://visa.vfsglobal.com/one-pager/italy/bangladesh/english/index.html",
    use: "The current document checklists and appointment information.",
  },
  vfsStudyChecklist: {
    id: "vfsStudyChecklist",
    title: "Study visa checklist – university pre-enrolment (PDF)",
    publisher: "VFS Global Bangladesh",
    url: "https://visa.vfsglobal.com/one-pager/italy/bangladesh/english/pdf/STUDY-VISA-University-pre-enrolment_updated.pdf",
    use: "The document list the embassy asks you to read before your appointment.",
  },
  visaFormD: {
    id: "visaFormD",
    title: "Long-term (type D) visa application form (PDF)",
    publisher: "VFS Global",
    url: "https://assets.ctfassets.net/xxg4p8gt3sg6/5AanIIEbAj8M0u9U5q5gc4/a7fb40356daf586dadb5fc5abbdb3e5b/visa-d-long-term.pdf",
    use: "The national visa form for stays longer than 90 days.",
  },
  vfsExchangeChecklist: {
    id: "vfsExchangeChecklist",
    title: "Study visa checklist – single courses and exchange (PDF)",
    publisher: "VFS Global Bangladesh",
    url: "https://assets.ctfassets.net/xxg4p8gt3sg6/6gjHrbFijnoGZmkDvsvG5V/71496088024153f68a784e8823851367/Study_-_single_course.pdf",
    use: "For exchange or single-course study, not full-degree enrolment.",
  },
  vfsInternshipChecklist: {
    id: "vfsInternshipChecklist",
    title: "Study visa checklist – internship (PDF)",
    publisher: "VFS Global Bangladesh",
    url: "https://assets.ctfassets.net/xxg4p8gt3sg6/6JrqGCgUEzKs8lEw33B0Lh/45c90ef3e9165026e9efbb0022d5e365/study_-_internship.pdf",
    use: "For a curricular internship (tirocinio).",
  },
  vfsVocationalChecklist: {
    id: "vfsVocationalChecklist",
    title: "Study visa checklist – vocational training (PDF)",
    publisher: "VFS Global Bangladesh",
    url: "https://assets.ctfassets.net/xxg4p8gt3sg6/7yZgg15nOHGTIXXxiTHTzz/d178a321bcf5431d123a6f9da1d6dac3/Study_-_vocational_training.pdf",
    use: "For vocational training courses.",
  },
  maeciStudyFaq: {
    id: "maeciStudyFaq",
    title: "Studying in Italy – frequently asked questions",
    publisher: "Ministry of Foreign Affairs (MAECI)",
    url: "https://www.esteri.it/en/ministero/sportello_info/domandefrequenti/studiare-in-italia/",
    use: "Visa questions, including the financial means required.",
  },
  visaForItaly: {
    id: "visaForItaly",
    title: "Visa for Italy",
    publisher: "Ministry of Foreign Affairs (MAECI)",
    url: "https://vistoperitalia.esteri.it/",
    use: "Check which visa you need.",
  },
  cimea: {
    id: "cimea",
    title: "CIMEA Diplome – comparability and verification",
    publisher: "CIMEA (Italian ENIC-NARIC centre)",
    url: "https://cimea-diplome.it/",
    use: "Request statements of comparability and verification for foreign qualifications.",
  },
  erasmusStudyAbroad: {
    id: "erasmusStudyAbroad",
    title: "Studying abroad with Erasmus+",
    publisher: "European Commission",
    url: "https://erasmus-plus.ec.europa.eu/opportunities/individuals/students/studying-abroad",
    use: "Who can take part in an Erasmus+ exchange, for how long, and how to apply.",
  },
  erasmusHeMobility: {
    id: "erasmusHeMobility",
    title: "Programme Guide – mobility projects for higher education students and staff",
    publisher: "European Commission",
    url: "https://erasmus-plus.ec.europa.eu/programme-guide/part-b/key-action-1/higher-education-mobility-projects",
    use: "Grant ranges, top-ups and the rules for mobility with countries outside the programme.",
  },
  erasmusCountries: {
    id: "erasmusCountries",
    title: "Programme Guide – eligible countries",
    publisher: "European Commission",
    url: "https://erasmus-plus.ec.europa.eu/programme-guide/part-a/eligible-countries",
    use: "Lists Bangladesh in Region 5 (Asia), a third country not associated to the programme.",
  },
  erasmusMundusAction: {
    id: "erasmusMundusAction",
    title: "Programme Guide – Erasmus Mundus action",
    publisher: "European Commission",
    url: "https://erasmus-plus.ec.europa.eu/programme-guide/part-b/key-action-2/erasmus-mundus-action",
    use: "What an Erasmus Mundus scholarship covers and how it is calculated.",
  },
  erasmusMundusCatalogue: {
    id: "erasmusMundusCatalogue",
    title: "Erasmus Mundus catalogue",
    publisher: "European Education and Culture Executive Agency (EACEA)",
    url: "https://www.eacea.ec.europa.eu/scholarships/erasmus-mundus-catalogue_en",
    use: "The joint Master's programmes currently supported and their own websites.",
  },
  studyInItaly: {
    id: "studyInItaly",
    title: "Study in Italy – Italian government scholarships",
    publisher: "Ministry of Foreign Affairs (MAECI)",
    url: "https://studyinitaly.esteri.it/",
    use: "The annual call for Italian government scholarships for foreign students.",
  },
} satisfies Record<string, OfficialSource>;

export type SourceId = keyof typeof OFFICIAL_SOURCES;

/** Who makes each decision. Used to label guidance throughout the three pages. */
export const DECIDERS = {
  guidance: { label: "General guidance", detail: "What usually applies. It never replaces the official rules." },
  university: { label: "University decides", detail: "Each university evaluates your foreign qualifications and decides on admission." },
  programme: { label: "Programme-specific", detail: "Set in the call for each programme: grades, subjects, tests, language and deadlines." },
  embassy: { label: "Embassy decides", detail: "The Italian embassy or consulate alone decides whether to issue the visa." },
} as const;
export type Decider = keyof typeof DECIDERS;

/** Dates taken from the Universitaly procedures for AY 2026/27 and 2027/28. */
export const VISA_DEADLINES = [
  { year: "2026/27", date: "30 November 2026", iso: "2026-11-30" },
  { year: "2027/28", date: "31 October 2027", iso: "2027-10-31" },
] as const;

/** True once the whole deadline day has passed (Italian time is close enough to UTC+1 for a day-level check). */
export function isDeadlinePassed(iso: string, now: Date = new Date()): boolean {
  return now.getTime() > new Date(`${iso}T23:59:59+01:00`).getTime();
}

export interface ChecklistDocument {
  label: string;
  detail: string;
  /** "required": the cited source lists it for everyone in this step. "conditional": only in some cases. */
  need: "required" | "conditional";
  source?: SourceId;
}

export interface ApplicationStage {
  id: string;
  title: string;
  decider: Decider;
  summary: string;
  documents: ChecklistDocument[];
  sources: SourceId[];
}

/**
 * The five stages, in the order Universitaly's "First steps" gives them.
 * Documents marked required are those an official source lists for this step;
 * everything that depends on the university or programme is marked conditional.
 */
export const APPLICATION_STAGES: ApplicationStage[] = [
  {
    id: "choose",
    title: "Choose a programme and read its call",
    decider: "programme",
    summary:
      "Each programme publishes its own call (bando) with entry requirements, documents and deadlines. Read it before you prepare anything else.",
    documents: [
      {
        label: "The programme's call and admission requirements",
        detail: "Note the grades, subjects, tests, English proof and dates it asks for.",
        need: "required",
        source: "universitalyFirstSteps",
      },
      {
        label: "Italian language test",
        detail: "Only for programmes taught in Italian: the university tests your Italian.",
        need: "conditional",
        source: "universitalyFirstSteps",
      },
    ],
    sources: ["universitalyFirstSteps"],
  },
  {
    id: "apply",
    title: "Apply to the university",
    decider: "university",
    summary:
      "You apply on the university's own portal. The university alone evaluates your foreign qualifications and decides on admission.",
    documents: [
      {
        label: "Documents listed in the university's call",
        detail: "Usually passport, transcripts and certificates, and English proof — but the list and format are set by each university.",
        need: "required",
        source: "universitalyProcedures",
      },
      {
        label: "CIMEA statement or Declaration of Value",
        detail: "Some universities ask for one at this stage. The embassy in Dhaka asks for one with the visa application (stage 4).",
        need: "conditional",
        source: "universitalyProcedures",
      },
      {
        label: "CV, motivation letter, references, portfolio or test results",
        detail: "Only when the programme's call asks for them.",
        need: "conditional",
      },
    ],
    sources: ["universitalyProcedures"],
  },
  {
    id: "preenrol",
    title: "Pre-enrol on Universitaly",
    decider: "university",
    summary:
      "Create a Universitaly account and submit the pre-enrolment application. The university checks it and validates it online for the embassy. Validation is not a visa decision.",
    documents: [
      {
        label: "Universitaly account and pre-enrolment application",
        detail: "Universitaly is the only official channel for pre-enrolment and is free.",
        need: "required",
        source: "universitalyProcedures",
      },
      {
        label: "Letter of eligibility from the university",
        detail: "Issued when the university evaluates your application positively.",
        need: "required",
        source: "universitalyFirstSteps",
      },
    ],
    sources: ["universitalyFirstSteps", "universitalyProcedures"],
  },
  {
    id: "visa",
    title: "Apply for the study visa",
    decider: "embassy",
    summary:
      "In Bangladesh, VFS Global emails students registered on Universitaly to set up the appointment. The embassy decides on the visa and also assesses migration risk.",
    documents: [
      {
        label: "Your pre-enrolment as validated by the university",
        detail: "Bring a copy in the format the embassy asks for.",
        need: "required",
        source: "universitalyFirstSteps",
      },
      {
        label: "CIMEA certificate or Declaration of Value",
        detail: "Proof that your study certificate is authentic. The embassy in Dhaka asks for one of the two.",
        need: "required",
        source: "embassyDhakaNotice",
      },
      {
        label: "Language certificate",
        detail:
          "IELTS with a score of at least 6.0 (only IELTS for English), not older than two years on the visa application date. Not needed only if your university has verified your language level and recorded a report on Universitaly; MOI accepted for admission does not count. The 10 June 2026 notice adds that it must state oral comprehension, written comprehension, speaking and writing.",
        need: "required",
        source: "embassyStudyChecklist",
      },
      {
        label: "Proof of financial means",
        detail:
          "MAECI sets the minimum for AY 2026/27 and 2027/28 university-enrolment visas at €10,179.85 a year. The embassy notice accepts funds of the applicant or of a parent, grandparent, sibling, uncle or aunt, or cousin; the VFS checklist lists sponsors differently, so confirm yours with the embassy or VFS.",
        need: "required",
        source: "embassyDhakaNotice",
      },
      {
        label: "Everything on the VFS study checklist",
        detail: "Including the type D visa form and passport. Read the current checklist before your appointment.",
        need: "required",
        source: "vfsStudyChecklist",
      },
    ],
    sources: ["embassyStudyChecklist", "embassyDhakaNotice", "vfsBangladesh", "vfsStudyChecklist", "maeciStudyFaq"],
  },
  {
    id: "arrive",
    title: "Arrive and finish enrolment",
    decider: "university",
    summary:
      "Within 8 working days of arriving on a study visa, book your permit of stay at the local Questura. Then finish enrolment as your university instructs.",
    documents: [
      {
        label: "Permit of stay appointment (Questura)",
        detail: "Within 8 working days of arrival.",
        need: "required",
        source: "universitalyFirstSteps",
      },
      {
        label: "Original documents for enrolment",
        detail: "Your university tells you which originals to bring.",
        need: "required",
        source: "universitalyFirstSteps",
      },
    ],
    sources: ["universitalyFirstSteps"],
  },
];

/** Official checklists and forms shown on /checklist, in reading order. */
export const OFFICIAL_CHECKLISTS: SourceId[] = [
  "vfsStudyChecklist",
  "visaFormD",
  "embassyDhakaNotice",
  "vfsBangladesh",
  "maeciStudyFaq",
  "universitalyProcedures",
  "vfsExchangeChecklist",
  "vfsInternshipChecklist",
  "vfsVocationalChecklist",
];
