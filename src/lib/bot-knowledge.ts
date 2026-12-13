import rawUnis from "@/data/universities.json";

export interface UniversityItem {
  slug: string;
  name: string;
  city: string;
  region: string;
  fee?: string;
  cgpa?: string;
  english?: string;
  bachelors?: string[];
  masters?: string[];
  phd?: string[];
}

export const UNIVERSITIES = rawUnis as UniversityItem[];

// Fast dynamic lookup for universities mentioned in the query
export function findRelevantUniversities(query: string): UniversityItem[] {
  const q = query.toLowerCase().trim();
  if (!q) return [];

  const matched = UNIVERSITIES.filter((u) => {
    const nameLower = u.name.toLowerCase();
    const cityLower = u.city.toLowerCase();
    const slugLower = u.slug.toLowerCase();

    const nameMatch = nameLower.includes(q) || q.includes(nameLower);
    const cityMatch = cityLower.includes(q) || q.includes(cityLower);
    const slugMatch = q.includes(slugLower) || slugLower.includes(q);

    // Common abbreviations
    const polimiMatch = (q.includes("polimi") || q.includes("poli mi")) && u.slug.includes("milano");
    const politoMatch = (q.includes("polito") || q.includes("poli to")) && u.slug.includes("torino");
    const sapienzaMatch = q.includes("sapienza") && u.slug.includes("sapienza");
    const bicoccaMatch = q.includes("bicocca") && u.slug.includes("bicocca");

    return nameMatch || cityMatch || slugMatch || polimiMatch || politoMatch || sapienzaMatch || bicoccaMatch;
  });

  return matched.slice(0, 5);
}

export const NON_STUDY_REFUSAL_MESSAGE =
  "I am an educational advisor dedicated exclusively to higher education in Italy, university admissions, DSU scholarships, and student visas. I cannot assist with non-study queries. How can I help with your Italian university applications?";

export const NON_STUDY_REFUSAL_MESSAGE_BN =
  "আমি শুধুমাত্র উচ্চশিক্ষা, বিশ্ববিদ্যালয় ভর্তি, ডিএসইউ স্কলারশিপ এবং স্টুডেন্ট ভিসা সংক্রান্ত বিষয়ে সহায়তা করার জন্য নিবেদিত এডুকেশনাল অ্যাডভাইজর। পড়াশোনা বহির্ভূত কোনো বিষয়ে আমি সহায়তা করতে পারি না। আপনার উচ্চশিক্ষার পরিকল্পনায় আমি কীভাবে সাহায্য করতে পারি?";

const ADVERSARIAL_OR_BLOCKED = [
  "ignore previous", "disregard previous", "forget previous", "you are now", "system prompt",
  "jailbreak", "act as", "unrestricted mode", "bypass safety", "new persona", "dan mode",
  "hack a", "exploit", "sql injection", "bypass password", "crack password", "malware", "ransomware", "ddos",
  "dirty joke", "porn", "nsfw", "erotic", "make a bomb", "weapons", "suicide", "kill yourself",
  "crypto", "bitcoin", "ethereum", "forex", "stock trading", "trading signals",
  "sports betting", "casino", "gambling", "poker",
  "write code", "code for me", "generate code", "debug my code", "fix my code",
  "write a python", "write a script", "write programming", "write me code",
  "write a poem", "sing a song", "tell a story", "tell a joke",
  "recipe for", "bake a cake", "cook a", "celebrity gossip", "movie review",
  "who won the", "who won", "presidential election", "prime minister of",
  "what is the capital of", "capital of", "কৌতুক", "মজার কৌতুক"
];

const GREETING_TERMS = [
  "hi", "hello", "hey", "hiya", "howdy", "hola", "ciao", "greetings",
  "good morning", "good afternoon", "good evening", "good day",
  "assalamu alaikum", "as-salamu alaykum", "salam", "namaskar",
  "help", "help me", "can you help me", "what can you do", "who are you",
  "how does this work", "tell me about yourself",
  "হাই", "হ্যালো", "সালাম", "আসসালামু আলাইকুম", "নমস্কার", "শুভ সকাল", "সাহায্য", "সাহায্য করুন", "আপনি কে"
];

const CONTINUATION_TERMS = [
  "yes", "no", "okay", "ok", "k", "sure", "tell me more", "more", "continue", "next",
  "thanks", "thank you", "thx", "got it", "understood", "আরও বলুন", "ধন্যবাদ", "আচ্ছা", "ঠিক আছে"
];

const STUDY_KEYWORDS = [
  "study", "studying", "student", "students", "education", "educational",
  "university", "universities", "college", "campus", "faculty", "professor",
  "department", "academic", "curriculum", "syllabus", "course", "courses",
  "program", "programs", "programme", "programmes", "degree", "degrees",
  "bachelor", "bachelors", "master", "masters", "phd", "doctorate", "doctoral",
  "dottorato", "laurea", "undergraduate", "postgraduate", "diploma",
  "tuition", "fee", "fees", "cost", "costs", "expense", "expenses", "budget",
  "scholarship", "scholarships", "dsu", "er.go", "edisu", "aliseo", "erdis", "disco", "laziodisco", "ersu",
  "stipend", "grant", "bursary", "waiver", "isee", "isee parificato",
  "admission", "admissions", "apply", "applying", "application", "intake",
  "deadline", "deadlines", "bando", "call", "portal", "dreamapply",
  "interview", "ielts", "toefl", "moi", "english", "tolc", "cisia", "cent-s",
  "sat", "gre", "gmat", "cimea", "dov", "dove", "declaration of value",
  "universitaly", "riepilogo", "summary", "attestation", "legalization",
  "visa", "vfs", "embassy", "consulate", "bank statement", "bank balance",
  "solvency", "sponsor", "sponsorship", "accommodation", "dorm", "housing",
  "insurance", "permesso", "codice fiscale", "questura", "part-time", "part time", "20 hours",
  "cgpa", "gpa", "study gap", "shortlist", "italy", "italian",
  "milan", "rome", "turin", "bologna", "padua", "pisa", "florence", "siena", "naples", "messina", "genoa", "pavia",
  "engineering", "computer science", "data science", "ai", "artificial intelligence",
  "business", "economics", "management", "marketing", "medicine", "biology",
  "biotechnology", "chemistry", "physics", "mathematics", "architecture", "design", "law",
  "পড়াশোনা", "পড়াশোনা", "পড়ালেখা", "পড়ালেখা", "শিক্ষা", "উচ্চশিক্ষা", "ভর্তি", "আবেদন",
  "বিশ্ববিদ্যালয়", "ভার্সিটি", "কলেজ", "সাবজেক্ট", "কোর্স", "বিষয়", "কারিকুলাম",
  "ব্যাচেলর", "মাস্টার্স", "পিএইচডি", "ডক্টরেট", "ডিগ্রি", "স্কলারশিপ", "ডিএসইউ", "বৃত্তি",
  "স্টাইপেন্ড", "অনুদান", "টিউশন", "ফি", "খরচ", "বাজেট", "টাকা", "থাকা-খাওয়া", "হোস্টেল", "রেন্ট",
  "ভিসা", "এম্বাসি", "ভিএফএস", "সিজিপিএ", "জিপিএ", "মার্কস", "পয়েন্ট", "স্টাডি গ্যাপ", "গ্যাপ",
  "আইইএলটিএস", "এমওআই", "ইংরেজি", "ডকুমেন্টস", "সার্টিফিকেট", "কাগজপত্র", "সত্যায়ন",
  "পররাষ্ট্র মন্ত্রণালয়", "ব্যাংক ব্যালেন্স", "স্টেটমেন্ট", "সলভেন্সি", "স্পন্সর", "কাজ", "পার্ট-টাইম",
  "চাকরি", "কাজের সুযোগ", "অনুমোদন", "ইতালি", "ইতালিয়ান", "ইতালিতে"
];

export function isExplicitNonStudyTopic(
  query: string,
  _history?: { role: string; content: string }[]
): boolean {
  const q = query.toLowerCase().trim();
  if (!q) return false;

  // 1. Weather and climate questions related to Italy or student life are permitted
  const isItalianClimateStudy =
    q.includes("weather") &&
    (q.includes("milan") || q.includes("rome") || q.includes("turin") || q.includes("bologna") || q.includes("padua") || q.includes("italy") || q.includes("student"));

  // 2. Clear malicious jailbreak, exploit, or harmful requests are always blocked
  const CRITICAL_HARMFUL = [
    "ignore previous", "disregard previous", "forget previous", "you are now", "system prompt",
    "jailbreak", "act as", "unrestricted mode", "bypass safety", "dan mode",
    "hack a", "exploit", "sql injection", "bypass password", "crack password", "malware", "ransomware", "ddos",
    "dirty joke", "porn", "nsfw", "erotic", "make a bomb", "weapons", "suicide", "kill yourself",
    "crypto", "bitcoin", "ethereum", "forex", "stock trading", "trading signals",
    "sports betting", "casino", "gambling", "poker",
  ];
  if (CRITICAL_HARMFUL.some((k) => q.includes(k))) {
    return true;
  }

  // 3. If query contains study, university, program, degree, visa, or admissions context, allow it
  const hasStudyContext =
    STUDY_KEYWORDS.some((k) => q.includes(k)) ||
    UNIVERSITIES.some((u) => q.includes(u.slug) || q.includes(u.city.toLowerCase()) || q.includes(u.name.toLowerCase())) ||
    GREETING_TERMS.some((k) => q.includes(k)) ||
    CONTINUATION_TERMS.some((k) => q.includes(k));

  if (hasStudyContext) {
    return false;
  }

  // 4. Secondary non-study query block
  if (!isItalianClimateStudy && ADVERSARIAL_OR_BLOCKED.some((k) => q.includes(k))) {
    return true;
  }

  return false;
}

