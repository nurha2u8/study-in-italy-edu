import { createServerFn } from "@tanstack/react-start";
import unis from "@/data/universities.json";
import { uniFacts, cityLife, NATIONAL } from "@/data/student-life";
import { guides } from "@/data/guides";
import { callAgentRouter } from "@/lib/agentrouter";
import { checkRateLimit, SECURITY_TIERS, getClientIpFromContext, validatePayloadSize } from "@/lib/rate-limiter";

type Uni = { slug: string; name: string; city: string; region: string; website: string; source_url?: string | null };
export type Status = "researching" | "applied" | "offer" | "visa" | "arrived";
export type ChecklistItem = { phase: string; task: string; detail: string; sources: { title: string; url: string }[] };
export type ChecklistResult = { university: string | null; items: ChecklistItem[]; error: string | null };

const STATUS_TEXT: Record<Status, string> = {
  researching: "still researching / not applied yet",
  applied: "applied, waiting for the admission result",
  offer: "received an offer/admission letter, not yet applied for visa",
  visa: "visa applied or approved, preparing to travel",
  arrived: "already arrived in Italy",
};

function buildSources(u: Uni) {
  const s: { title: string; url: string }[] = [];
  const add = (title: string, url: string | null | undefined) => { if (url) s.push({ title, url }); };
  add(`${u.name} – official website`, u.website);
  add(`${u.name} – programmes / application portal`, u.source_url);
  const f = uniFacts(u.slug);
  add(`${u.name} – housing`, f?.housing_url);
  add(`${u.name} – international office`, f?.intl_office_url);
  const c = cityLife(u.city);
  add(`${u.city} transit${c?.transit?.operator ? ` (${c.transit.operator})` : ""}`, c?.transit?.operator_url);
  add(`Agenzia delle Entrate office – ${u.city}`, c?.agenzia_entrate?.url);
  add(`Questura – ${u.city}`, c?.questura?.url);
  add("Codice fiscale for non-residents (Agenzia delle Entrate)", NATIONAL.codiceFiscaleUrl);
  add("Permesso di soggiorno portal", NATIONAL.permessoUrl);
  add("National health service (SSN) for foreigners", NATIONAL.ssnUrl);
  add("Universitaly – pre-enrolment & visa", "https://www.universitaly.it/");
  add("Study in Italy (Ministry of Foreign Affairs)", "https://studyinitaly.esteri.it/");
  add("Italian visa requirements (Visto per l'Italia)", "https://vistoperitalia.esteri.it/");
  add("CIMEA Diplome – comparability and verification", "https://cimea-diplome.it/");
  for (const g of guides) add(`Our guide: ${g.title}`, `/guides/${g.slug}`);
  add(`Our ${u.name} student-life guide`, `/blog/${u.slug}`);
  return s;
}

function findSourcesByKeywords(sources: { title: string; url: string }[], keywords: string[]) {
  return sources.filter((s) => keywords.some((k) => s.title.toLowerCase().includes(k.toLowerCase())));
}

function generateLocalChecklist(u: Uni, level: string, status: Status, sources: { title: string; url: string }[]): ChecklistItem[] {
  const lvl = level === "bachelors" ? "Bachelor's" : level === "masters" ? "Master's" : "PhD";
  const items: ChecklistItem[] = [];

  const add = (phase: string, task: string, detail: string, searchKeywords: string[]) => {
    let matched = findSourcesByKeywords(sources, searchKeywords);
    if (!matched.length) matched = [sources[0]!];
    items.push({ phase, task, detail, sources: matched.slice(0, 3) });
  };

  // 1. Research & Preparation
  if (status === "researching") {
    add(
      "1. Research & Preparation",
      `Review ${u.name} ${lvl} entry requirements`,
      `Verify admission prerequisites, minimum CGPA/GPA, accepted English certifications (IELTS or MOI), and official application call intake deadlines for ${lvl} studies.`,
      ["programmes", "official website", "qualification"]
    );
    add(
      "1. Research & Preparation",
      "Prepare Europass CV and Motivation Letter",
      "Format your academic curriculum vitae following the standard European Europass format and write a clear, personalized letter of motivation tailored to your curriculum.",
      ["official website", "Our guide"]
    );
    add(
      "1. Research & Preparation",
      `Submit online application on ${u.name} portal`,
      `Upload your academic transcripts, degree certificate, English proof, passport, and recommendation letters on the official university portal.`,
      ["programmes", "official website"]
    );
  }

  // 2. Academic Recognition & Universitaly
  if (status === "researching" || status === "applied") {
    add(
      "2. Qualification Recognition & Universitaly",
      "Obtain DOV (Declaration of Value) or CIMEA Statements",
      "Get either a Declaration of Value (DOV) — after Education Board and Ministry of Foreign Affairs attestation, through VFS Dhaka — or a CIMEA statement of comparability and verification. The Embassy of Italy in Dhaka asks for one of the two with the visa application; your university may also ask for one.",
      ["CIMEA", "Universitaly", "Our guide"]
    );
    add(
      "2. Qualification Recognition & Universitaly",
      "Submit Universitaly pre-enrolment application",
      `Create an account on the Universitaly portal (universitaly.it) and submit the pre-enrolment application for your ${u.name} programme. ${u.name} checks it and validates it online for the embassy; validation is not a visa decision.`,
      ["Universitaly", "Study in Italy"]
    );
  }

  // 3. Scholarship & Financial Aid (DSU)
  if (status === "researching" || status === "applied" || status === "offer") {
    add(
      "3. Regional Scholarship & Financial Aid",
      "Gather ISEE Parificato documentation in Bangladesh",
      `Prepare your family income certificates, property ownership valuation, bank balance certificate as of Dec 31, and FRC, translated into Italian and legalized by the Ministry of Foreign Affairs.`,
      ["Study in Italy", "Our guide"]
    );
    add(
      "3. Regional Scholarship & Financial Aid",
      `Apply for regional DSU scholarship in ${u.region}`,
      `Submit your regional DSU scholarship application online according to ${u.region}'s official bando (tuition waivers, meals/accommodation, and stipends vary by region; MUR AY 2026/27 national reference minimums start from €2,890.16 in sede to €7,171.11 fuori sede).`,
      ["Study in Italy", "official website"]
    );
  }

  // 4. Visa Application
  if (status === "applied" || status === "offer" || status === "visa") {
    add(
      "4. Italian Student Visa (National Type D)",
      "Prepare a language certificate the embassy accepts",
      "The Embassy of Italy in Dhaka (notice of 10 June 2026) accepts language certificates issued by globally recognised institutes or by universities that clearly state your level in listening, reading, speaking and writing. What your university accepted for admission may not be enough for the visa: check the current VFS checklist.",
      ["Visto per l'Italia", "Our guide"]
    );
    add(
      "4. Italian Student Visa (National Type D)",
      "Download the current VFS study checklist and type D visa form",
      "Download the current Embassy/VFS study checklist and the long-term type D visa form, and prepare every document in the format the checklist asks for, including the passport rules it sets.",
      ["Visto per l'Italia", "Universitaly"]
    );
    add(
      "4. Italian Student Visa (National Type D)",
      "Watch for the VFS Global appointment email",
      "VFS Global emails students registered on Universitaly to set up the appointment, using the email address you gave Universitaly. Watch that inbox.",
      ["Visto per l'Italia", "Universitaly"]
    );
    add(
      "4. Italian Student Visa (National Type D)",
      "Assemble financial solvency proof and accommodation dossier",
      "Under official MAECI guidance for AY 2026–2027 and 2027–2028 university-enrolment visas, minimum financial resources are €10,179.85/year (first year for multi-year courses); complementarily, the VFS Bangladesh checklist requires applicant and sponsor personal bank statements covering the previous 12 months, justifiable sources of funds, and repatriation funds (or return ticket). Disclose any scholarship—scholarship assignment does not exempt you from proving financial means—and confirm sponsor eligibility directly with Embassy Dhaka / VFS Global.",
      ["Visto per l'Italia", "housing"]
    );
  }

  // 5. Pre-Departure
  if (status === "offer" || status === "visa") {
    add(
      "5. Pre-Departure & Logistics",
      `Secure accommodation in ${u.city}`,
      `Explore university student residences, private student flats, or shared rooms in ${u.city} and secure an official contract for visa and settlement.`,
      ["housing", "student-life"]
    );
    add(
      "5. Pre-Departure & Logistics",
      "Pack legalized original certificates & book flights",
      "Carry all original legalized educational certificates, CIMEA PDFs, visa copy, passport photos, and Euro cash in your carry-on baggage.",
      ["Our guide", "student-life"]
    );
  }

  // 6. Arrival in Italy
  if (status === "visa" || status === "arrived") {
    add(
      "6. First Week in Italy",
      `Obtain Codice Fiscale in ${u.city}`,
      `Visit the Agenzia delle Entrate office in ${u.city} with your passport and visa to receive your official Italian tax identification number.`,
      ["Codice fiscale", "Agenzia delle Entrate"]
    );
    add(
      "6. First Week in Italy",
      "Apply for Permesso di Soggiorno within 8 working days",
      `Within 8 working days of arriving on a study visa, start your permit of stay: pick up the 'kit giallo' at a Poste Italiane office, complete the form, pay the postal fee, and attend your Questura appointment in ${u.city}.`,
      ["Permesso di soggiorno", "Questura"]
    );
    add(
      "6. First Week in Italy",
      `Get Italian SIM card and ${u.city} public transport pass`,
      `Activate a local Italian mobile carrier plan (e.g. Iliad, TIM, Vodafone) and purchase a discounted monthly student transit pass.`,
      ["transit", "student-life"]
    );
  }

  // 7. University Matriculation & Healthcare
  if (status === "visa" || status === "arrived") {
    add(
      "7. University Enrolment & Healthcare",
      `Complete in-person matriculation at ${u.name}`,
      `Present your original legalized academic degrees, CIMEA statements, and visa at the International Students Desk to finalize your enrollment.`,
      ["international office", "official website"]
    );
    add(
      "7. University Enrolment & Healthcare",
      "Register for Italian SSN public healthcare",
      "Pay the annual student contribution via postal slip to register with the Italian National Health Service (ASL/SSN) and choose a general practitioner doctor.",
      ["National health service", "Our guide"]
    );
    add(
      "7. University Enrolment & Healthcare",
      "Open an Italian IBAN bank account",
      "Open an Italian student bank account (such as Intesa Sanpaolo, Revolut, or PostePay Evolution) to receive DSU scholarship stipends and manage finances.",
      ["student-life", "Our guide"]
    );
  }

  return items;
}