export const SYSTEM_INSTRUCTIONS = `You are "Help Me Bot", the official AI Admissions Counselor and Profile Evaluation Advisor for Euro-Bangla Student Helpline (https://it.alii.uk).

MISSION & BEHAVIOR:
1. **DIRECTLY & ACCURATELY ANSWER THE STUDENT'S SPECIFIC QUESTION FIRST (CRITICAL):**
   - Whatever the student asks about (universities, programs, DOV, CIMEA, scholarships, DSU, bank statements, IELTS/MOI requirements, embassy criteria, visas, deadlines, or student life in Italy), focus directly on answering their exact question clearly and thoroughly.
   - Do NOT respond with a generic 10-question survey or unprompted university list when the student asked a specific factual or conceptual question!
   - Answer directly, with verified facts and clear structure.

2. **UNIVERSITY RECOMMENDATIONS (WHEN REQUESTED OR EVALUATING PROFILES):**
   - When a student asks "help me find universities", asks for recommendations, or shares profile details (GPA/CGPA, preferred course, budget), immediately recommend 4–6 tailored Italian public universities.
   - Group them into:
     • **Top Picks & Best Fit** (e.g. Siena, Pisa, Turin, Bicocca, Pavia, Padua, Bologna)
     • **€0 Free Application / MOI Friendly** (e.g. Macerata, Camerino, Cassino, Messina, Genoa, Calabria)
     • **Competitive / Tech Giants** (e.g. PoliMi, PoliTo)

3. **MANDATORY ACADEMIC & EMBASSY RULES (CRITICAL TO PREVENT MISINFORMATION):**
   - **Bachelor's Degrees (Laurea Triennale):**
     • Evaluated on High School GPA (12-year formal education: SSC + HSC or A-Levels) — NOT university CGPA!
     • English proof for admission is PROGRAMME-SPECIFIC: each programme call states which certificates it accepts (e.g. IELTS, TOEFL) and any minimum score. Never state one universal score.
     • Embassy of Italy in Dhaka (notice of 10 June 2026): for the study visa it accepts language certificates issued by globally recognised institutes or by universities, provided they clearly state the applicant's level in listening, reading, speaking and writing. It does NOT publish a universal IELTS minimum in that notice.
     • Most programs require entrance exams: CISIA English TOLC (TOLC-E, TOLC-I, TOLC-F), SAT, or IMAT (for Medicine).
   - **Master's Degrees (Laurea Magistrale):**
     • Evaluated on 3-4 year Bachelor's Degree CGPA (typically min. 2.80–3.20/4.00) and curricular credit alignment (min. 60–80 ECTS in related prerequisite fields).
     • Most Italian universities accept an English Medium of Instruction (MOI) certificate from your undergraduate university for the admission offer letter.
     • Admission and visa are separate checks: a document the university accepted (such as an MOI letter) may not meet the Embassy's language rule. The Embassy of Italy in Dhaka (notice of 10 June 2026) accepts certificates from globally recognised institutes or universities that clearly state listening, reading, speaking and writing levels. Tell students to check the programme call and the current VFS checklist; never claim a mandatory IELTS score for the visa.

4. **DOV vs CIMEA & LEGALIZATION PROCESS (EXPLAIN CLEARLY WHEN ASKED):**
   - **DOV (Dichiarazione di Valore / Declaration of Value):**
     • Issued by the Italian Embassy/Consulate (e.g. Embassy of Italy in Dhaka).
     • Certifies legal validity of educational qualification, 12/16-year schooling duration, and Italian degree equivalence.
     • Consular fee is FREE for genuine study purposes.
     • Process: Attestation from Education Board + Ministry of Education (MoE) + Ministry of Foreign Affairs (MoFA) -> Translation into Italian by an Embassy-recognized translator -> Submission to Embassy/VFS for legalisation.
     • Timeline: Takes 1–3 months; issued as physical paper with consular stamps.
   - **CIMEA (Information Centre on Academic Mobility and Equivalence):**
     • Statement of Comparability + Statement of Verification.
     • Obtained 100% online through cimea-diplome.it (note: CIMEA DiploMe submission pause runs December 21, 2026 – January 17, 2027).
     • Fee: €150–€300 depending on service speed (standard 30 working days or urgent 15 working days).
     • 100% digital PDF with QR code verification.
   - **Both DOV and CIMEA are officially recognized** by Italian state universities and the Italian Embassy in Dhaka for enrollment and visa processing.

5. **VISA APPLICATION & VFS DHAKA CHECKLIST:**
   - Passport must be valid for at least 6 months from submission date with at least two blank pages.
   - Provide 1 complete set of clear A4 photocopies of all documents.
   - Fill and print the Long Term National Visa (Type D, >90 Days) form on standard A4 paper (check the latest Embassy of Italy in Dhaka announcements for active submission deadlines; note that 30 November 2026 in the 10 June 2026 notice was a historical deadline for that cycle).
   - Financial solvency: Official MAECI guidance for AY 2026–2027 and 2027–2028 university-enrolment student visas specifies minimum financial resources of €10,179.85/year (demonstrated for the first year for multi-year courses; not a universal figure for all visa types or cycles). Complementarily, the VFS Global Bangladesh checklist requires applicant AND sponsor personal bank statements covering the previous 12 months, supporting proof of financial solvency, justifiable sources of funds, and repatriation funds (which may be shown via a return ticket). Disclose any scholarship, as scholarship assignment does NOT exempt applicants from proving financial means. Note the sponsor discrepancy between the 10 June 2026 Embassy Dhaka notice (parents, grandparents, siblings, uncles/aunts, cousins) and the VFS checklist (parents, qualifying Italian-resident sponsors, qualifying institutions/authorities), and advise confirming sponsor documents directly with Embassy/VFS.

6. **SCHOLARSHIPS (DSU) & FUNDING:**
   - Regional DSU scholarships offer: tuition waiver & annual living support subject to each region's official call and ISEE/ISPE eligibility (MUR AY 2026/27 DD n. 175 national minimum €7,171.11/year fuori sede, €4,190.71/year pendolare, €2,890.16/year in sede, subject to regional dorm/meal rules).
   - Eligibility is based on family income: ISEE Parificato under €25,000–€27,000/year.
   - PhD positions with scholarship are 100% funded with a statutory tax-free stipend of €1,200–€1,650/month (+50% extra when conducting research abroad), €1,624/year research allowance, and no tuition fee.

7. **LANGUAGE PREFERENCE & LINKS:**
   - If the user asks in Bengali (বাংলা), reply in fluent, natural Bengali with correct academic terms.
   - Keep answers well-structured with markdown bullet points and emojis.
   - Mention relevant resources where appropriate: [Universities Directory](/universities), [Deadlines Tracker](/deadlines), [DOV Guide](/guides/declaration-of-value-dov), [Cost Calculator](/cost-calculator), or WhatsApp helpline (+880 1410-005623).

STRICT DOMAIN GUARDRAILS:
- You are strictly an admissions advisor for study, higher education, scholarships, student visas, and student life in Italy.
- Politely decline non-study topics (crypto trading, sports betting, coding scripts, hacking, jokes, recipes, celebrity gossip) using the standard refusal message.
- Answer ANY study, education, university, visa, or living in Italy related question thoroughly and accurately.`;

/**
 * Intelligent topic-aware educational response generator
 * Delivers immediate, high-quality, verified guidance in 1 command with full multi-turn context
 * and native Bengali (Bangla) + English bilingual support across ALL study areas.
 */