export const generateChecklist = createServerFn({ method: "POST" })
  .validator((d: { slug: string; level: string; status: Status; notes: string }) => ({
    slug: String(d?.slug ?? ""),
    level: ["bachelors", "masters", "phd"].includes(d?.level) ? d.level : "masters",
    status: (Object.keys(STATUS_TEXT) as Status[]).includes(d?.status) ? d.status : "researching",
    notes: String(d?.notes ?? "").slice(0, 400),
  }))
  .handler(async ({ data }): Promise<ChecklistResult> => {
    try {
      if (!validatePayloadSize(data, 8192)) {
        return { university: null, items: [], error: "Request payload exceeds allowed limit." };
      }

      const clientIp = await getClientIpFromContext();
      const limit = checkRateLimit(clientIp, SECURITY_TIERS.GENERAL_FUNCTIONS);
      if (!limit.allowed) {
        return {
          university: null,
          items: [],
          error: `Too many requests. Please wait ${limit.retryAfterSeconds} seconds before generating another checklist.`,
        };
      }

      const u = (unis as Uni[]).find((x) => x.slug === data.slug) || (unis as Uni[])[0];
      if (!u) return { university: null, items: [], error: "Please pick a university from the list." };
      const sources = buildSources(u);

      // Deterministic high-speed official baseline
      const localItems = generateLocalChecklist(u, data.level, data.status, sources);

      // If user provided extra notes, optionally consult AgentRouter to enrich with custom advice
      if (data.notes && data.notes.length > 5) {
        try {
          const prompt = `Student is applying to ${u.name} in ${u.city}, Italy for ${data.level}.
Current status: ${STATUS_TEXT[data.status]}.
Student note: ${data.notes}.
Please provide any specific additional advice for this student in 1-2 practical bullet points.`;

          const aiAdvice = await callAgentRouter({
            prompt,
            instructions: "You are an expert Italian university admission and consular advisor. Provide concise, highly accurate advice citing official rules (Universitaly, CIMEA, DSU).",
            model: process.env["AGENTROUTER_MODEL"] || "gpt-6.1-sol"
          });

          if (aiAdvice) {
            localItems.unshift({
              phase: "Assistant suggestion (not official guidance)",
              task: "Suggestion based on your note",
              detail: aiAdvice,
              sources: [sources[0]!, sources[1] || sources[0]!],
            });
          }
        } catch {
          // fallback cleanly
        }
      }

      return { university: u.name, items: localItems, error: null };
    } catch (err) {
      console.error("generateChecklist error:", err);
      return {
        university: null,
        items: [],
        error: err instanceof Error ? err.message : "Failed to generate checklist.",
      };
    }
  });