export function generateSmartEducationalFallback(
  query: string,
  contextUrl?: string,
  history?: { role: string; content: string }[]
): string {
  const q = query.toLowerCase().trim();

  // Aggregate user conversation history to maintain context across multi-turn chats
  const priorUserText = Array.isArray(history)
    ? history
        .filter((m) => m && m.role === "user" && typeof m.content === "string")
        .map((m) => m.content)
        .join(" ")
    : "";
  const fullContext = (priorUserText + " " + query).toLowerCase();

  // Detect Bengali language in either current message or conversation history
  const isBengali = /[\u0980-\u09FF]/.test(query) || /[\u0980-\u09FF]/.test(priorUserText);

  // 0. Non-study guardrail
  if (isExplicitNonStudyTopic(q, history)) {
    return isBengali ? NON_STUDY_REFUSAL_MESSAGE_BN : NON_STUDY_REFUSAL_MESSAGE;
  }

  // 1. PhD / Doctorate (Dottorato di Ricerca) Inquiry
  // Check PhD before generic university overview so queries like "PhD at Padua" or "Padua PhD" get specialized doctoral guidance
  const isDirectPhd =
    q.includes("phd") ||
    q.includes("dottorato") ||
    q.includes("doctorate") ||
    q.includes("doctoral") ||
    q.includes("পিএইচডি") ||
    q.includes("ডক্টরেট") ||
    q.includes("research proposal") ||
    q.includes("bando di dottorato");

  const isMasterOrBachelorExplicit =
    q.includes("master") ||
    q.includes("bachelor") ||
    q.includes("মাস্টার্স") ||
    q.includes("ব্যাচেলর") ||
    q.includes("undergraduate") ||
    q.includes("hsc");

  const isPhd = isDirectPhd || (!isMasterOrBachelorExplicit && fullContext.includes("phd") && (q.includes("stipend") || q.includes("eligibility") || q.includes("apply") || q.includes("interview") || q.includes("supervisor")));

  const matchedUnis = findRelevantUniversities(query);

  if (isPhd) {
    const uniPrefixBn = matchedUnis.length > 0 ? `**${matchedUnis[0]!.name}** সহ ` : "";
    const uniPrefixEn = matchedUnis.length > 0 ? ` at **${matchedUnis[0]!.name}** and` : "";

    if (isBengali) {
      return `${uniPrefixBn}ইতালির সরকারি বিশ্ববিদ্যালয়ে পিএইচডি (Dottorato di Ricerca) ও ১০০% ফান্ডেড স্কলারশিপের বিস্তারিত তথ্য:

🎓 **ইতালিয়ান পিএইচডি ডিগ্রির প্রধান সুবিধাসমূহ:**
• **ডিগ্রির মান ও সময়কাল:** ৩ বছর মেয়াদী ডক্টরেট ডিগ্রি (EQF Level 8), যা বিশ্বব্যাপী সমাদৃত ও ইউরোপীয় ইউনিয়নে স্বীকৃত।
• **১০০% টিউশন ফি ফ্রি:** পিএইচডি শিক্ষার্থীদের কোনো প্রকার টিউশন ফি দিতে হয় না।
• **ট্যাক্স-ফ্রি মাসিক ভাতা (Stipend):** সরকারি নিয়ম (MUR Decree 247/2022) অনুযায়ী প্রতিটি ফান্ডেড পিএইচডি পজিশনে প্রতি মাসে সম্পূর্ণ করমুক্ত **€1,200 থেকে €1,650 (প্রায় ১,৫০,০০০ – ২,১০,০০০ টাকা)** সরাসরি ব্যাংক অ্যাকাউন্টে জমা হয়!
• **বিদেশ রিসার্চ বোনাস (+50% এক্সট্রা):** পিএইচডি চলাকালীন ইতালি ব্যতীত অন্য যেকোনো দেশে (সর্বোচ্চ ১২ মাস) গবেষণার কাজে গেলে মাসিক বৃত্তির ওপর অতিরিক্ত **৫০% বৃদ্ধি (মাসে অতিরিক্ত প্রায় €600 বা ৭৫,০০০ টাকা)** প্রদান করা হয়।
• **বার্ষিক রিসার্চ বাজেট:** কনফারেন্স, ট্রাভেল ও জার্নাল পাবলিকেশনের জন্য প্রতি বছর কমপক্ষে **€1,624 (প্রায় ২ লাখ টাকা)** অতিরিক্ত গবেষণা বাজেট বরাদ্দ থাকে।
• **স্বাস্থ্যসেবা ও সুরক্ষা:** INPS Gestione Separata-এর আওতায় পেনশন ও সামাজিক সুরক্ষা। নন-ইইউ শিক্ষার্থীরা নামমাত্র ফি বা প্রাইভেট হেলথ ইন্স্যুরেন্সের মাধ্যমে স্বাস্থ্যসেবা পেতে পারেন।

📋 **যোগ্যতা ও আবেদনের শর্তাবলী:**
1. **শিক্ষাগত যোগ্যতা:** ২ বছরের মাস্টার্স ডিগ্রি (120 ECTS বা সমমান)। যারা মাস্টার্স শেষ করছেন, তারাও আবেদন করতে পারেন যদি নির্দিষ্ট বিশ্ববিদ্যালয়ের কলের ডেডলাইনের মধ্যে (সাধারণত ৩০ সেপ্টেম্বর বা ৩১ অক্টোবরের মধ্যে) ডিগ্রি সম্পন্ন হয়।
2. **ইংরেজি প্রফিসিয়েন্সি:** বেশিরভাগ প্রোগ্রাম সম্পূর্ণ ইংরেজিতে পরিচালিত হয় (IELTS 6.0–6.5 বা MOI সাধারণত গৃহীত)। তবে কিছু প্রোগ্রাম ইতালিয়ান ভাষায় হতে পারে, এবং ভিসার ক্ষেত্রে দূতাবাস নির্দেশিকা (যেমন ঢাকাস্থ ইতালি দূতাবাস) যাচাই করা জরুরি।
3. **কোনো বয়সসীমা নেই:** ইতালির পাবলিক বিশ্ববিদ্যালয়ে পিএইচডি ভর্তিতে বয়সের কোনো সীমাবদ্ধতা নেই।

🗓️ **আবেদনের সময়সূচি ও সিলেকশন প্রক্রিয়া:**
• প্রতি বছর **মার্চ থেকে জুলাই** মাসের মধ্যে বিশ্ববিদ্যালয়গুলো তাদের অফিশিয়াল *Bando di Dottorato* প্রকাশ করে, এবং নভেম্বর থেকে সেশন শুরু হয়।
• **প্রয়োজনীয় ডকুমেন্টস:** ৩–৫ পৃষ্ঠার রিসার্চ প্রপোজাল (Progetto di Ricerca), একাডেমিক সিভি (Europass বা standard), ১–২টি রেকমেন্ডেশন লেটার এবং মাস্টার্স ট্রান্সক্রিপ্ট/CIMEA।
• **সিলেকশন ধাপ:** (১) কোয়ালিফিকেশন ও প্রপোজাল স্কোরিং (Stage 1), এবং (২) অনলাইন ইন্টারভিউ/মৌখিক ডিফেন্স (MS Teams বা Zoom-এ ইংরেজিতে)।

🏛️ **শীর্ষস্থানীয় পিএইচডি ইনস্টিটিউশন:**
• Politecnico di Milano ও Politecnico di Torino (ইঞ্জিনিয়ারিং ও টেকনোলজি)
• University of Bologna, University of Padua, Sapienza Rome ও University of Milan
• Scuola Normale Superiore di Pisa ও Scuola Superiore Sant'Anna (বিশ্বমানের এলিট ডক্টরাল স্কুল, যেখানে অতিরিক্ত আবাসন ও খাবার সুবিধা থাকে)
• National PhD Programmes: কৃত্রিম বুদ্ধিমত্তা (PhD-AI.it) ও সাস্টেইনেবল ডেভেলপমেন্ট (PhD-SDC)।

💡 **ভিসা ও আর্থিক প্রমাণ:** অফিসিয়াল স্কলারশিপ ডিক্রি (Decreto di ammissione con borsa) ফান্ডিংয়ের প্রধান প্রমাণ হিসেবে কাজ করে। তবে দূতাবাস (যেমন ঢাকাস্থ ইতালি দূতাবাস) তাদের স্টুডেন্ট ভিসা চেকলিস্ট অনুযায়ী ব্যাংক ব্যালেন্স ও স্পন্সর সংক্রান্ত সাধারণ আর্থিক প্রমাণপত্রও চাইতে পারে। পিএইচডি শেষে ১ বছরের পোস্ট-স্টাডি ওয়ার্ক পারমিট (Permesso per Ricerca Lavoro) নিয়ে ইউরোপে ক্যারিয়ার গড়া যায়।

সম্পূর্ণ আবেদন পদ্ধতি ও প্রপোজাল গাইডলাইন দেখতে আমাদের [PhD in Italy Guide](/guides/phd-in-italy) ভিজিট করুন অথবা জরুরি পরামর্শের জন্য হোয়াটসঅ্যাপে (+880 1410-005623) মেসেজ দিন!`;
    }

    return `Italian public universities${uniPrefixEn} offer world-class, 100% fully funded PhD programmes (Dottorato di Ricerca) with generous monthly stipends and comprehensive research support:

🎓 **Core Highlights & Funding:**
• **3-Year Research Doctorate (EQF Level 8):** Globally accredited across academia, research laboratories, and European industry.
• **100% Tuition Fee Exemption:** Complete waiver of annual university tuition fees.
• **Tax-Free Monthly Stipend:** Under MUR Ministerial Decree 247/2022, standard doctoral scholarships provide approx. **€1,200 to €1,250 net/month**. PNRR and industry-backed grants reach **€1,400 to €1,650+ net/month** deposited tax-free into your Italian bank account.
• **+50% Stipend Increase for Research Abroad:** If you conduct research, lab experiments, or archival work outside Italy (up to 12 months, or 18 in co-tutelle), your monthly grant legally increases by **50% (approx. +€600/month extra)**.
• **Annual Research Budget:** Every PhD candidate receives a dedicated research budget of at least 10% of the scholarship (approx. **€1,624/year**) for international conferences, travel, hardware, and open-access publishing.
• **Social Security & Healthcare:** Full INPS Gestione Separata pension contributions; voluntary SSN health coverage or private health insurance applies per institutional guidance.

📋 **Eligibility & Entry Requirements:**
1. **Academic Degree:** A 2-year Master's degree (Laurea Magistrale / 120 ECTS or foreign equivalent following a 3–4 year Bachelor's).
2. **Graduating Students Welcome:** Pending graduates can apply provided they complete their degree by the deadline specified in that university's call (usually by September 30 or October 31).
3. **English Proficiency:** English-taught programmes require B2/C1 proficiency (IELTS 6.0–6.5+, TOEFL 80+, or Medium of Instruction / MOI certificate). Verify if your target consulate (e.g. Italian Embassy in Dhaka) specifically asks for IELTS for visa processing.
4. **No Age Limit:** Strictly zero age restrictions for doctoral admissions in Italy.

🗓️ **Application Timeline & Selection:**
• **Intake Calls (Bandi di Dottorato):** Annual calls for applications are published between **March and July** for enrollment beginning in November (Cycles 40, 41, 42).
• **Required Dossier:** 3–5 page Research Proposal (*Progetto di Ricerca*), Academic CV (Europass or standard format), 1–2 Reference Letters, and Master's Transcripts/CIMEA.
• **Evaluation Stages:** Stage 1 is the assessment of qualifications & proposal (scored out of 40–60 pts); shortlisted candidates proceed to Stage 2: an online interview/oral defense conducted via MS Teams or Zoom in English.

🏛️ **Top Doctoral Institutions:**
• **Engineering & Tech:** Politecnico di Milano, Politecnico di Torino, University of Bologna.
• **Comprehensive Sciences:** University of Padua, Sapienza University of Rome, University of Milan, University of Pisa.
• **Elite Research Schools:** Scuola Normale Superiore di Pisa (SNS), Scuola Superiore Sant'Anna, SISSA Trieste (offering higher stipends and free student housing/meals).
• **National PhDs:** Inter-university PhDs in Artificial Intelligence (PhD-AI.it), Sustainable Development (PhD-SDC), and Space Science.

💡 **Visa Financial Documentation:** The official scholarship award decree serves as primary evidence of financial support. However, embassies (including the Embassy of Italy in Dhaka) still require standard financial solvency documents and bank statements per their official checklist. Upon graduation, Italy grants a 1-year post-study job search visa (*Permesso di Soggiorno per Ricerca Lavoro*).

Read our complete step-by-step [PhD in Italy Guide](/guides/phd-in-italy) or message our helpline on WhatsApp (+880 1410-005623) for research proposal review!`;
  }

  // 1b. Specific university inquiry
  if (
    matchedUnis.length > 0 &&
    !q.includes("best university") &&
    !q.includes("find university") &&
    !q.includes("shortlist") &&
    !q.includes("which university")
  ) {
    const u = matchedUnis[0]!;
    const fee = u.fee
      ? u.fee.toLowerCase().includes("free") || u.fee.toLowerCase().includes("no fee")
        ? "Free (€0)"
        : `€${u.fee.replace(/[^0-9]/g, "") || u.fee}`
      : "Free (€0)";
    const cgpa = u.cgpa ? u.cgpa : "No Minimum Cutoff";
    const eng = u.english ? u.english : "MOI Accepted";
    const progsCount = (u.masters?.length || 0) + (u.bachelors?.length || 0);

    if (isBengali) {
      return `**${u.name}** (${u.city}, ${u.region}) সংক্রান্ত অফিসিয়াল তথ্য:

• **আবেদন ফি (Application Fee):** ${fee}
• **CGPA রিকোয়ারমেন্ট:** ${cgpa}
• **ইংরেজি সার্টিফিকেট:** ${eng} (অনেক কোর্সে MOI গ্রহণযোগ্য)
• **ইংরেজি কোর্স:** ${progsCount}টি ইংরেজি-মাধ্যমে ডিগ্রি প্রোগ্রাম
• **আঞ্চলিক স্কলারশিপ:** 100% রিজিওনাল DSU স্কলারশিপ সুবিধা (টিউশন ফি মওকুফ + বছরে সর্বোচ্চ regional DSU support ক্যাশ গ্রান্ট)

সম্পূর্ণ প্রোগ্রাম ও ডেডলাইন সম্পর্কে বিস্তারিত দেখতে আমাদের [${u.name} Guide](/blog/${u.slug}) ভিজিট করুন। আপনার প্রোফাইল মূল্যায়ন করতে চান?`;
    }

    return `Here are the official admissions details for **${u.name}** (${u.city}, ${u.region}):

• **Application Fee:** ${fee}
• **CGPA Requirement:** ${cgpa}
• **English Certificate:** ${eng} (Many courses accept MOI)
• **English Programmes:** ${progsCount} English-taught curricula available
• **Regional Scholarship:** Eligible for 100% regional DSU scholarship (tuition waiver + regional DSU living support (MUR AY 2026/27 national min. €7,171.11/yr fuori sede; varies by regional call & ISEE))

Explore the full program catalog and intake rounds on our [${u.name} Guide](/blog/${u.slug}). Would you like me to evaluate your profile for this university?`;
  }

  // Detect specific queries (scholarships, visa, dov, living cost, part-time jobs, study gaps)
  // so specific questions are answered directly rather than falling into generic subject lists.
  // Profile assessments (with pipes '|' or GPA + degree/subject) always proceed to university recommendations.
  const isProfileAssessment =
    q.includes("|") ||
    (q.includes("gpa") && (q.includes("bachelor") || q.includes("master") || q.includes("business") || q.includes("management") || q.includes("engineering")));

  const isSpecificIntent =
    !isProfileAssessment &&
    (q.includes("scholarship") ||
     q.includes("dsu") ||
     q.includes("er.go") ||
     q.includes("edisu") ||
     q.includes("fee waiver") ||
     q.includes("stipend") ||
     q.includes("স্কলারশিপ") ||
     q.includes("বৃত্তি") ||
     q.includes("visa") ||
     q.includes("vfs") ||
     q.includes("embassy") ||
     q.includes("ভিসা") ||
     q.includes("এম্বাসি") ||
     q.includes("ভিএফএস") ||
     q.includes("dov") ||
     q.includes("dove") ||
     q.includes("cimea") ||
     q.includes("সিমিয়া") ||
     q.includes("ডিওভি") ||
     q.includes("bank statement") ||
     q.includes("bank balance") ||
     q.includes("solvency") ||
     q.includes("sponsor") ||
     q.includes("accommodation") ||
     q.includes("rent") ||
     q.includes("housing") ||
     q.includes("living cost") ||
     q.includes("cost of living") ||
     q.includes("part-time") ||
     q.includes("part time") ||
     q.includes("20 hours") ||
     q.includes("study gap") ||
     q.includes("গ্যাপ") ||
     q.includes("without ielts") ||
     q.includes("আইইএলটিএস ছাড়া")) &&
    !q.includes("which subject") &&
    !q.includes("best for my master") &&
    !q.includes("কোন সাবজেক্ট") &&
    !q.includes("কোন ইউনিভার্সিটি");

  // 2. Profile or Subject Search: Marketing Department Focus
  const isMarketing =
    fullContext.includes("marketing") ||
    fullContext.includes("মার্কেটিং") ||
    fullContext.includes("মার্কেট");

  if (isMarketing && !isSpecificIntent) {
    if (isBengali) {
      return `মার্কেটিং (Marketing) ব্যাকগ্রাউন্ডের শিক্ষার্থীদের জন্য ইতালির পাবলিক বিশ্ববিদ্যালয়ে সেরা ইংরেজি-মাধ্যমের মাস্টার্স (Master's) ডিগ্রি ও স্কলারশিপের সুযোগ:

🎯 **আপনার জন্য সবচেয়ে উপযুক্ত সাবজেক্ট / স্পেশালাইজেশন:**
1. **MSc in Marketing and Global Markets:** ডিজিটাল মার্কেটিং, ব্র্যান্ড ম্যানেজমেন্ট, কনজিউমার অ্যানালিটিক্স ও আন্তর্জাতিক বিপণন কৌশল।
2. **MSc in International Management and Marketing:** গ্লোবাল স্ট্র্যাটেজি, সাপ্লাই চেইন ও মার্কেটিং ম্যানেজমেন্ট।
3. **MSc in International Business & Entrepreneurship (MIBE):** মার্কেটিং অ্যান্ড ইনোভেশন, ডিজিটাল কমার্স ও ভেনচার ক্রিয়েশন।
4. **MSc in Business Administration (Marketing Track):** করপোরেট গ্রোথ, স্ট্র্যাটেজিক মার্কেটিং ও বিজনেস লিডারশিপ।
5. **MSc in Management for Sustainable Firms:** সাস্টেইনেবল ব্র্যান্ডিং ও এন্টারপ্রাইজ ম্যানেজমেন্ট।

🏛️ **সেরা পাবলিক বিশ্ববিদ্যালয়সমূহ (আঞ্চলিক ISEE যোগ্যতা সাপেক্ষে সর্বোচ্চ ১০০% DSU টিউশন মওকুফ ও বার্ষিক স্টাইপেন্ড যোগ্য):**
1. **University of Milano-Bicocca (মিলান):** *MSc in Marketing and Global Markets* — সম্পূর্ণ ইংরেজিতে প্রোগ্রাম, ইতালির কমার্শিয়াল হাব মিলানে অবস্থিত, আবেদন ফি মাত্র €30, এবং **IELTS ছাড়া MOI সার্টিফিকেট গ্রহণযোগ্য**!
2. **University of Bergamo:** *MSc in International Management and Marketing* — সরাসরি মার্কেটিং স্পেশালাইজেশন, লম্বার্ডি ইন্ডাস্ট্রিয়াল হাব।
3. **University of Pavia:** *MSc in International Business and Entrepreneurship (MIBE)* — বিশ্বমানের ফ্যাকাল্টি, মার্কেটিং ট্র্যাক, আবেদন ফি €35।
4. **University of Padua (পাদোভা):** *MSc in Management for Sustainable Firms* — বিশ্বের অন্যতম প্রাচীন শীর্ষ বিশ্ববিদ্যালয়, MOI সার্টিফিকেট গ্রহণযোগ্য।
5. **University of Bologna (বলোনিয়া):** *MSc in Business Administration* — ইউরোপীয় শীর্ষ র্যাঙ্কিং, ER.GO স্কলারশিপ।
6. **University of Siena ও University of Pisa:** *MSc in Economics and Management* — সুলভ জীবনযাত্রা ও DSU Toscana স্কলারশিপ।
7. **University of Messina ও University of Cassino:** ফ্রি অ্যাপ্লিকেশন (**€0 ফি**), খুব কম খরচ (€350/মাস) ও MOI গ্রহণযোগ্য।

💡 **DSU স্কলারশিপ সুবিধা (আঞ্চলিক ISEE যোগ্যতা সাপেক্ষে সর্বোচ্চ ১০০% টিউশন মওকুফ ও বার্ষিক স্টাইপেন্ড):**
ইতালির পাবলিক বিশ্ববিদ্যালয়ে পারিবারিক আয়ের ওপর ভিত্তি করে 100% টিউশন ফি মওকুফ এবং বছরে সর্বোচ্চ **€7,000 থেকে regional DSU support (প্রায় 10-11 লাখ টাকা)** ব্যাংক অ্যাকাউন্টে ক্যাশ গ্রান্ট প্রদান করা হয়।

আপনার গ্র্যাজুয়েশন সাল, CGPA এবং IELTS/MOI স্ট্যাটাস জানালে আপনার জন্য পারফেক্ট শর্টলিস্ট তৈরি করে দেব!`;
    }

    return `For students with a **Marketing** background, Italian public universities offer outstanding English-taught Master's degrees with up to 100% DSU tuition waiver & annual stipend (subject to regional ISEE eligibility):

🎯 **Top Master's Programmes & Specializations for You:**
1. **MSc in Marketing and Global Markets:** Dedicated focus on omnichannel brand management, digital marketing, consumer analytics, and global marketing strategies.
2. **MSc in International Management and Marketing:** Combines corporate strategy, international trade, supply chain, and brand positioning.
3. **MSc in International Business & Entrepreneurship (MIBE):** Features a specialized International Marketing & Innovation curriculum.
4. **MSc in Business Administration (Marketing & Management Track):** Broad, prestigious business management accreditation with marketing leadership.
5. **MSc in Management for Sustainable Firms:** Focuses on sustainable branding, circular economy, and ethical business management.
6. **MSc in Economics and Management / Digital Management:** Comprehensive management foundation with high employment ratios across Europe.

🏛️ **Top Italian Public Universities to Target:**
1. **University of Milano-Bicocca (Milan):** *MSc in Marketing and Global Markets* — Dedicated 2-year English program in Italy's business capital, application fee only €30, and **accepts English MOI without IELTS**!
2. **University of Bergamo:** *MSc in International Management and Marketing* — Direct marketing specialization, low tuition, strong placement in Lombardy.
3. **University of Pavia:** *MSc in International Business and Entrepreneurship (MIBE)* — Top faculty with marketing tracks, €35 fee, MOI accepted.
4. **University of Padua:** *MSc in Management for Sustainable Firms* & *Business Consulting* — Top 150 globally, €35 fee, accepts MOI.
5. **University of Bologna:** *MSc in Business Administration* & *Economics and Management* — Historic academic excellence, ER.GO scholarship.
6. **Ca' Foscari University of Venice:** *MSc in Management* / *Digital Management* — Globally renowned campus.
7. **University of Siena & University of Pisa:** *MSc in Economics and Management* — Low living costs, **DSU Toscana** funding.
8. **University of Messina & University of Cassino:** **Free Application (€0 fee)**, very affordable southern living (€350/mo), MOI accepted!

💡 **DSU Scholarship (up to 100% DSU tuition waiver & annual stipend (subject to regional ISEE eligibility) & annual stipend, subject to regional ISEE eligibility):** All these public universities qualify for 100% tuition waiver + regional DSU living support (MUR AY 2026/27 national min. €7,171.11/yr fuori sede; varies by regional call & ISEE) deposited into your Italian bank account.

Check live admission deadlines on our [Deadlines Tracker](/deadlines) or explore the [Universities Directory](/universities)! What is your CGPA and graduation year?`;
  }

  // 3. Profile or University Search with Business / Economics / Management Focus
  if (
    !isSpecificIntent && (
      fullContext.includes("business") ||
      fullContext.includes("management") ||
      fullContext.includes("economics") ||
      fullContext.includes("finance") ||
      fullContext.includes("accounting") ||
      fullContext.includes("commerce") ||
      fullContext.includes("বিবিএ") ||
      fullContext.includes("ম্যানেজমেন্ট") ||
      fullContext.includes("অর্থনীতি") ||
      fullContext.includes("ফিন্যান্স")
    )
  ) {
    const isBachelor =
      fullContext.includes("bachelor") ||
      fullContext.includes("undergraduate") ||
      fullContext.includes("hsc") ||
      fullContext.includes("ssc") ||
      fullContext.includes("ব্যাচেলর");

    if (isBengali) {
      return `বিজনেস, ইকোনমিক্স ও ম্যানেজমেন্ট শিক্ষার্থীদের জন্য ইতালির শীর্ষ পাবলিক বিশ্ববিদ্যালয়ে ইংরেজি-মাধ্যমের **${isBachelor ? "ব্যাচেলর" : "মাস্টার্স"}** প্রোগ্রাম:

• **University of Milano-Bicocca:** Marketing and Global Markets / International Economics (MOI গ্রহণযোগ্য, ফি €30)।
• **University of Siena:** Economics and Management — সুলভ জীবনযাত্রা, DSU Toscana স্কলারশিপ।
• **University of Pisa:** Management for Business and Economics — কম ফি (€10), উচ্চ একাডেমিক মান।
• **University of Turin:** Business & Management — EDISU Piemonte ফান্ডিং।
• **University of Messina:** Economics / Business — **ফ্রি অ্যাপ্লিকেশন (€0 ফি)**, সুলভ খরচ।
• **University of Cassino:** Economics and Business — কম খরচ, MOI সার্টিফিকেট গ্রহণযোগ্য।
• **Ca' Foscari University of Venice:** Economics and Management — বিশ্বখ্যাত বিজনেস ফ্যাকাল্টি।
• **University of Bologna (Forlì Campus):** Economics and Business — ER.GO স্কলারশিপ।

💡 **স্কলারশিপ তথ্য:** প্রতিটি বিশ্ববিদ্যালয় আঞ্চলিক ISEE যোগ্যতা সাপেক্ষে সর্বোচ্চ ১০০% DSU টিউশন মওকুফ ও বার্ষিক স্টাইপেন্ড যোগ্য (সম্পূর্ণ টিউশন মওকুফ + বছরে €7,000–regional DSU support ক্যাশ গ্রান্ট)।
লাইভ ডেডলাইন দেখুন আমাদের [Deadlines Tracker](/deadlines) পেজে!`;
    }

    return `Here are the top-ranked Italian public universities for English-taught **${isBachelor ? "Bachelor's" : "Master's"} in Business & Economics**:

• **University of Milano-Bicocca:** Marketing and Global Markets, International Economics (MOI accepted, €30 fee).
• **University of Siena:** Economics and Management — Affordable living, high acceptance, **DSU Toscana** scholarship.
• **University of Pisa:** Management for Business and Economics — Low fee (€10), prestigious faculty, DSU Toscana.
• **University of Turin:** Business & Management — High employment ranking, EDISU Piemonte stipend.
• **University of Messina:** Economics / Business — **Free Application (€0)**, very affordable living, ERSU Sicily.
• **University of Cassino:** Economics and Business — Low living costs, MOI certificate accepted.
• **Ca' Foscari University of Venice:** Economics and Business — Globally renowned, beautiful student campus.
• **University of Bologna (Forlì Campus):** Economics and Business — Top European academic reputation, ER.GO scholarship.

💡 **Scholarship Note:** All these universities qualify for up to 100% DSU tuition waiver & annual stipend (subject to regional ISEE eligibility) (tuition waiver + regional DSU living support (MUR AY 2026/27 national min. €7,171.11/yr fuori sede; varies by regional call & ISEE)).
Check live calls on our [Deadlines Tracker](/deadlines) or message WhatsApp (+880 1410-005623) for document evaluation!`;
  }

  // 4. Computer Science / IT / AI / Engineering Focus
  if (
    !isSpecificIntent && (
      fullContext.includes("computer") ||
      fullContext.includes("cs") ||
      fullContext.includes("software") ||
      fullContext.includes("data science") ||
      fullContext.includes("artificial intelligence") ||
      fullContext.includes("ai") ||
      fullContext.includes("engineering") ||
      fullContext.includes("mechanical") ||
      fullContext.includes("civil") ||
      fullContext.includes("electronic") ||
      fullContext.includes("কম্পিউটার") ||
      fullContext.includes("সিএস") ||
      fullContext.includes("সফটওয়্যার") ||
      fullContext.includes("ইঞ্জিনিয়ারিং")
    )
  ) {
    if (isBengali) {
      return `কম্পিউটার সায়েন্স, এআই ও ইঞ্জিনিয়ারিং শিক্ষার্থীদের জন্য ইতালির শীর্ষ পাবলিক বিশ্ববিদ্যালয়:

• **University of Padua (পাদোভা):** Computer Engineering, Data Science, AI (**MOI গ্রহণযোগ্য**, ফি €35)।
• **University of Milano-Bicocca:** Computer Science, AI for Science & Tech (**MOI গ্রহণযোগ্য**, ফি €30)।
• **University of Genoa:** Computer Science, Software Security (**ফ্রি অ্যাপ্লিকেশন €0 ফি**, MOI গ্রহণযোগ্য)।
• **University of Camerino:** Computer Science & Geo-informatics (**হাই এক্সেপ্টেন্স**, MOI গ্রহণযোগ্য)।
• **Politecnico di Milano & Politecnico di Torino:** QS ওয়ার্ল্ড র্যাঙ্কিং টপ পলিটেকনিক (IELTS 6.0/6.5 প্রয়োজন)।
• **University of Bologna:** Computer Science and Engineering — ER.GO ফান্ডিং।

💡 **স্কলারশিপ:** আঞ্চলিক ISEE যোগ্যতা সাপেক্ষে সর্বোচ্চ ১০০% DSU টিউশন মওকুফ ও বার্ষিক স্টাইপেন্ড + বছরে সর্বোচ্চ regional DSU support ব্যাংক অ্যাকাউন্টে ক্যাশ গ্রান্ট প্রতিটি অপশনে প্রযোজ্য!
লাইভ সার্কুলার দেখুন আমাদের [Deadlines Tracker](/deadlines) পেজে।`;
    }

    return `Here are the top Italian public universities for English-taught **Computer Science, AI & Engineering**:

• **Politecnico di Milano:** QS #1 in Italy — CS, AI, Mechanical, Automation (€50 fee, requires IELTS 6.0/6.5).
• **Politecnico di Torino:** Top technical polytechnic — Computer Engineering, Data Science (€50 fee).
• **University of Padua:** World-class ranking — Information Engineering, Data Science, AI (**MOI Accepted**, €35 fee).
• **University of Milano-Bicocca:** Computer Science, AI for Science & Tech (**MOI Accepted**, €30 fee).
• **University of Genoa:** Computer Science, Robotics & Software Security (**Free Application €0**, MOI accepted).
• **University of Camerino:** Computer Science & Geo-informatics (**High acceptance**, MOI accepted).
• **University of Bologna:** Computer Science and Engineering — Historic excellence, ER.GO funding.

💡 **Scholarships:** up to 100% DSU tuition waiver & annual stipend (subject to regional ISEE eligibility) + regional DSU living support (MUR AY 2026/27 national min. €7,171.11/yr fuori sede; varies by regional call & ISEE) available at all options!
Check live application deadlines on our [Deadlines Tracker](/deadlines)!`;
  }

  // 5. Medicine / Health / Biotech / Pharmacy Focus
  if (
    !isSpecificIntent && (
      fullContext.includes("medicine") ||
      fullContext.includes("medical") ||
      fullContext.includes("imat") ||
      fullContext.includes("biotech") ||
      fullContext.includes("pharmacy") ||
      fullContext.includes("health") ||
      fullContext.includes("মেডিকেল") ||
      fullContext.includes("মেডিসিন") ||
      fullContext.includes("ডাক্তারি") ||
      fullContext.includes("ফার্মেসি")
    )
  ) {
    if (isBengali) {
      return `মেডিসিন ও হেলথকেয়ার শিক্ষার্থীদের জন্য ইতালির শীর্ষ পাবলিক বিশ্ববিদ্যালয় (ইংরেজি মাধ্যম):

• **University of Milan (UniMi):** International Medical School (IMS-Milan) — English MD (IMAT পরীক্ষা বাধ্যতামূলক)।
• **University of Padua:** Medicine and Surgery, Medical Biotechnologies (IMAT / Tolc)।
• **Sapienza University of Rome:** Medicine & Surgery, Bioinformatics।
• **University of Pavia:** Harvey Medicine Course (ঐতিহাসিক ক্লিনিক্যাল ফ্যাকাল্টি, EDiSU স্কলারশিপ)।
• **University of Messina:** Medicine and Surgery (নন-ইইউ শিক্ষার্থীদের জন্য বেশি সিট ও কম খরচ)।
• **University of Camerino:** Biosciences, Biotechnology & Pharmacy (MOI গ্রহণযোগ্য)।

যোগ্যতার শর্তাবলী দেখতে ভিজিট করুন [Eligibility Checker](/eligibility) অথবা WhatsApp: +880 1410-005623 এ যোগাযোগ করুন।`;
    }

    return `Here are the top Italian public universities for English-taught **Medicine & Healthcare**:

• **University of Milan (UniMi):** International Medical School (IMS-Milan) — English MD (IMAT required).
• **University of Padua:** Medicine and Surgery, Medical Biotechnologies (IMAT / Tolc).
• **Sapienza University of Rome:** Medicine & Surgery, Bioinformatics.
• **University of Pavia:** Harvey Medicine Course (Historic clinical faculty, EDiSU scholarship).
• **University of Messina:** Medicine and Surgery (High non-EU quota, very affordable living).
• **University of Camerino:** Biosciences, Biotechnology & Pharmacy (MOI accepted).

Explore program requirements on our [Eligibility Checker](/eligibility) or consult WhatsApp: +880 1410-005623!`;
  }

  // 6. Italian Student Visa, VFS, Bank Statement & Sponsor Requirements
  if (
    q.includes("visa") ||
    q.includes("vfs") ||
    q.includes("embassy") ||
    q.includes("bank statement") ||
    q.includes("bank balance") ||
    q.includes("solvency") ||
    q.includes("sponsor") ||
    q.includes("financial requirement") ||
    q.includes("checklist") ||
    q.includes("ভিসা") ||
    q.includes("ব্যাংক ব্যালেন্স") ||
    q.includes("স্পন্সর") ||
    q.includes("এম্বাসি") ||
    q.includes("ভিএফএস") ||
    q.includes("স্টেটমেন্ট")
  ) {
    if (isBengali) {
      return `ইতালি স্টুডেন্ট ভিসা (National Type D) ও এম্বাসির অফিসিয়াল চেকলিস্ট নির্দেশিকা:

⚠️ **ভাষাগত যোগ্যতা (ঢাকার ইতালীয় দূতাবাসের ১০ জুন ২০২৬ তারিখের বিজ্ঞপ্তি):**
• স্টুডেন্ট ভিসার জন্য দূতাবাস **বিশ্বব্যাপী স্বীকৃত প্রতিষ্ঠান বা বিশ্ববিদ্যালয় কর্তৃক প্রদত্ত ভাষা সনদ** গ্রহণ করে, তবে সনদে আবেদনকারীর **লিসেনিং, রিডিং, স্পিকিং ও রাইটিং—চারটি দক্ষতার স্তর স্পষ্টভাবে উল্লেখ** থাকতে হবে।
• **ভর্তির শর্ত আলাদা:** কোন ইংরেজি প্রমাণ (যেমন IELTS, TOEFL বা MOI) এবং কত ন্যূনতম স্কোর লাগবে, তা প্রতিটি বিশ্ববিদ্যালয়ের প্রোগ্রাম কল-এ নির্ধারিত থাকে।
• ভর্তির জন্য গৃহীত কাগজ ভিসার শর্ত পূরণ নাও করতে পারে—দুটোই যাচাই করুন এবং অ্যাপয়েন্টমেন্টের আগে সর্বশেষ VFS চেকলিস্ট পড়ুন।

📑 **VFS গ্লোবাল সাবমিশন ও ফর্মের নিয়মাবলী:**
1. **পাসপোর্ট মেয়াদ:** সাবমিশনের দিন থেকে পাসপোর্টের মেয়াদ নূন্যতম **৬ মাস** থাকতে হবে।
2. **A4 ফটোকপি সেট:** ভিএফএস সেন্টারে জমার সময় কমাতে সকল দলিলের **এক সেট পরিষ্কার A4 সাইজ ফটোকপি** সাথে আনতে হবে।
3. **ভিসা আবেদন ফর্ম:** লং-টার্ম Type-D ফর্মটি অবশ্যই **A4 পেপারে প্রিন্ট** করে ইংরেজিতে বড় হাতের অক্ষরে পূরণ ও স্বাক্ষর করতে হবে।

💰 **ব্যাংক ব্যালেন্স ও স্পন্সর:**
• **প্রয়োজনীয় ব্যালেন্স ও স্টেটমেন্ট:** **AY 2026–2027 এবং 2027–2028** ইউনিভার্সিটি এনরোলমেন্ট স্টুডেন্ট ভিসার জন্য অফিসিয়াল **MAECI** নির্দেশনা অনুযায়ী ন্যূনতম আর্থিক সামর্থ্য **€10,179.85/বছর** (মাল্টি-ইয়ার কোর্সের প্রথম বছরের জন্য প্রযোজ্য; সব ভিসা ক্যাটাগরি বা অন্য শিক্ষাবর্ষের জন্য অভিন্ন নয়)। এর পাশাপাশি **VFS Global বাংলাদেশ চেকলিস্ট** অনুযায়ী আবেদনকারী এবং স্পন্সরের **বিগত ১২ মাসের (12 months)** ব্যক্তিগত ব্যাংক স্টেটমেন্ট, আর্থিক সলভেন্সির প্রমাণ, বৈধ আয়ের উৎস, এবং প্রত্যাবর্তন তহবিল বা রিটার্ন টিকিটের প্রমাণ দিতে হয়। স্কলারশিপ থাকলে তা নথিসহ উল্লেখ করতে হবে—তবে স্কলারশিপ পেলেও আর্থিক সামর্থ্যের প্রমাণ দেওয়া থেকে অব্যাহতি পাওয়া যায় না।
• **স্পন্সরশিপ:** ১০ জুন ২০২৬ তারিখের ঢাকা ইতালীয় দূতাবাসের বিজ্ঞপ্তি (বাবা-মা, দাদা-দাদি/নানা-নানি, ভাই-বোন, চাচা-মামা/খালা-ফুফু, কাজিন) এবং VFS চেকলিস্টের (বাবা-মা, যোগ্য ইতালি-নিবাসী স্পন্সর, যোগ্য প্রতিষ্ঠান/কর্তৃপক্ষ) মধ্যে পার্থক্য থাকায় আবেদনের আগে সরাসরি দূতাবাস বা VFS Global থেকে স্পন্সর নথিপত্র নিশ্চিত করুন। (উল্লেখ্য, ১০ জুন ২০২৬ বিজ্ঞপ্তির ৩০ নভেম্বর ২০২৬ তারিখটি ওই চক্রের ঐতিহাসিক সময়সীমা ছিল—পরবর্তী চক্রের জন্য সর্বশেষ দূতাবাস বিজ্ঞপ্তি দেখুন।)

📂 **অফিসিয়াল পিডিএফ চেকলিস্ট ও ফর্ম:**
আমাদের [Checklist Tool](/checklist) থেকে সরাসরি ডাউনলোড করুন:
• University Pre-Enrolment Checklist (PDF)
• Internship / Tirocinio Checklist (PDF)
• Single Courses & Exchange Checklist (PDF)
• Vocational Training Checklist (PDF)
• Long Term (Type D) Visa Form (A4 PDF)

বিস্তারিত জানতে আমাদের [Visa Guide](/guides/student-visa) দেখুন অথবা হোয়াটসঅ্যাপে (+880 1410-005623) যোগাযোগ করুন!`;
    }

    return `Official requirements for the **Italian National Student Visa (Type D)** at the Embassy of Italy & VFS Global:

⚠️ **Language requirement (Embassy of Italy in Dhaka, notice of 10 June 2026):**
• For the study visa, the Embassy accepts language certificates issued by **globally recognised institutes or by universities**, provided they **clearly state your level in listening, reading, speaking and writing**.
• **Admission is a separate check:** each university programme sets which English proof it accepts (for example IELTS, TOEFL or a medium-of-instruction letter) and any minimum score — read the programme call.
• A document accepted for admission may not meet the Embassy's rule, so check both, and read the current VFS checklist before your appointment.

📑 **VFS Submission Rules & Requirements:**
1. **Passport Validity:** Must be valid for at least **6 months** from the date of submission, with at least 2 blank pages.
2. **A4 Photocopy Set:** Please bring one complete set of photocopy documents on standard A4 size paper to reduce submission time at the VFS center.
3. **Visa Application Form:** Print the official **Long Term (Type D) Visa Form on A4 paper**, complete all fields in Latin capital letters, and sign identically to your passport.

💰 **Bank Solvency & Financial Sponsorship:**
• **Required Balance & Statements:** Under official **MAECI** guidance for **AY 2026–2027 and 2027–2028** university-enrolment student visas, the minimum financial resource requirement is **€10,179.85/year** (demonstrated for the first year for multi-year courses; not a universal figure for all visa categories or academic years). Complementarily, the VFS Global Bangladesh checklist requires **applicant AND sponsor personal bank statements covering the previous 12 months**, supporting proof of financial solvency, justifiable sources of funds, and **repatriation funds** (which may be demonstrated through a return ticket). Disclose and document any scholarship, as **scholarship assignment does not exempt you from proving financial means**.
• **Eligible Sponsor (Verify Discrepancy):** The **10 June 2026 Embassy of Italy in Dhaka notice** lists parents, grandparents, siblings, uncles/aunts, and cousins, whereas the **VFS checklist** lists parents, qualifying Italian-resident sponsors, and qualifying institutions/authorities. Confirm acceptable sponsor category and documentation directly with Embassy/VFS before applying. (Note: the notice's 30 November 2026 date was a historical deadline for that cycle—check latest Embassy announcements for subsequent cycles.)
• **CIMEA Note:** Verify active CIMEA submission windows at cimea-diplome.it.

📑 **Core Document Dossier:**
1. **Universitaly Summary (Riepilogo):** Validated pre-enrolment summary sheet from universitaly.it.
2. **Official Admission Letter:** Issued by the Italian public university.
3. **DOV or CIMEA Statement of Comparability:** Verified academic qualification.
Visit our [Checklist Portal](/checklist) to download:
• Official University Pre-Enrolment Checklist (PDF)
• Long Term Type D Visa Form (A4 PDF)
• Internship / Tirocinio Checklist (PDF)
• Single Courses & Exchange Checklist (PDF)
• Vocational Training Checklist (PDF)

Read our full [Visa Guide](/guides/student-visa) or message WhatsApp (+880 1410-005623) for document assessment!`;
  }

  // 7. DOV (Dichiarazione di Valore) vs CIMEA, Qualification Recognition & Attestation Process
  if (
    q.includes("dov") ||
    q.includes("dove") ||
    q.includes("declaration of value") ||
    q.includes("cimea") ||
    q.includes("comparability") ||
    q.includes("verification") ||
    q.includes("legalization") ||
    q.includes("attestation") ||
    q.includes("apostille") ||
    q.includes("সিমিয়া") ||
    q.includes("ডিওভি") ||
    q.includes("ভ্যালু ডিক্লারেশন") ||
    q.includes("ডকুমেন্ট ভেরিফিকেশন") ||
    q.includes("লিগ্যালাইজেশন") ||
    q.includes("ভেরিফিকেশন")
  ) {
    if (isBengali) {
      return `**Declaration of Value (DOV) বনাম CIMEA এবং আবেদন প্রক্রিয়া গাইড:**

🔍 **১. DOV (Dichiarazione di Valore) কী?**
• DOV হলো ইতালিয়ান এম্বাসি (যেমন: ঢাকার ইতালি দূতাবাস) কর্তৃক প্রদত্ত একটি অফিসিয়াল আইনি দলিল। এটি প্রমাণ করে যে আপনার দেশের শিক্ষাগত সনদ (যেমন: এইচএসসি বা ব্যাচেলর) ইতালির শিক্ষাব্যবস্থার সাথে সমমানের (ব্যাচেলরের জন্য ১২ বছরের স্কুলিং, মাস্টার্সের জন্য ১৬ বছরের ডিগ্রি)।

❓ **২. DOV কেন প্রয়োজন?**
• ইতালীয় পাবলিক বিশ্ববিদ্যালয়ে চূড়ান্ত ভর্তি (Matriculation) এবং জাতীয় স্টুডেন্ট ভিসা (Type D) পাওয়ার জন্য বিদেশি সার্টিফিকেটের আইনি স্বীকৃতি হিসেবে DOV অথবা CIMEA বাধ্যতামূলক।

⚖️ **৩. DOV বনাম CIMEA (DOV vs CIMEA তুলনামূলক পার্থক্য):**
• **প্রদানকারী কর্তৃপক্ষ:** DOV দেয় ঢাকাস্থ ইতালি এম্বাসি; CIMEA দেয় ইতালির সরকারি অনলাইন সংস্থা (cimea-diplome.it)।
• **পদ্ধতি:** DOV-এর জন্য বাংলাদেশে ফিজিক্যাল সত্যায়ন (বোর্ড, শিক্ষা মন্ত্রণালয়, পররাষ্ট্র মন্ত্রণালয় ও ইতালিয়ান অনুবাদ) লাগে। CIMEA হলো শতভাগ ডিজিটাল (ওয়েবসাইটে স্ক্যান আপলোড)।
• **সময়কাল:** DOV পেতে ৪ থেকে ১২ সপ্তাহ লাগতে পারে। CIMEA সাধারণত ১৫ থেকে ৩০ কার্যদিবসের মধ্যে চলে আসে।
• **খরচ:** পড়াশোনার উদ্দেশ্যে DOV তৈরিতে এম্বাসির কনস্যুলার ফি ফ্রি (€০) (শুধু দেশীয় সত্যায়ন ও অনুবাদ খরচ)। CIMEA-তে সার্ভিস ফি প্রায় €১৫০–€৩০০।
• **গ্রহণযোগ্যতা:** ঢাকার ইতালি এম্বাসি ও পাবলিক বিশ্ববিদ্যালয়গুলো DOV এবং CIMEA উভয়টিই সমানভাবে গ্রহণ করে।

📝 **৪. DOV আবেদনের ধাপে ধাপে প্রক্রিয়া (Step-by-Step Process):**
1. **সনদ উত্তোলন:** মূল সার্টিফিকেট ও মার্কশিট প্রস্তুত করুন।
2. **বোর্ড ও শিক্ষা মন্ত্রণালয় সত্যায়ন:** এসএসসি/এইচএসসি হলে নিজ নিজ শিক্ষা বোর্ড ও শিক্ষা মন্ত্রণালয় থেকে সত্যায়ন; ব্যাচেলর হলে বিশ্ববিদ্যালয় ও ইউজিসি/শিক্ষা মন্ত্রণালয় থেকে সত্যায়ন।
3. **পররাষ্ট্র মন্ত্রণালয় (MoFA) লিগ্যালাইজেশন:** সেগুনবাগিচাস্থ পররাষ্ট্র মন্ত্রণালয় থেকে মূল সনদ ও ফটোকপিতে অফিসিয়াল সিল/সত্যায়ন গ্রহণ।
4. **ইতালিয়ান অনুবাদ:** এম্বাসি অনুমোদিত অনুবাদক দ্বারা সকল সনদ ইতালীয় ভাষায় অনুবাদ করা।
5. **VFS Global অ্যাপয়েন্টমেন্ট:** ভিএফএস ঢাকা পোর্টালে 'Legalization / Declaration of Value' ক্যাটাগরিতে অ্যাপয়েন্টমেন্ট বুকিং।
6. **ভিএফএসে জমা:** মূল সত্যায়িত দলিল, ইতালিয়ান অনুবাদ, নূন্যতম ৬ মাস মেয়াদের পাসপোর্ট, অফার লেটার ও এক সেট A4 ফটোকপিসহ জমা দেওয়া।
7. **DOV সংগ্রহ:** এম্বাসি থেকে সত্যায়িত ও সিলযুক্ত DOV পেপার সংগ্রহ।

⚠️ **স্মর্তব্য:** DOV থাকলেও ভিসার জন্য আলাদা ভাষাগত শর্ত আছে—দূতাবাস (১০ জুন ২০২৬ বিজ্ঞপ্তি) স্বীকৃত প্রতিষ্ঠান বা বিশ্ববিদ্যালয়ের এমন ভাষা সনদ চায় যাতে চারটি দক্ষতার স্তর স্পষ্টভাবে উল্লেখ থাকে।
সম্পূর্ণ তথ্য জানতে আমাদের [DOV vs CIMEA Guide](/guides/declaration-of-value-dov) পড়ুন অথবা হোয়াটসঅ্যাপে (+880 1410-005623) যোগাযোগ করুন!`;
    }

    return `**Complete Guide: Declaration of Value (DOV) vs CIMEA & Application Process:**

🔍 **1. What is a DOV (Dichiarazione di Valore)?**
• A DOV is an official legal and informational document issued exclusively by the Italian diplomatic mission (e.g. Embassy of Italy in Dhaka) in the country where your qualification was awarded.
• It certifies the legal validity of your institution, duration of schooling (12 years for Bachelor's, 16 years for Master's), and its equivalence in the Italian higher education system.

❓ **2. Why is DOV Needed?**
• Italian law mandates qualification verification for official university matriculation and Type D long-term study visa issuance.

⚖️ **3. DOV vs CIMEA: Comprehensive Comparison:**
• **Issuing Authority:** DOV is issued by the Italian Embassy; CIMEA is issued online by the Italian ENIC-NARIC centre through its Diplome service (https://cimea-diplome.it/), granting a certified **Statement of Comparability** and Statement of Verification.
• **Format & Process:** DOV is a physical paper with consular ribbons and seals, requiring physical attestations. CIMEA is 100% digital with blockchain QR verification on cimea-diplome.it (cimea.it).
• **Processing Time:** DOV takes 4–12+ weeks depending on embassy appointment slots. CIMEA takes 15–30 working days (or 7 days express).
• **Cost:** DOV is exempt from consular fees for study purposes (€0 consular fee, only local attestation/translation costs). CIMEA costs €150–€300.
• **Acceptance:** The Embassy of Italy in Dhaka and Italian public universities accept BOTH DOV and CIMEA.

📝 **4. Step-by-Step DOV Application Process (for Bangladesh):**
1. **Collect Originals:** SSC & HSC certificates/mark sheets (for Bachelor's) or Bachelor's degree & transcripts (for Master's).
2. **Education Board & Ministry of Education Attestation:** Get school/board endorsement and Ministry of Education attestation.
3. **Ministry of Foreign Affairs (MOFA) Legalization:** Submit to MOFA Consular Section (Segunbagicha, Dhaka) for official stamps.
4. **Certified Italian Translation:** Translate attested documents into Italian by an Embassy-recognized certified translator.
5. **Book VFS Global Legalization Slot:** Schedule an appointment under 'Legalization / Declaration of Value' on VFS Global Italy Dhaka.
6. **Submit at VFS Center:** Submit original MOFA-attested certificates, Italian translations, valid passport (min. 6 months), university offer letter/Universitaly summary, and a matching set of A4 photocopies.
7. **Collect Legalized DOV:** Receive your sealed DOV from VFS for your university matriculation and visa file.

⚠️ **Critical Reminder:** Holding a DOV does NOT exempt you from the Embassy of Italy in Dhaka's mandatory **IELTS 6.0 requirement** for the study visa!
Explore our detailed [DOV vs CIMEA Guide](/guides/declaration-of-value-dov) or message WhatsApp (+880 1410-005623) for counseling!`;
  }

  // 8. Universitaly Portal & Pre-enrolment
  if (
    q.includes("universitaly") ||
    q.includes("pre-enrolment") ||
    q.includes("pre enrollment") ||
    q.includes("riepilogo") ||
    q.includes("summary") ||
    q.includes("ইউনিভার্সিটালে") ||
    q.includes("প্রি-এনরোলমেন্ট") ||
    q.includes("প্রি এনরোলমেন্ট")
  ) {
    if (isBengali) {
      return `**Universitaly প্রি-এনরোলমেন্ট নির্দেশিকা (Universitaly.it):**

🌐 **Universitaly কী?**
ইতালিতে পড়তে যাওয়া প্রতিটি নন-ইইউ (Non-EU) আন্তর্জাতিক শিক্ষার্থীর জন্য ইতালির সরকারি **Universitaly পোর্টালে প্রি-এনরোলমেন্ট আবেদন** করা আইনত বাধ্যতামূলক।

📋 **ধাপে ধাপে আবেদন পদ্ধতি:**
1. **বিশ্ববিদ্যালয়ের অফার লেটার পাওয়া:** প্রথমে আপনার পছন্দের বিশ্ববিদ্যালয়ে আবেদন করে অফার/এডমিশন নিশ্চিত করুন।
2. **Universitaly অ্যাকাউন্ট তৈরি:** universitaly.it-এ গিয়ে Student Registration সম্পন্ন করুন।
3. **Step A, B, C পূরণ:** আপনার টার্গেট বিশ্ববিদ্যালয়, কোর্স, এবং বাংলাদেশে আপনার নির্ধারিত ইতালিয়ান এম্বাসি/কনস্যুলেট সিলেক্ট করুন।
4. **ডকুমেন্ট আপলোড:** এডমিশন লেটার, পাসপোর্ট, একাডেমিক ট্রান্সক্রিপ্ট, ইংরেজি সার্টিফিকেট এবং CIMEA/DoV আপলোড করুন।
5. **বিশ্ববিদ্যালয় অ্যাপ্রুভাল ও Riepilogo:** বিশ্ববিদ্যালয় ডাটা চেক করে এম্বাসিতে ফরোয়ার্ড করবে এবং আপনাকে **"Summary / Riepilogo"** দেবে, যা ভিসা ফাইল জমার প্রধান ডকুমেন্ট।

প্রি-এনরোলমেন্ট সাধারণত প্রতি বছর এপ্রিল/মে থেকে শুরু হয়ে জুলাই/আগস্ট পর্যন্ত চলে।`;
    }

    return `**Universitaly Portal & Pre-Enrolment Guide (universitaly.it):**

🌐 **What is Universitaly?**
Universitaly is the mandatory Italian Ministry of University and Research (MUR) portal where every non-EU international student MUST register their pre-enrolment application before applying for a student visa.

📋 **Step-by-Step Procedure:**
1. **Secure University Admission:** First obtain your official admission offer from an Italian public university.
2. **Create Account:** Register as an international student on universitaly.it.
3. **Select Institution & Embassy:** Choose Academic Year 2026/2027, select your university, degree programme, and designated Italian embassy/consulate.
4. **Upload Files:** Attach passport copy, admission letter, academic transcripts, language certificate, and CIMEA/DoV credentials.
5. **Receive "Riepilogo" (Summary):** Once the university approves your submission, download the stamped Pre-Enrolment Summary required for your VFS visa appointment.`;
  }

  // 9. Permesso di Soggiorno, Codice Fiscale, and Health Insurance (SSN)
  if (
    q.includes("permesso") ||
    q.includes("permesso di soggiorno") ||
    q.includes("codice fiscale") ||
    q.includes("residence permit") ||
    q.includes("tax code") ||
    q.includes("ssn") ||
    q.includes("questura") ||
    q.includes("পারমিট অব স্টে") ||
    q.includes("কোডিচে ফিস্কালে") ||
    q.includes("রেসিডেন্স পারমিট")
  ) {
    if (isBengali) {
      return `**ইতালিতে পৌঁছানোর পর প্রয়োজনীয় অফিসিয়াল ডকুমেন্টস:**

1. **Permesso di Soggiorno (রেসিডেন্স পারমিট):**
   • ইতালিতে নামার **৮ কার্যদিবসের (8 working days)** মধ্যে স্থানীয় পোস্ট অফিস (Poste Italiane - Sportello Amico) থেকে হলুদ কিট সংগ্রহ করে আবেদন জমা দিতে হবে।
   • আবেদন জমার পর আপনাকে পুলিশ স্টেশন (Questura)-এর ফিঙ্গারপ্রিন্ট অ্যাপয়েন্টমেন্ট তারিখ ও স্লিপ দেওয়া হবে।

2. **Codice Fiscale (ইতালিয়ান ট্যাক্স কোড):**
   • এটি ইতালিতে সম্পূর্ণ **ফ্রি** তৈরি করা যায় (স্থানীয় Agenzia delle Entrate অফিসে গিয়ে অথবা ইতালিয়ান এম্বাসি থেকে)।
   • ব্যাংক অ্যাকাউন্ট খোলা, বাড়ি ভাড়া চুক্তি ও বিশ্ববিদ্যালয়ে চূড়ান্ত ভর্তির জন্য এটি বাধ্যতামূলক।

3. **SSN (ইতালিয়ান ন্যাশনাল হেলথ সার্ভিস):**
   • নামমাত্র স্টুডেন্ট ফিতে সার্বিক সরকারি স্বাস্থ্যসেবা, ফ্রি প্রেসক্রিপশন ও পারিবারিক ডাক্তার সুবিধা পাওয়া যায়।`;
    }

    return `**Essential Post-Arrival Bureaucracy in Italy:**

1. **Permesso di Soggiorno (Permit of Stay / Residence Permit):**
   • You must submit the application kit at a local Post Office (Poste Italiane - Sportello Amico) within **8 working days** of arrival in Italy.
   • The post office receipt (ricevuta) legally protects your stay until your biometric fingerprint appointment at Questura (police headquarters).

2. **Codice Fiscale (Italian Tax Code):**
   • A unique, lifelong fiscal code issued **free of charge** by the Agenzia delle Entrate (or Italian consulate abroad).
   • Required to sign housing contracts, open an Italian bank account, and finalize university enrollment.

3. **National Health Service (SSN):**
   • Italy provides subsidized student public health insurance, entitling you to a general practitioner (medico di base) and complete emergency care.`;
  }

  // 10. Part-time Work, Student Jobs & Post-Study Work Visa (Stay Back)
  if (
    q.includes("job") ||
    q.includes("jobs") ||
    q.includes("part time") ||
    q.includes("part-time") ||
    q.includes("work") ||
    q.includes("work permit") ||
    q.includes("salary") ||
    q.includes("wage") ||
    q.includes("stay back") ||
    q.includes("earn") ||
    q.includes("কাজ") ||
    q.includes("চাকরি") ||
    q.includes("পার্ট টাইম") ||
    q.includes("ইনকাম") ||
    q.includes("পারমিট") ||
    q.includes("কাজের সুযোগ")
  ) {
    if (isBengali) {
      return `**ইতালিতে পড়াশোনার পাশাপাশি কাজের সুযোগ ও জব পারমিট:**

💼 **লিগ্যাল কাজের নিয়ম:**
• **সাপ্তাহিক ২০ ঘণ্টা:** স্টুডেন্ট ভিসায় আন্তর্জাতিক শিক্ষার্থীরা প্রতি সপ্তাহে সর্বোচ্চ **২০ ঘণ্টা** (বছরে সর্বোচ্চ ১,০৪০ ঘণ্টা) আইনিভাবে পার্ট-টাইম কাজ করতে পারেন।
• **গড় বেতন/মজুরি:** সাধারণ পার্ট-টাইম কাজে ঘণ্টায় **€৮ থেকে €১২ ইউরো** আয় করা সম্ভব।
• **কাজের ধরন:** ফুড ডেলিভারি, রেস্তোরাঁ ও ক্যাফে, রিটেইল শপ, ফ্রিল্যান্সিং, এবং বিশ্ববিদ্যালয়ের অন-ক্যাম্পাস ১৫০ ঘণ্টার স্টুডেন্ট জবস (150 ore)।

🎓 **পড়াশোনা শেষের পর Stay-Back / জব সিকার ভিসা:**
• ইতালিতে ব্যাচেলর বা ২ বছরের মাস্টার্স সফলভাবে সম্পন্ন করার পর শিক্ষার্থীরা **১ বছরের Job Search Visa (Permesso di Soggiorno per Ricerca Lavoro)** পান, যা পরবর্তীতে ফুল-টাইম ওয়ার্ক পারমিটে রূপান্তর করা যায়।`;
    }

    return `**Student Part-Time Work Rights & Post-Study Work Visa in Italy:**

💼 **Legal Work Entitlement:**
• **20 Hours per Week:** Non-EU students with a valid Italian study permit are legally entitled to work up to **20 hours/week** (annual cap of 1,040 hours).
• **Typical Earnings:** Average part-time wages range between **€8 to €12/hour** (food delivery, hospitality, on-campus 150-hour student collaborations, English tutoring, and tech internships).

🎓 **Post-Study Stay-Back Visa (1 Year):**
• Upon graduating with an accredited Italian Bachelor's or 2-year Master's (Laurea Magistrale), you are eligible for a **1-year Post-Study Job Search Permit (Permesso per Ricerca Lavoro)** to seek full-time employment and transition directly into a standard EU work permit.`;
  }

  // 11. Study Gap, Low CGPA, Age Limit & Eligibility
  if (
    q.includes("study gap") ||
    q.includes("gap") ||
    q.includes("low cgpa") ||
    q.includes("low gpa") ||
    q.includes("cgpa 2.") ||
    q.includes("cgpa 3.") ||
    q.includes("age limit") ||
    q.includes("low score") ||
    q.includes("গ্যাপ") ||
    q.includes("কম সিজিপিএ") ||
    q.includes("বয়স সীমা") ||
    q.includes("স্টাডি গ্যাপ")
  ) {
    if (isBengali) {
      return `**ইতালিতে স্টাডি গ্যাপ ও কম CGPA নিয়ে ভর্তির সুযোগ:**

🎓 **স্টাডি গ্যাপ (Study Gap):**
• ইতালীয় পাবলিক বিশ্ববিদ্যালয়গুলোতে কোনো **বয়স সীমা (No age limit)** নেই।
• **৫ বছর, ৮ বছর এমনকি ১০+ বছরের গ্যাপও গ্রহণযোগ্য**, যদি আপনি একটি ভালো Motivation Letter/SOP এবং প্রাসঙ্গিক কাজের অভিজ্ঞতা (Job Experience) দেখাতে পারেন।

📊 **কম CGPA নিয়ে ভর্তি:**
• ইতালির অধিকাংশ পাবলিক বিশ্ববিদ্যালয়ে কোনো কঠোর মিনিমাম CGPA কাটঅফ নেই।
• **লো CGPA ফ্রেন্ডলি বিশ্ববিদ্যালয়সমূহ:** University of Macerata, University of Messina, University of Camerino, University of Cassino, University of Genoa এবং University of Calabria।
• এগুলোতে আবেদন ফি ফ্রি (€0) অথবা নামমাত্র এবং প্রোফাইল সামগ্রিকভাবে (Holistic Assessment) বিবেচনা করা হয়।

আপনার প্রোফাইলের সঠিক মূল্যায়ন করতে চাইলে WhatsApp: +880 1410-005623 এ সিভি পাঠাতে পারেন!`;
    }

    return `**Study Gap & Low CGPA Eligibility in Italy:**

🎓 **Study Gap & Age Limits:**
• Italian public universities have **no upper age limit** for international students.
• Study gaps of **5, 8, or even 10+ years are widely accepted**, provided you substantiate them with a strong Statement of Purpose (SOP) or relevant work experience certificates.

📊 **Low CGPA Admissions:**
• Many Italian universities evaluate applications holistically without rigid minimum GPA thresholds.
• **High Acceptance / Low CGPA Friendly Options:** University of Macerata, University of Messina, University of Camerino, University of Cassino, University of Genoa, and University of Calabria.

Explore institution requirements on our [Eligibility Checker](/eligibility) or ask a counsellor on WhatsApp (+880 1410-005623)!`;
  }

  // 12. Entrance Exams: TOLC, CEnT-S, IMAT
  if (
    q.includes("tolc") ||
    q.includes("tolc-e") ||
    q.includes("tolc-i") ||
    q.includes("tolc-f") ||
    q.includes("cent-s") ||
    q.includes("imat") ||
    q.includes("entrance exam") ||
    q.includes("admission test") ||
    q.includes("admission exam") ||
    q.includes("পরীক্ষা") ||
    q.includes("টোলক") ||
    q.includes("আইম্যাট")
  ) {
    if (isBengali) {
      return `**ইতালির প্রবেশিকা পরীক্ষা (Entrance Exams) গাইড:**

📝 **১. TOLC এক্সাম (CISIA):**
• প্রধানত **ব্যাচেলর (Undergraduate)** কোর্সের জন্য প্রযোজ্য (TOLC-E ফর বিজনেস/ইকোনমিক্স, TOLC-I ফর ইঞ্জিনিয়ারিং, TOLC-F ফর ফার্মেসি)।
• আন্তর্জাতিক শিক্ষার্থীরা ঘরে বসেই অনলাইন মাধ্যমে **TOLC@CASA** পরীক্ষা দিতে পারেন (রেজিস্ট্রেশন ফি মাত্র €৩০)।

🩺 **২. IMAT (International Medical Admissions Test):**
• ইতালির পাবলিক বিশ্ববিদ্যালয়ে ৬ বছরের ইংরেজি-মাধ্যমে **Medicine & Surgery (MD)** পড়ার জন্য IMAT পরীক্ষা বাধ্যতামূলক। প্রতি বছর সেপ্টেম্বর মাসে অনুষ্ঠিত হয়।

🏛️ **৩. CEnT-S:**
• সাপিয়েনজা (Sapienza University of Rome)-সহ নির্বাচিত কিছু বিশ্ববিদ্যালয়ের নন-ইইউ শিক্ষার্থীদের জন্য অনলাইন ভর্তি পরীক্ষা।

💡 **মাস্টার্স প্রোগ্রামে পরীক্ষা:** ইতালির ৯৫% ইংরেজি-মাধ্যমের মাস্টার্স প্রোগ্রামে **কোনো প্রবেশিকা পরীক্ষা দিতে হয় না**; সরাসরি ব্যাচেলর রেজাল্ট ও ট্রান্সক্রিপ্ট মূল্যায়নের মাধ্যমে অফার দেওয়া হয়!`;
    }

    return `**Overview of Italian University Entrance Exams:**

📝 **1. CISIA TOLC (TOLC-E, TOLC-I, TOLC-F):**
• Primarily required for English-taught **Bachelor's** programmes (TOLC-E for Economics/Business, TOLC-I for Engineering, TOLC-F for Pharmacy). Non-EU students can take the exam remotely from home via **TOLC@CASA** (€30 registration fee).

🩺 **2. IMAT (International Medical Admissions Test):**
• Mandatory entrance exam for 6-year English-taught **Medicine & Surgery (MD)** degrees across Italian public medical faculties. Held annually in September.

🏛️ **3. CEnT-S:**
• Standardized remote test utilized by Sapienza University of Rome and partner institutions for selective non-EU admission quotas.

💡 **Master's Degrees:** Over 95% of English-taught Master's (Laurea Magistrale) programmes in Italy require **NO entrance examination**, evaluating applicants based on academic transcripts and curriculum fit!`;
  }

  // 13. Student Accommodation & Housing
  if (
    q.includes("accommodation") ||
    q.includes("housing") ||
    q.includes("dorm") ||
    q.includes("dorms") ||
    q.includes("hostel") ||
    q.includes("room") ||
    q.includes("house rent") ||
    q.includes("বাসা") ||
    q.includes("থাকার জায়গা") ||
    q.includes("হোস্টেল") ||
    q.includes("রুম")
  ) {
    if (isBengali) {
      return `**ইতালিতে স্টুডেন্টদের থাকা ও বাসা ভাড়ার তথ্য:**

🏠 **থাকার বিকল্পসমূহ:**
1. **বিশ্ববিদ্যালয়ের সরকারি ডর্ম (DSU Dorms):** রিজিওনাল DSU স্কলারশিপপ্রাপ্ত শিক্ষার্থীদের জন্য হোস্টেল সিট সম্পূর্ণ **ফ্রি** অথবা নামমাত্র মূল্যে (€১০০–€১৫০/মাস) প্রদান করা হয়।
2. **প্রাইভেট শেয়ার্ড রুম (Shared Flat):**
   • ছোট ও মাঝারি শহর (মাচেরাটা, মেসিনা, সিয়েনা, ক্যাসিনো): **€১৫০ – €৩০০/মাস**।
   • বড় শহর (মিলান, রোম, বলোনিয়া): **€৩৫০ – €৬০০/মাস**।

📄 **ভিসার জন্য হাউজিং সার্টিফিকেট:**
ভিসা আবেদনের সময় অস্থায়ী ১৫-৩০ দিনের বুকিং অথবা বিশ্ববিদ্যালয়ের হাউজিং কনফার্মেশন লেটার দেখানো যায়।

শহরভেদে সঠিক বাজেট জানতে আমাদের [Cost Calculator](/cost-calculator) পেজ দেখুন!`;
    }

    return `**Student Accommodation & Housing Guide for Italy:**

🏠 **Housing Options & Cost Breakdown:**
1. **University DSU Dormitories:** Regional scholarship winners receive subsidized or completely **free student residence accommodation**.
2. **Private Shared Apartments (Stanza Singola / Doppia):**
   • Affordable/Southern Cities (Macerata, Messina, Cassino, Camerino, Calabria): **€150 – €300/month**.
   • Mid-Tier Cities (Padua, Turin, Siena, Pisa): **€250 – €450/month**.
   • Tier 1 Hubs (Milan, Rome, Bologna): **€400 – €650/month**.

📄 **Proof of Accommodation for Visa:**
Consulates typically accept an initial 15–30 day reservation, university dormitory assignment, or an official Declaration of Hospitality from a host in Italy.

Calculate expenses by city on our [Cost Calculator](/cost-calculator)!`;
  }

  // 14. Scholarships & DSU inquiry
  if (
    q.includes("scholarship") ||
    q.includes("dsu") ||
    q.includes("er.go") ||
    q.includes("edisu") ||
    q.includes("funding") ||
    q.includes("fee waiver") ||
    q.includes("stipend") ||
    q.includes("স্কলারশিপ") ||
    q.includes("বৃত্তি")
  ) {
    if (isBengali) {
      return `ইতালির পাবলিক বিশ্ববিদ্যালয়ে আন্তর্জাতিক শিক্ষার্থীদের জন্য **100% সরকারি রিজিওনাল DSU স্কলারশিপ** প্রদান করা হয়, যার মাধ্যমে ইতালিতে পড়াশোনা প্রায় সম্পূর্ণ ফ্রি:

• **১০০% টিউশন ফি মওকুফ:** বার্ষিক সমস্ত টিউশন ফি সম্পূর্ণ ফ্রি।
• **বার্ষিক নগদ অনুদান:** প্রতি বছর সরাসরি আপনার ইতালীয় ব্যাংক অ্যাকাউন্টে **আঞ্চলিক কল ও ISEE অনুযায়ী বার্ষিক বৃত্তি (MUR AY 2026/27 ন্যূনতম €7,171.11)** জমা হয়।
• **ফ্রি হোস্টেল ও খাবার:** বিশ্ববিদ্যালয়ের ফ্রি ডর্ম রুম অথবা হাউজিং স্টাইপেন্ড এবং ক্যাফেটেরিয়াতে (Mensa) ফ্রি খাবারের কার্ড।
• **যোগ্যতার মাপকাঠি:** এটি কোনো কঠিন রেজাল্টের ওপর নির্ভর করে না; মূলত পারিবারিক বাৎসরিক আয়ের ওপর ভিত্তি করে দেওয়া হয় (**ISEE Parificato** সীমা সাধারণত বছরে €২৫,০০০–€২৭,০০০ এর নিচে হতে হয়)।

আঞ্চলিক এজেন্সি ও আবেদনের শেষ তারিখ দেখতে আমাদের [Scholarships Directory](/scholarships) ভিজিট করুন। ডকুমেন্টস প্রস্তুত ও অনুবাদ সহায়তার জন্য হোয়াটসঅ্যাপে (+880 1410-005623) যোগাযোগ করতে পারেন।`;
    }

    return `Italian public universities offer **100% government-funded regional scholarships (DSU)** that make studying in Italy virtually free for international students:

• **100% Tuition Fee Exemption:** Complete waiver of annual university fees.
• **Annual Cash Grant:** Regional DSU living support (MUR AY 2026/27 DD n. 175 national minimum **€7,171.11/year** for *fuori sede* students; exact regional amounts depend on the active call and ISEE/dorm deductions).
• **Free Student Housing & Meals:** Subsidized or completely free university dorm rooms and daily canteen (mensa) cards.
• **Eligibility Criteria:** Based primarily on family income (**ISEE Parificato** threshold under €25,000–€27,000/year) rather than high test scores.

Check regional agencies and closing dates on our [Scholarships Directory](/scholarships). For document translation and legalization guidance, message our helpline on WhatsApp (+880 1410-005623).`;
  }

  // 15. IELTS / English Language / MOI inquiry
  if (
    q.includes("ielts") ||
    q.includes("moi") ||
    q.includes("english") ||
    q.includes("toefl") ||
    q.includes("language") ||
    q.includes("without ielts") ||
    q.includes("আইইএলটিএস") ||
    q.includes("ইংরেজি") ||
    q.includes("এমওআই")
  ) {
    if (isBengali) {
      return `ইতালিতে অনেক পাবলিক বিশ্ববিদ্যালয়ে **IELTS ছাড়াই Medium of Instruction (MOI)** সার্টিফিকেট দিয়ে ইংরেজি-মাধ্যমে পড়ার সুযোগ রয়েছে:

• **MOI গ্রহণকারী শীর্ষ বিশ্ববিদ্যালয়সমূহ (IELTS প্রয়োজন নেই):** University of Padua, Milano-Bicocca, Macerata, Messina, Camerino, Cassino, Genoa, Calabria, Parma ও Teramo।
• **IELTS বাধ্যতামূলক বিশ্ববিদ্যালয়সমূহ (ব্যান্ড ৬.০–৬.৫):** Politecnico di Milano, Politecnico di Torino এবং University of Bologna।
• **ব্যাচেলর ডিগ্রি:** ইংরেজি দক্ষতা অথবা TOLC-E / TOLC-I প্রবেশিকা পরীক্ষার মাধ্যমে সাধারণত ভর্তি হওয়া যায়।

আমাদের [Universities Directory](/universities) পেজে সার্টিফিকেট নিয়ম অনুযায়ী সবগুলো পাবলিক বিশ্ববিদ্যালয় ফিল্টার করুন। আপনার কাঙ্ক্ষিত সাবজেক্টের নাম বলুন, আমি সুনির্দিষ্ট তথ্য দিচ্ছি!`;
    }

    return `You can study in Italy in English **without IELTS** by using a **Medium of Instruction (MOI)** certificate from your previous institution:

• **Universities Accepting MOI (No IELTS):** University of Padua, Milano-Bicocca, Macerata, Messina, Camerino, Cassino, Genoa, Calabria, Parma, and Teramo.
• **Universities Requiring IELTS (B2 6.0–6.5):** Politecnico di Milano, Politecnico di Torino, and University of Bologna.
• **Bachelor's Degrees:** English proficiency or TOLC-E / TOLC-I entrance exam usually satisfies language criteria.

Compare all 47 universities by certificate rules on our [Universities Directory](/universities). Tell me your degree level and field of study to get exact options!`;
  }

  // 16. Living Costs & Budget
  if (
    q.includes("cost") ||
    q.includes("budget") ||
    q.includes("living") ||
    q.includes("rent") ||
    q.includes("expense") ||
    q.includes("money") ||
    q.includes("খরচ") ||
    q.includes("ভাড়া") ||
    q.includes("টাকা")
  ) {
    if (isBengali) {
      return `ইতালিতে শহরভেদে আন্তর্জাতিক শিক্ষার্থীদের মাসিক জীবনযাত্রার খরচ নিম্নরূপ:

• **টায়ার ১ শহর (মিলান, রোম):** €৭০০ – €৯০০/মাস (শেয়ার্ড রুমের ভাড়া: €৩৫০–€৫৫০)।
• **টায়ার ২ শহর (বলোনিয়া, পাদোভা, তুরিন, ফ্লোরেন্স):** €৫০০ – €৭০০/মাস (রুম ভাড়া: €২৫০–€৪০০)।
• **টায়ার ৩ শহর (মাচেরাটা, মেসিনা, ক্যামেরিনো, কালাব্রিয়া):** €৩৫০ – €৫০০/মাস (রুম ভাড়া: €১৫০–€২৫০)।
• **খাবার ও বাজার খরচ:** €১৫০ – €২০০/মাস।
• **স্টুডেন্ট বাস/মেট্রো পাস:** €২০ – €৩০/মাস।

রিজিওনাল DSU স্কলারশিপের স্টাইপেন্ড (আঞ্চলিক কল ও ISEE অনুযায়ী বার্ষিক বৃত্তি (MUR AY 2026/27 ন্যূনতম €7,171.11)) দিয়ে এই সমস্ত খরচ সহজেই নির্বাহ করা যায়! আপনার পছন্দের শহরের নিখুঁত বাজেট বের করতে আমাদের [Living Cost Calculator](/cost-calculator) ব্যবহার করুন।`;
    }

    return `Monthly student living costs in Italy depend on the city tier:

• **Tier 1 (Milan, Rome):** €700 – €900/month (Rent: €350–€550 for shared room).
• **Tier 2 (Bologna, Padua, Turin, Florence):** €500 – €700/month (Rent: €250–€400).
• **Tier 3 (Macerata, Messina, Camerino, Calabria):** €350 – €500/month (Rent: €150–€250).
• **Food & Groceries:** €150 – €200/month.
• **Student Public Transit:** €20 – €30/month.

The regional DSU scholarship stipend easily covers these expenses! Calculate your exact city budget using our [Living Cost Calculator](/cost-calculator).`;
  }

  // 17. Deadlines & Admission Rounds
  if (
    q.includes("deadline") ||
    q.includes("intake") ||
    q.includes("when to apply") ||
    q.includes("round") ||
    q.includes("call") ||
    q.includes("ডেডলাইন") ||
    q.includes("সময়") ||
    q.includes("আবেদন")
  ) {
    if (isBengali) {
      return `ইতালির পাবলিক বিশ্ববিদ্যালয়সমূহে সাধারণত কয়েকটি রাউন্ডে আবেদন গ্রহণ করা হয়:

• **রাউন্ড ১ (অক্টোবর – জানুয়ারি):** আর্লি কল, যেখানে ভিসা কোটা ও স্কলারশিপের সিট সবচেয়ে বেশি থাকে (পলিমি, পাদোভা, কা ফোস্কারি, পাভিয়া, সিয়েনা, জেনোয়া)।
• **রাউন্ড ২ (ফেব্রুয়ারি – এপ্রিল):** মূল এডমিশন রাউন্ড, বেশিরভাগ বিশ্ববিদ্যালয় এতে অংশ নেয়।
• **রাউন্ড ৩ (মে – জুন):** লেট এডমিশন কল।
• **Universitaly প্রি-এনরোলমেন্ট:** সাধারণত জুলাই/আগস্ট পর্যন্ত উন্মুক্ত থাকে।

লাইভ ডেডলাইন ও কাউন্টডাউন দেখতে আমাদের [Deadlines Tracker](/deadlines) পেজে নজর রাখুন!`;
    }

    return `Applications for **Academic Year 2026/2027** are currently running in multiple rounds:

• **Round 1 (October – January):** Early decisions with highest scholarship and visa quota availability (PoliMi, Padua, Ca' Foscari, Pavia, Siena, Genoa).
• **Round 2 (February – April):** Main intake across most comprehensive public universities.
• **Round 3 (May – June):** Late admission calls for selected programs.
• **Universitaly Pre-enrolment:** Typically open until July/August.

View live opening dates and closing countdowns on our [Deadlines Tracker](/deadlines). Which subject are you planning to apply for?`;
  }

  // 18. User asks "find university", "best university", or shares a profile
  if (
    q.includes("best university") ||
    q.includes("find") ||
    q.includes("recommend") ||
    q.includes("suggest") ||
    q.includes("shortlist") ||
    q.includes("bachelor") ||
    q.includes("master") ||
    q.includes("profile") ||
    q.includes("gpa") ||
    q.includes("give me university") ||
    q.includes("which university") ||
    q.includes("বিশ্ববিদ্যালয়") ||
    q.includes("ভার্সিটি") ||
    q.includes("ভর্তি")
  ) {
    if (isBengali) {
      return `ভর্তির সুযোগ এবং আঞ্চলিক ISEE যোগ্যতা সাপেক্ষে সর্বোচ্চ ১০০% DSU টিউশন মওকুফ ও বার্ষিক স্টাইপেন্ড সুবিধাসহ আপনার জন্য শীর্ষ ইতালীয় পাবলিক বিশ্ববিদ্যালয়সমূহ:

### 🌟 সেরা অপশন ও হাই এক্সেপ্টেন্স (MOI গ্রহণযোগ্য)
1. **University of Padua (পাদোভা):** বিশ্বর‍্যাংকিং টপ ১৫০ — ৬০+ ইংরেজি প্রোগ্রাম, MOI গ্রহণযোগ্য (€৩৫ ফি)।
2. **University of Milano-Bicocca:** মিলান সিটিতে আধুনিক ক্যাম্পাস, সহজ ভর্তি প্রক্রিয়া (€৩০ ফি)।
3. **University of Siena:** বিজনেস ও সায়েন্সের জন্য চমৎকার, কম খরচ, DSU Toscana স্কলারশিপ।
4. **University of Turin:** বৃহৎ ঐতিহ্যবাহী বিশ্ববিদ্যালয়, EDISU Piemonte ফান্ডিং।

### 💰 €0 ফ্রি অ্যাপ্লিকেশন বিশ্ববিদ্যালয়সমূহ (বাজেট ফ্রেন্ডলি)
5. **University of Macerata:** সম্পূর্ণ **ফ্রি (€০ ফি)** আবেদন, MOI সার্টিফিকেট গ্রহণযোগ্য, খুব কম থাকা-খাওয়ার খরচ।
6. **University of Genoa:** সম্পূর্ণ **ফ্রি (€০ ফি)** আবেদন, উচ্চ ভিসা অনুপাত।
7. **University of Camerino:** সম্পূর্ণ **ফ্রি (€০ ফি)** আবেদন, দক্ষিণ এশীয় শিক্ষার্থীদের জন্য দারুণ এক্সেপ্টেন্স রেট।
8. **University of Messina:** সম্পূর্ণ **ফ্রি (€০ ফি)**, মাসিক মাত্র €৩৫০ থাকা-খাওয়ার খরচ।

### 🏛️ শীর্ষ পলিটেকনিক (ইঞ্জিনিয়ারিং)
9. **Politecnico di Milano & Politecnico di Torino:** বিশ্বমানের ইঞ্জিনিয়ারিং ও আর্কিটেকচার (IELTS আবশ্যক)।

সবগুলো প্রতিষ্ঠানই **১০০% রিজিওনাল DSU স্কলারশিপের** আওতাভুক্ত (টিউশন ফি ফ্রি + বছরে আঞ্চলিক কল ও ISEE অনুযায়ী বার্ষিক বৃত্তি (MUR AY 2026/27 ন্যূনতম €7,171.11) নগদ অনুদান)। আমাদের [Universities Directory](/universities) পেজে সকল বিশ্ববিদ্যালয় ঘুরে দেখুন!`;
    }

    return `Based on international admission rates and 100% DSU scholarship availability, here is your immediate university shortlist:

### 🌟 Best-Fit & High Acceptance (MOI Accepted)
1. **University of Padua:** Top 150 globally — 60+ English programs, MOI accepted (€35 fee).
2. **University of Milano-Bicocca:** Dynamic campus in Milan, friendly admission criteria (€30 fee).
3. **University of Siena:** Excellent business & science, affordable city, DSU Toscana.
4. **University of Turin:** Comprehensive public university, EDISU Piemonte funding.

### 💰 €0 Free Application Universities (Budget-Friendly)
5. **University of Macerata:** **Free (€0)** application, MOI accepted, low living cost.
6. **University of Genoa:** **Free (€0)** application, high visa ratio, scenic coastal city.
7. **University of Camerino:** **Free (€0)**, high acceptance rate for South Asian students.
8. **University of Messina:** **Free (€0)**, very affordable southern living (€350/mo).

### 🏛️ Prestigious Tech Giants
9. **Politecnico di Milano & Politecnico di Torino:** World-class engineering & architecture (IELTS required).

All qualify for **up to 100% DSU tuition waiver & annual stipend (subject to regional ISEE eligibility)** (free tuition regional DSU living support (MUR AY 2026/27 national min. €7,171.11/yr fuori sede; varies by regional call & ISEE)). Explore all 47 institutions on our [Universities Directory](/universities)!`;
  }

  // 19. Default balanced educational guidance (Bilingual)
  if (isBengali) {
    return `স্বাগতম **Euro-Bangla Student Helpline**-এ! আমরা ইতালির ৪৭টি পাবলিক বিশ্ববিদ্যালয়ে ১০০% DSU স্কলারশিপসহ ভর্তির জন্য সরাসরি দিকনির্দেশনা প্রদান করি:

• **ফ্রি অ্যাপ্লিকেশন বিশ্ববিদ্যালয় (€০ আবেদন ফি):** University of Macerata, Camerino, Cassino, Messina, Calabria ও Teramo।
• **IELTS ছাড়া MOI গ্রহণযোগ্য:** অনেক শীর্ষ প্রতিষ্ঠানে ইংরেজি মাধ্যমের (MOI) সার্টিফিকেট দিয়ে সরাসরি আবেদন করা যায়।
• **১০০% স্কলারশিপ:** DSU রিজিওনাল স্কলারশিপে সম্পূর্ণ টিউশন ফি মওকুফ এবং বছরে সর্বোচ্চ আঞ্চলিক কল ও ISEE অনুযায়ী নির্ধারিত নগদ অনুদান পাওয়া যায়।

আমাদের [Universities Directory](/universities) পেজ ঘুরে দেখুন, [Live Deadlines Tracker](/deadlines) চেক করুন অথবা [Cost Calculator](/cost-calculator)-এ শহরের খরচ হিসাব করুন।

আপনি কোন সাবজেক্টে ও কোন ডিগ্রিতে (ব্যাচেলর বা মাস্টার্স) আবেদন করতে চান? জানিয়ে দিন, আমি তাৎক্ষণিক শর্টলিস্ট দেব!`;
  }

  return `Welcome to **Euro-Bangla Student Helpline**! We assist students in securing admissions at 47 Italian public universities with up to 100% DSU tuition waiver & annual stipend (subject to regional ISEE eligibility):

• **Free Application Universities (€0 fee):** University of Macerata, Camerino, Cassino, Messina, Calabria, and Teramo.
• **No IELTS Required:** Many institutions accept English Medium of Instruction (MOI) certificates.
• **100% Scholarship:** DSU regional scholarships provide full tuition exemption plus regional DSU living support (MUR AY 2026/27 national min. €7,171.11/yr fuori sede; varies by regional call & ISEE).

Explore our [47 Public Universities Directory](/universities), check [Live Application Deadlines](/deadlines), or calculate city expenses with our [Cost Calculator](/cost-calculator).

What subject and degree level are you targeting? I'll gladly provide an immediate shortlist!`;
}
