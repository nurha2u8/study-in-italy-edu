export interface GuideSection {
  h: string;
  p?: string[];
  steps?: string[];
  list?: string[];
  template?: string;
  table?: { headers: string[]; rows: string[][] };
  warning?: string;
}
export interface Guide {
  slug: string; title: string; category: "Before you apply" | "Applying" | "Visa & documents" | "Arriving" | "Living in Italy";
  summary: string; sections: GuideSection[]; links: { label: string; url: string }[];
}

export const guides: Guide[] = [
  {
    slug: "how-to-contact-universities", title: "How to contact Italian universities", category: "Before you apply",
    summary: "Who to email, what to write and how to get a quick reply from admissions offices.",
    sections: [
      { h: "Who to contact", list: ["International admissions / International Office – for application, documents and offer letter questions.", "Programme coordinator (Course Secretary) – for subject-specific requirements.", "Welcome Office / Student Services – for housing, codice fiscale and permit of stay help.", "DSU / Regional scholarship office – for scholarship and accommodation questions."] },
      { h: "Tips", list: ["Find addresses on the 'International students' or 'Admissions' page of the university website.", "Use one clear subject line: 'Admission enquiry – MSc Data Science – Applicant from Bangladesh'.", "Write in English, short paragraphs, attach your CV only if asked.", "Wait 5–7 working days before a polite follow-up. Many offices also offer online helpdesk tickets or Zoom office hours – these are usually faster than email."] },
      { h: "Email template", template: "Subject: Admission enquiry – [Programme name] – A.Y. 2027/28\n\nDear Admissions Office,\n\nMy name is [Full name], a [degree] graduate from [University, Country] with a CGPA of [x.xx/4.00]. I am interested in applying to the [Programme] for the academic year 2027/28.\n\nCould you please confirm:\n1. The application window and deadline for non-EU students living abroad;\n2. Whether my [degree] meets the curricular requirements;\n3. Whether a CIMEA Statement of Comparability is accepted instead of a Declaration of Value.\n\nThank you for your time.\n\nKind regards,\n[Full name]\n[Passport no.] | [Phone / WhatsApp] | [Email]" },
    ],
    links: [{ label: "Universitaly – official portal", url: "https://www.universitaly.it/" }, { label: "Study in Italy (Ministry)", url: "https://studyinitaly.esteri.it/" }],
  },
  {
    slug: "europass-cv", title: "How to build a Europass CV", category: "Before you apply",
    summary: "Create the EU standard CV for free and export it as PDF for university applications.",
    sections: [
      { h: "Step by step", steps: ["Go to europa.eu/europass and create a free Europass account.", "Open 'My Library' → 'Create CV' and choose a template (the classic one is best for admissions).", "Fill in Personal information: full name as in passport, email, phone, nationality. A photo is optional.", "Add Education first (newest at top): degree, university, dates, CGPA, final thesis title.", "Add Work experience, internships and volunteering with 2–3 bullet points each.", "Language skills: use the CEFR self-assessment grid (A1–C2) and mention IELTS / MOI.", "Add digital skills, projects, publications and certificates.", "Download as PDF. Name it 'Surname_Name_CV.pdf'."] },
      { h: "Common mistakes", list: ["More than 2 pages – keep it focused.", "Unprofessional email addresses.", "Grades not matching your transcript.", "Missing dates (month/year) in education and work."] },
    ],
    links: [{ label: "Europass CV builder", url: "https://europass.europa.eu/en/create-europass-cv" }],
  },
  {
    slug: "cover-letter-offer-letter", title: "Standard cover letter / motivation letter for an offer letter", category: "Before you apply",
    summary: "A proven structure for the motivation letter universities ask for in pre-evaluation.",
    sections: [
      { h: "Structure (1 page, 400–600 words)", steps: ["Opening: programme name, academic year, why you are writing.", "Academic background: degree, key courses, CGPA, thesis or projects linked to the programme.", "Why this programme & university: mention 2–3 specific courses, labs or professors.", "Why Italy: quality of education, research, culture, career goals in Europe.", "Career goals: short-term and long-term.", "Closing: thank them and state your availability for an interview."] },
      { h: "Template", template: "Dear Members of the Admission Committee,\n\nI am writing to express my strong interest in the [Programme] at the [University] for the academic year 2027/28. I recently completed my [Degree] at [University] with a CGPA of [x.xx], where I developed a solid foundation in [subjects].\n\nDuring my studies, I [project / thesis / internship] which taught me [skill]. This experience motivated me to deepen my knowledge in [field].\n\nYour programme particularly attracts me because of [course 1], [course 2] and the opportunity to [lab / internship / exchange]. Studying in Italy will also allow me to experience a rich academic tradition and an international environment.\n\nAfter graduation, I aim to [career goal]. I am confident that the [Programme] will give me the knowledge and network to reach this goal.\n\nThank you for considering my application. I would be glad to attend an interview at your convenience.\n\nSincerely,\n[Full name]" },
    ],
    links: [{ label: "Universitaly", url: "https://www.universitaly.it/" }],
  },
  {
    slug: "offer-letter", title: "How to get a university offer (admission) letter", category: "Applying",
    summary: "From pre-evaluation to acceptance letter: the full process used by most Italian public universities.",
    sections: [
      { h: "Steps", steps: [
        "Shortlist programmes taught in English (see our Universities and Subjects pages).",
        "Check the call (bando) on the university portal: intake windows, application fee, academic cutoff (High School GPA for Bachelor's, University CGPA for Master's), and language rules.",
        "Prepare documents: valid passport, academic transcripts, degree certificate (or provisional/expected graduation letter), Europass CV, motivation letter, and English certificate (IELTS Academic mandatory for Bachelor's; MOI accepted by universities for Master's pre-evaluation).",
        "Create an account on the university application portal (DreamApply, Esse3, or custom portal) and submit the pre-evaluation before the call deadline.",
        "Attend an academic interview if invited (conducted online via MS Teams / Zoom).",
        "Receive the official admission / conditional offer letter by email or portal dashboard.",
        "Pre-enrol on Universitaly selecting the admitted programme – the university validates your file directly to the Embassy of Italy.",
        "Use the validated Universitaly summary (Riepilogo) + offer letter + mandatory IELTS 6.0 for your visa file."
      ] },
      { h: "Multiple calls & deadlines", p: [
        "Most Italian public universities run 2 to 4 intake calls per academic year. Non-EU quotas fill rapidly, so applying in the 1st or 2nd Call maximizes your chances of securing an admission slot, university housing, and a timely visa appointment."
      ] },
    ],
    links: [{ label: "Universitaly pre-enrolment", url: "https://www.universitaly.it/" }],
  },
  {
    slug: "apply-through-portal", title: "How to apply for a Bachelor's or Master's through the university portal", category: "Applying",
    summary: "Account, form, uploads, fee and submission – how online application portals (DreamApply, Esse3, Apply@Unipd, Unito, etc.) work.",
    sections: [
      { h: "Before you start", list: [
        "Pick 3–6 programmes and open each one's call (bando) – it states the windows (1st/2nd/3rd call), fee, documents and minimum requirements.",
        "Check your status: select 'Non-EU citizen living abroad (requiring study visa)' in every portal.",
        "Scan every document as a clear colour PDF, one file per document, named like 'Surname_Transcript.pdf'.",
        "Use a personal email you check daily – all results, interview invites, and portal messages arrive there."
      ] },
      { h: "Step by step", steps: [
        "Open the university's international application portal (direct links verified on each university page) and register with your full name exactly as shown in your passport.",
        "Verify your email and log in to the application portal dashboard.",
        "Choose the degree level and intake: Bachelor's (Laurea Triennale) or Master's (Laurea Magistrale) for A.Y. 2027/28.",
        "Fill in personal data, permanent contact address, and passport number (passport must have at least 6 months validity).",
        "Enter your education history: For Bachelor's, enter High School GPA (12-Year SSC + HSC / A-Levels) — do not enter CGPA. For Master's, enter your university Bachelor's degree CGPA (out of 4.00) and curricular ECTS credits.",
        "Enter English proficiency: For Bachelor's, enter official IELTS Academic score (minimum 5.5–6.0). For Master's, enter IELTS or select 'English Medium of Instruction' if your university curriculum was taught in English.",
        "Upload required documents: passport bio page, certified transcripts, degree certificate, Europass CV, and motivation letter.",
        "Pay the application fee if required (€0 to €50 via international card or PagoPA) and save the transaction receipt.",
        "Review all uploaded fields and press Submit before the deadline (Italian CET/CEST). A draft application is NOT submitted.",
        "Watch your portal dashboard for evaluation updates, interview scheduling, or additional document requests.",
        "Once admitted: accept the offer in the portal, then pre-enrol on Universitaly for embassy verification."
      ] },
      { h: "Tips & precautions", list: [
        "Apply in the earliest possible call – non-EU visa quota seats are allocated on a first-come, first-evaluated basis.",
        "If you are in your final year of Bachelor's, apply with your 7th semester transcript and an official Expected Graduation Letter.",
        "Never use unverified third-party agents who claim 'guaranteed admission' — Italian public universities evaluate applications strictly on merit and committee review."
      ] },
    ],
    links: [{ label: "Universitaly", url: "https://www.universitaly.it/" }, { label: "Study in Italy (Ministry)", url: "https://studyinitaly.esteri.it/" }],
  },
  {
    slug: "application-requirements-documents", title: "Requirements & document checklist for Bachelor's and Master's", category: "Applying",
    summary: "Academic GPA/CGPA cutoffs, mandatory IELTS rules, MOI restrictions, and official document checklist for Italian universities.",
    sections: [
      {
        h: "Bachelor's (Undergraduate) – Crucial Admission Rules",
        warning: "MOI is strictly NOT accepted for Bachelor's degrees in Italy. You must provide an official IELTS Academic score (minimum 5.5–6.0 overall; Italian Embassy in Dhaka strictly enforces 6.0). Academic assessment is based on 12-Year High School GPA (SSC + HSC), NOT university CGPA.",
        list: [
          "12 Years of Formal Schooling: Mandatory minimum 12 years (SSC + HSC or A-Levels). If you have fewer years, you must complete 1–2 years of university credits or an accredited Foundation Year.",
          "Academic Metric: Evaluated on High School GPA (from SSC and HSC marks in Bangladesh or equivalent) — not CGPA.",
          "English Requirement: IELTS Academic is strictly MANDATORY (minimum 5.5–6.0 overall; Italian Embassy in Dhaka requires 6.0 minimum). English MOI from high school boards is never accepted.",
          "Entrance Tests: CISIA English TOLC (TOLC-E for Economics, TOLC-I for Engineering, TOLC-F for Sciences), SAT, or IMAT for Medicine."
        ]
      },
      {
        h: "Master's (Postgraduate) – Crucial Admission Rules",
        warning: "While Italian university admission committees accept English Medium of Instruction (MOI) for issuing your academic offer letter, the Embassy of Italy in Dhaka strictly requires an official IELTS Academic score (minimum 6.0) for your National Type D study visa. MOI alone will not secure your study visa.",
        list: [
          "Undergraduate Degree: A recognized 3 or 4-year Bachelor's degree (minimum 180–240 ECTS) in a related discipline.",
          "Academic Metric: Evaluated on University CGPA (typically minimum 2.80–3.20 out of 4.00) plus curricular prerequisite match (ECTS credits in foundational subjects).",
          "English for University Offer Letter: University admissions frequently accept an official English Medium of Instruction (MOI) certificate from your graduating university.",
          "English for Embassy Study Visa: IELTS Academic (minimum 6.0 overall) is STRICTLY MANDATORY for the Embassy of Italy in Dhaka.",
          "Curricular Syllabus: Some competitive engineering and economics faculties require course syllabus / module descriptions for credit mapping."
        ]
      },
      {
        h: "Master Document Checklist",
        list: [
          "☐ Valid passport (must have at least 6 months validity from appointment date)",
          "☐ SSC & HSC certificates and marksheets (showing High School GPA)",
          "☐ Bachelor's degree certificate & complete semester-wise transcripts (showing CGPA, for Master's applicants)",
          "☐ Provisional certificate or Expected Graduation Letter (if degree is pending completion)",
          "☐ Course descriptions / detailed syllabus (for Master's curricular evaluation)",
          "☐ Official IELTS Academic Test Report Form (mandatory for Bachelor's admission & mandatory 6.0 for Embassy visa)",
          "☐ English Medium of Instruction (MOI) certificate (accepted by university faculties for Master's admission only)",
          "☐ Europass formatted CV (PDF format)",
          "☐ Motivation letter / Statement of Purpose (SOP)",
          "☐ 1–2 Academic recommendation letters (on institutional letterhead with official stamps)",
          "☐ Entrance test report (CISIA English TOLC, SAT, GRE) where required by the Bando",
          "☐ Validated Universitaly pre-enrolment summary (Riepilogo)",
          "☐ Legalized academic qualification: Declaration of Value (DOV) from the Italian Embassy OR CIMEA Statement of Comparability + Verification (note: CIMEA DiploMe submission pause runs December 21, 2026 – January 17, 2027)",
          "☐ Financial solvency documents: under official MAECI guidance for AY 2026–2027 and 2027–2028 university-enrolment student visas, minimum financial resources are €10,179.85/year (demonstrated for the first year for multi-year courses). Complementarily, the VFS Bangladesh checklist requires applicant AND sponsor personal bank statements covering the previous 12 months, supporting proof of financial solvency, justifiable sources of funds, and repatriation funds (which may be shown via a return ticket). Disclose and document any scholarship, as scholarship assignment does NOT exempt you from proving financial means. Confirm sponsor eligibility directly with Embassy/VFS (the 10 June 2026 Embassy Dhaka notice lists parents, grandparents, siblings, uncles/aunts, and cousins, whereas the VFS checklist lists parents, qualifying Italian-resident sponsors, and qualifying institutions/authorities; the notice's 30 November 2026 submission date was a historical deadline for that cycle—check the latest Embassy announcements for subsequent cycles).",
          "☐ Valid Schengen travel health insurance (€30,000 emergency medical coverage)",
          "☐ Confirmed accommodation proof in Italy (residence contract, tenancy agreement, or host declaration)",
          "☐ Verifiable flight itinerary / dummy ticket with active PNR"
        ]
      },
      {
        h: "Attestations & Translations",
        p: [
          "All educational documents from Bangladesh must be attested by the Education Board / University Registrar, the Ministry of Education, and the Consular Section of the Ministry of Foreign Affairs (MOFA, Dhaka).",
          "For the Declaration of Value (DOV) and Embassy visa file, documents in Bengali must be accompanied by certified Italian translations produced by embassy-recognized translation agencies."
        ]
      },
    ],
    links: [
      { label: "Universitaly Official Portal", url: "https://www.universitaly.it/" },
      { label: "CIMEA Diplome Portal", url: "https://www.cimea-diplome.it/" },
      { label: "DOV vs CIMEA Legalisation Guide", url: "/guides/declaration-of-value-dov" },
      { label: "MAECI Official Study Visa Financial Guidance", url: "https://www.esteri.it/en/ministero/sportello_info/domandefrequenti/studiare-in-italia/" },
      { label: "VFS Bangladesh Pre-Enrolment Checklist (PDF)", url: "https://visa.vfsglobal.com/one-pager/italy/bangladesh/english/pdf/STUDY-VISA-University-pre-enrolment_updated.pdf" },
      { label: "Embassy of Italy in Dhaka — 10 June 2026 Notice", url: "https://ambdhaka.esteri.it/it/news/dall_ambasciata/2026/06/comunicato-avviso-per-i-richiedenti-visto-per-studio/" },
      { label: "VFS Global Bangladesh — Study Visa Info", url: "https://visa.vfsglobal.com/one-pager/italy/bangladesh/english/index.html" }
    ],
  },
  {
    slug: "what-is-cimea", title: "What is CIMEA and why you need it", category: "Applying",
    summary: "CIMEA is Italy's official centre for recognition of foreign qualifications.",
    sections: [
      { h: "About", p: ["CIMEA (Centro di Informazione sulla Mobilità e le Equivalenze Accademiche) is the Italian ENIC-NARIC centre. Many universities accept a CIMEA 'Statement of Comparability' and 'Statement of Verification' instead of the Declaration of Value (DOV) from the Italian embassy.", "It confirms that your foreign degree is comparable to an Italian degree and that the documents are authentic."] },
      { h: "Which statement?", list: ["Statement of Comparability – compares your degree to the Italian system (needed for enrolment).", "Statement of Verification – verifies authenticity of your degree.", "Many universities have an agreement and pay or simplify the process through the 'CIMEA Diplome' platform – check your university's instructions first."] },
    ],
    links: [{ label: "CIMEA official site", url: "https://www.cimea.it/EN/" }, { label: "Diplome platform", url: "https://www.cimea-diplome.it/" }],
  },
  {
    slug: "apply-cimea", title: "How to apply for CIMEA (step by step)", category: "Applying",
    summary: "Create a Diplome account, upload documents and order the comparability & verification statements.",
    sections: [
      { h: "Steps", steps: ["Register on cimea-diplome.it and verify your email.", "Fill in your personal data exactly as in your passport.", "Add your qualification: SSC/HSC for bachelor, Bachelor's degree for master.", "Upload clear colour scans: degree certificate, transcripts, passport. Add English translations if originals are not in English.", "If your university has a CIMEA agreement, select it and enter the code given by the university (often reduced or free).", "Choose services: Statement of Comparability + Statement of Verification.", "Pay online by card – see current pricing below.", "Track the request; the statements arrive in your Diplome wallet as PDFs with QR verification.", "Upload them to your university portal / Universitaly and bring them to the visa appointment."] },
      { h: "Current CIMEA DiploMe Pricing (verify latest fees on cimea-diplome.it)", list: [
        "Standard (60 working days): €300 VAT included for Statement of Comparability + Statement of Verification (required for non-Lisbon Convention countries like Bangladesh).",
        "Urgent Comparability (30 working days): +€100 surcharge for Comparability processing (check exact bundle total on cimea-diplome.it before paying).",
        "Comparability only (where accepted): €150 VAT included.",
        "University partner discount codes may reduce or waive fees – check with your university's international office before paying.",
        "Payment by international credit/debit card on the Diplome portal."
      ] },
      { h: "Timing", p: ["Standard processing can take several weeks. Apply as soon as you have your final documents – do not wait for the offer letter. Note: CIMEA DiploMe observes a scheduled submission pause from December 21, 2026 – January 17, 2027, so plan your submission before or after those dates."] },
    ],
    links: [{ label: "CIMEA Diplome", url: "https://www.cimea-diplome.it/" }, { label: "CIMEA services & fees", url: "https://www.cimea.it/EN/" }],
  },
  {
    slug: "cover-letter-visa", title: "Cover letter for the Italian study visa", category: "Visa & documents",
    summary: "A clear cover letter for your National (D) study visa application at the embassy / VFS.",
    sections: [
      { h: "What to include", list: ["Purpose: enrolment in [programme] at [university] for A.Y. 2027/28.", "Academic background and why the programme fits.", "Financial means: sponsor, bank statement amount (minimum set yearly by the Ministry), scholarship (DSU) if any.", "Accommodation in Italy (booking / university residence / declaration).", "Health insurance and return intention after studies.", "List of attached documents."] },
      { h: "Template", template: "To\nThe Visa Officer\nEmbassy of Italy, [City]\n\nSubject: Application for National (D) Study Visa – [Full name], Passport no. [xxxx]\n\nDear Sir/Madam,\n\nI respectfully submit my application for a long-stay study visa to enrol in the [Programme] at the [University], [City], for the academic year 2027/28, as confirmed by my admission letter and Universitaly pre-enrolment summary (attached).\n\nI completed my [Degree] at [University] with a CGPA of [x.xx]. The programme directly builds on my background in [field] and will help me pursue a career as [goal] in my home country.\n\nMy studies will be financed by [sponsor/relation], whose bank statement and sponsorship letter are attached, showing sufficient funds for tuition and living costs. I have arranged accommodation at [address/residence] and hold valid health insurance.\n\nAttached documents:\n1. Visa application form  2. Passport  3. Admission letter  4. Universitaly summary  5. CIMEA / DOV  6. Financial documents  7. Accommodation proof  8. Insurance  9. Flight reservation\n\nI kindly request you to consider my application favourably.\n\nYours faithfully,\n[Full name]\n[Date]" },
    ],
    links: [{ label: "Visa for Italy (Ministry of Foreign Affairs)", url: "https://vistoperitalia.esteri.it/" }, { label: "Study in Italy", url: "https://studyinitaly.esteri.it/" }],
  },
  {
    slug: "dummy-air-ticket", title: "How to get a flight reservation (dummy ticket) for the visa", category: "Visa & documents",
    summary: "A legitimate, verifiable flight reservation for your visa file — without buying the full ticket.",
    sections: [
      { h: "What it is", p: ["Embassies usually ask for a flight itinerary, not a paid ticket. A 'dummy ticket' is a real, temporary reservation (with a PNR / booking code) in the airline's system, which you can show at the visa appointment and buy properly after the visa is issued.", "Never use an edited or fake PDF. Embassies verify the PNR on the airline website — a fake ticket can lead to visa refusal and a ban."] },
      { h: "Legitimate ways to get one", list: [
        "Airline 'hold' / 'pay later' option: many airlines (e.g. Emirates, Qatar Airways, Turkish Airlines, Etihad) let you hold a fare for 24–72 hours or longer for a small fee.",
        "Your travel agency: ask for a 'visa itinerary / booking for visa purpose' with a valid PNR (common and cheap in Bangladesh, India, Pakistan, Nepal).",
        "Refundable / flexible ticket: buy a fully refundable fare and cancel if the visa is delayed (check the cancellation fee).",
        "Online reservation services that issue a real PNR for a fee — check reviews and confirm the booking on the airline's 'Manage booking' page before using it.",
      ] },
      { h: "Step by step", steps: [
        "Choose a date about 1–2 weeks before your course start date (after the expected visa decision).",
        "Book a one-way flight from your city to the Italian airport closest to your university (see the airport guide).",
        "Make sure the reservation shows your full name exactly as in the passport, flight numbers, dates and the PNR / booking reference.",
        "Check that the PNR opens on the airline website ('Manage booking').",
        "Print it and add it to your visa file together with the visa cover letter.",
        "Check how long the reservation stays valid — it should still be active on your appointment day.",
      ] },
    ],
    links: [{ label: "Visa for Italy – required documents", url: "https://vistoperitalia.esteri.it/" }],
  },
  {
    slug: "student-visa", title: "Italian student visa (Type D) checklist & Embassy requirements", category: "Visa & documents",
    summary: "Official Embassy & VFS Dhaka document checklist, mandatory IELTS 6.0 rule, Type D application forms, and submission guidelines.",
    sections: [
      {
        h: "Mandatory Embassy Requirement: IELTS 6.0 Minimum",
        warning: "IELTS 6.0 is Mandatory for the Embassy of Italy in Dhaka! Even if an Italian public university accepted an English Medium of Instruction (MOI) certificate or granted an interview waiver during academic pre-evaluation, the Embassy of Italy in Dhaka and VFS Global strictly enforce an official IELTS Academic score of at least 6.0 overall (or certified TOEFL iBT equivalent) for the National Type D Study Visa. Applying for a visa relying solely on an MOI without meeting this threshold is one of the leading causes of visa refusals or administrative holds in Bangladesh.",
        list: [
          "Mandatory IELTS 6.0: The Embassy of Italy in Dhaka and VFS Global strictly enforce an official IELTS Academic score of at least 6.0 overall (or certified TOEFL iBT equivalent).",
          "Visa refusal risk: Submitting an application relying solely on an MOI without meeting this threshold is one of the leading causes of visa refusals or administrative holds in Bangladesh.",
          "Validity: Ensure your IELTS test report form (TRF) is valid throughout your visa submission and processing window."
        ]
      },
      {
        h: "Essential Submission Rules (Embassy & VFS Center)",
        list: [
          "A4 Photocopy Set: Applicants must bring a complete matching set of photocopies of all documents on standard A4 size paper to reduce queue and submission time at the VFS center.",
          "Passport Validity: The applicant's passport must be valid for at least 6 months from the date of submission at the VFS center, with at least two blank pages.",
          "Application Form: Must be printed on A4 paper, filled out legibly in Latin block letters, and signed identically to the passport.",
          "Recent Photographs: Two identical passport-size colour photographs (35x40mm or 35x45mm) on a clean white background, taken within the last 6 months."
        ]
      },
      {
        h: "Official Embassy & VFS Checklist Downloads (PDF)",
        list: [
          "Checklist for Study (University Pre-Enrolment): Mandatory checklist for Bachelor's, Master's and single cycle degree applicants.",
          "Checklist for Study (Internship / Tirocinio): For vocational or curriculum clinical internships.",
          "Checklist for Study (Single Courses, Student Exchange & Post-Graduation): For exchange programs, Erasmus, and post-grad courses.",
          "Checklist for Study (Vocational Training): For accredited Italian technical and vocational institutions.",
          "Long Term (Type D, >90 Days) Visa Application Form: The official statutory visa application form to be printed on A4 paper."
        ]
      },
      { h: "Document Dossier for Type D Study Visa", list: [
        "1. Valid passport (valid for at least 6 months + A4 photocopies of bio pages and previous visas).",
        "2. Long Term (Type D, >90 Days) Visa Application Form (printed on A4 paper and signed).",
        "3. Validated Universitaly pre-enrolment summary (Riepilogo) validated for the Embassy of Italy in Dhaka.",
        "4. University admission / offer letter from an Italian public university.",
        "5. Mandatory English proficiency: Official IELTS TRF (minimum 6.0 overall) or TOEFL iBT.",
        "6. Legalized academic qualification: Declaration of Value (DOV) from the Italian Embassy OR CIMEA Statement of Comparability + Statement of Verification.",
        "7. Personal and sponsor financial solvency: official MAECI guidance for AY 2026–2027 and 2027–2028 university-enrolment student visas specifies minimum financial resources of €10,179.85 per year (demonstrated for the first year for multi-year courses; not a universal figure for every visa category or cycle). Complementarily, the VFS Bangladesh checklist requires applicant and sponsor personal bank statements covering the previous 12 months, supporting proof of financial solvency, justifiable sources of funds, and repatriation funds (which may be demonstrated through a return ticket). Disclose and document any scholarship—receiving or expecting a DSU award does NOT exempt you from proving financial means. Because the 10 June 2026 Embassy notice (parents, grandparents, siblings, uncles/aunts, cousins) and the VFS checklist (parents, qualifying Italian-resident sponsors, qualifying institutions/authorities) differ on sponsor categories, confirm acceptable sponsor documentation with the Embassy/VFS before applying. (Note: the 30 November 2026 deadline in the 10 June 2026 Embassy notice was a historical deadline for that cycle; check latest Embassy announcements for subsequent cycles.)",
        "8. Accommodation proof in Italy: Confirmed university residence contract, private tenancy agreement, or registered Host Declaration (Dichiarazione di Ospitalità).",
        "9. Valid travel health insurance: Minimum €30,000 Schengen medical coverage covering emergency hospitalization and repatriation for the initial stay.",
        "10. Flight itinerary / reservation: Verifiable booking with active PNR matching course start dates."
      ] },
      { h: "Process at VFS Global Dhaka", steps: [
        "Validate your pre-enrolment on the Universitaly portal and receive the embassy summary.",
        "Obtain your CIMEA comparability statements or Declaration of Value (DOV).",
        "Ensure your IELTS score meets the mandatory 6.0 threshold.",
        "Download and print the official Checklist and Long Term D-Type Form on A4 paper.",
        "Book an appointment on the VFS Global Italy Dhaka portal under National Study Visa.",
        "Organize original certificates plus a complete matching A4 photocopy set.",
        "Attend the appointment, submit biometric data (fingerprints & digital photo), and pay consular and service fees.",
        "Track passport processing status via the VFS reference number until ready for collection."
      ] },
    ],
    links: [
      { label: "MAECI Official Study Visa FAQ", url: "https://www.esteri.it/en/ministero/sportello_info/domandefrequenti/studiare-in-italia/" },
      { label: "Checklist for Study (University Pre-Enrolment) (PDF)", url: "https://visa.vfsglobal.com/one-pager/italy/bangladesh/english/pdf/STUDY-VISA-University-pre-enrolment_updated.pdf" },
      { label: "Embassy of Italy in Dhaka — 10 June 2026 Notice", url: "https://ambdhaka.esteri.it/it/news/dall_ambasciata/2026/06/comunicato-avviso-per-i-richiedenti-visto-per-studio/" },
      { label: "VFS Global Bangladesh — Study Visa Info", url: "https://visa.vfsglobal.com/one-pager/italy/bangladesh/english/index.html" },
      { label: "Long Term (Type D, >90 Days) Visa Application Form (PDF)", url: "https://assets.ctfassets.net/xxg4p8gt3sg6/5AanIIEbAj8M0u9U5q5gc4/a7fb40356daf586dadb5fc5abbdb3e5b/visa-d-long-term.pdf" },
      { label: "Checklist for Study (Internship / Tirocinio) (PDF)", url: "https://assets.ctfassets.net/xxg4p8gt3sg6/6JrqGCgUEzKs8lEw33B0Lh/45c90ef3e9165026e9efbb0022d5e365/study_-_internship.pdf" },
      { label: "Checklist for Study (Single Courses, Student Exchange & Post-Graduation) (PDF)", url: "https://assets.ctfassets.net/xxg4p8gt3sg6/6gjHrbFijnoGZmkDvsvG5V/71496088024153f68a784e8823851367/Study_-_single_course.pdf" },
      { label: "Checklist for Study (Vocational Training) (PDF)", url: "https://assets.ctfassets.net/xxg4p8gt3sg6/7yZgg15nOHGTIXXxiTHTzz/d178a321bcf5431d123a6f9da1d6dac3/Study_-_vocational_training.pdf" },
      { label: "Declaration of Value (DOV) vs CIMEA: Full Guide & Application Process", url: "/guides/declaration-of-value-dov" },
      { label: "Official Italian Visa Portal (Visto per l'Italia)", url: "https://vistoperitalia.esteri.it/" }
    ],
  },
  {
    slug: "declaration-of-value-dov", title: "Declaration of Value (DOV) vs CIMEA: Full Guide & Application Process", category: "Visa & documents",
    summary: "What is DOV (Dichiarazione di Valore), why it is required, DOV vs CIMEA differences, and the step-by-step attestation process for Bangladeshi and South Asian students.",
    sections: [
      { h: "What is DOV (Dichiarazione di Valore)?", p: [
        "A Declaration of Value (Dichiarazione di Valore in loco - DOV) is an official legal and evaluative document issued exclusively by the competent diplomatic mission (Embassy or Consulate of Italy) in the country where your qualification was awarded (e.g., the Embassy of Italy in Dhaka).",
        "It certifies the legal validity and accreditation of the awarding educational institution, the cumulative duration of prior schooling (e.g., 12 years of primary and secondary education for SSC + HSC; 4-year bachelor's degree), and the equivalent academic level within the Italian National Qualifications Framework (Laurea Triennale, Laurea Magistrale).",
        "A DOV is an evaluative document of legal standing; it confirms academic eligibility for university enrolment in Italy."
      ] },
      { h: "Why is DOV Needed?", list: [
        "Italian University Matriculation: Under Italian educational law, foreign degrees must be legally recognized before a student can be formally matriculated (officially enrolled) at an Italian public university.",
        "Proof of 12 Years of Schooling: For Bachelor's admission, Italian universities mandate a minimum of 12 years of cumulative primary and secondary education (SSC + HSC). The DOV explicitly certifies that this 12-year requirement has been completed.",
        "Verification for Master's: For Master's (Laurea Magistrale), the DOV verifies that your foreign Bachelor's degree corresponds to at least a 3-year first-cycle Italian university degree.",
        "Consular Study Visa Processing: It serves as evidence of academic legitimacy for the Italian Embassy when issuing the National Type D study visa."
      ] },
      {
        h: "DOV vs CIMEA Comparison",
        table: {
          headers: ["Feature", "Declaration of Value (DOV)", "CIMEA Diplome"],
          rows: [
            ["Issuing Authority", "Embassy of Italy in Dhaka (Consular Section)", "CIMEA (Italian ENIC-NARIC Centre)"],
            ["Format", "Physical paper with consular stamps & seals", "100% digital PDF with cryptographic blockchain QR code"],
            ["Required Attestations", "Board + Ministry of Education + MOFA + Italian translation", "Clear colour scans of original certificates uploaded online"],
            ["Processing Time", "4–12+ weeks (subject to VFS legalisation slots)", "15–30 working days (or 7 days express)"],
            ["Consular Fees", "€0 (Free) for study purposes (only local attestation/translation costs apply separately)", "€300 VAT incl. for Comparability + Verification (60 days); +€100 for urgent 30-day Comparability"],
            ["Acceptance", "Accepted by the Embassy and all public universities", "Accepted by the Embassy in Dhaka and all 47 public universities"],
          ]
        },
        list: [
          "Acceptance: The Embassy of Italy in Dhaka accepts BOTH DOV and CIMEA for study visa applications.",
          "Guidance: Many Italian public universities accept CIMEA, though individual university or programme calls may require either DOV or CIMEA—always check your target university's official instructions before applying.",
          "Note: While the DOV itself has no consular fee, Bangladesh-side costs (Board, Ministry of Education, MOFA attestation, notary, and sworn Italian translation) typically total €200–€400+."
        ]
      },
      {
        h: "Step-by-Step DOV Application Process (for Bangladesh)",
        steps: [
          "Step 1 – Academic Document Collection: Gather original certificates and semester-wise transcripts (SSC & HSC for Bachelor's applicants; Bachelor's degree certificate & official transcripts for Master's applicants).",
          "Step 2 – Board & Ministry of Education Attestation: For SSC & HSC: Attest at the issuing Education Board (BISE), then submit to the Ministry of Education (Shikkha Bhaban, Dhaka). For Bachelor's: Attest with your University Registrar, the University Grants Commission (UGC), and the Ministry of Education.",
          "Step 3 – Ministry of Foreign Affairs (MOFA) Legalization: Submit all original certificates, transcripts, and photocopies to the Consular Section of the Ministry of Foreign Affairs (MOFA, Segunbagicha, Dhaka) for official apostille/legalization stamps.",
          "Step 4 – Sworn Italian Translation: Translate all MOFA-legalized documents into Italian through an Embassy-authorized certified translation agency.",
          "Step 5 – Book Legalization Appointment at VFS Global: Schedule an appointment on the VFS Global Italy Dhaka portal under the 'Legalization / Declaration of Value' category.",
          "Step 6 – Submission at VFS Center: Submit the original MOFA-attested documents, Italian translations, passport copy (valid for at least 6 months), university offer letter or Universitaly summary, and one matching set of A4 photocopies.",
          "Step 7 – Collection: Receive the sealed, consular-legalized Declaration of Value from VFS once verified by the Embassy."
        ]
      },
      { h: "Important DOV Rules & Common Mistakes", list: [
        "Strict Name Matching: Ensure your name, parents' names, and date of birth match character-for-character across your passport, National ID (NID), and educational certificates. Any discrepancy requires an official affidavit or certificate correction prior to submission.",
        "Passport 6-Month Rule: Your passport must be valid for at least 6 months from the date of submission at VFS.",
        "A4 Photocopies: Always bring one full photocopy set on clean A4 paper to prevent delays at the submission counter.",
        "IELTS 6.0 Still Mandatory: Holding a DOV does NOT exempt you from the Italian Embassy in Dhaka's mandatory IELTS 6.0 minimum requirement for the study visa."
      ] }
    ],
    links: [
      { label: "VFS Global Italy Dhaka (Legalization & DOV)", url: "https://visa.vfsglobal.com/bgd/en/ita" },
      { label: "Embassy of Italy in Dhaka", url: "https://ambdhaka.esteri.it/" },
      { label: "CIMEA Diplome Portal (Fast Digital Alternative)", url: "https://www.cimea-diplome.it/" },
      { label: "Universitaly Pre-Enrolment", url: "https://www.universitaly.it/" }
    ]
  },
  {
    slug: "codice-fiscale", title: "How to get your Codice Fiscale", category: "Arriving",
    summary: "Italy's tax code – needed for university enrolment, rent contracts, SIM card, bank and health service.",
    sections: [
      { h: "Ways to get it", list: ["Before arrival: at the Italian embassy/consulate in your country (some offer it with the visa).", "Through the university: many universities generate it during enrolment or via the Welcome Office.", "In Italy: at any Agenzia delle Entrate office – bring passport with visa and the AA4/8 form. It is free and usually issued the same day."] },
      { h: "Steps at Agenzia delle Entrate", steps: ["Book an appointment online (or go early in the morning).", "Fill in form AA4/8 with your passport data and Italian address.", "Show passport + visa.", "Receive the certificate with your codice fiscale. The plastic card (tessera sanitaria) arrives later by post."] },
    ],
    links: [{ label: "Agenzia delle Entrate – codice fiscale", url: "https://www.agenziaentrate.gov.it/portale/web/english" }],
  },
  {
    slug: "permesso-di-soggiorno", title: "How to apply for the Permit of Stay (TRC / Permesso di Soggiorno)", category: "Arriving",
    summary: "Within 8 working days of arrival in Italy, you must apply for your student residence permit via Poste Italiane.",
    sections: [
      {
        h: "Mandatory 8 Working Days Rule",
        warning: "Italian immigration law strictly requires every non-EU student entering with a National Type D study visa to file their residence permit application within 8 working days of arrival in Italy. Do not delay this step.",
        list: [
          "Deadline: File within 8 working days from the date of the entry stamp in your passport.",
          "Where to go: Any post office (Poste Italiane) featuring a 'Sportello Amico' desk.",
          "Kit Giallo: Collect the free yellow envelope kit (Kit Giallo per Permesso di Soggiorno) from the post office or your university Welcome Desk."
        ]
      },
      {
        h: "Step-by-Step Application Process",
        steps: [
          "1. Collect the Kit Giallo: Ask for 'Kit per permesso di soggiorno per motivi di studio' at any Sportello Amico post office counter.",
          "2. Complete Modulo 1: Fill in Modulo 1 in black ink using Latin capital block letters (leave Modulo 2 blank, as that is only for work permits). Your university international welcome desk can assist you with filling out the codes.",
          "3. Buy a Marca da Bollo: Purchase a €16 revenue stamp (Marca da Bollo) at any local tobacco shop (Tabaccheria / 'T' sign) and stick it on the designated space on page 1 of Modulo 1.",
          "4. Prepare Required Photocopies (Do NOT staple): Photocopy of passport photo page + Italian visa page + entry stamp, university admission / enrolment certificate, proof of health insurance, validated Universitaly summary, and proof of financial means.",
          "5. Submit at Poste Italiane: Take the unsealed envelope with all documents to the Sportello Amico counter. Pay the electronic permit postal slip (€70.46 for a 1-year student permit) + €30 postal counter service fee.",
          "6. Safeguard the Ricevuta (Postal Receipt): The postal operator returns an official Ricevuta with an insured holographic barcode. This receipt is your legal temporary residence document in Italy.",
          "7. Fingerprinting at the Questura: The postal operator will hand you a printed appointment letter with the exact date, time, and address of the Immigration Office (Questura) for fingerprinting (Fotosegnalamento).",
          "8. Attend Questura Appointment: Bring 4 passport-size photographs, your original passport, the Ricevuta, and originals of all submitted documents.",
          "9. Electronic Permesso Collection: Track your card status on portaleimmigrazione.it using the User ID and Password printed on your postal receipt. Once ready, pick up your plastic electronic residence card (PSE) from the Questura."
        ]
      },
      {
        h: "Legal Rights & Travel with the Ricevuta",
        list: [
          "Full Legal Status: The postal receipt (Ricevuta) legally confirms lawful stay in Italy while awaiting the physical card.",
          "Essential Formalities: You can sign long-term housing contracts, register for healthcare (SSN), open bank accounts, and work part-time (up to 20 hrs/week) with the Ricevuta.",
          "Travel to Home Country: You can travel between Italy and Bangladesh (or your home country) with the Ricevuta and your valid passport + visa. Crucial: You must use direct flights or transit through non-Schengen hubs (e.g. Istanbul, Doha, Dubai); do NOT transit via other Schengen airports (e.g. Frankfurt, Paris, Vienna) on a postal receipt."
        ]
      },
      {
        h: "Annual Permit Renewal",
        list: [
          "File for renewal 60 days before expiration.",
          "To renew for the second year, Italian law requires passing at least 1 university exam (or earning at least 5–6 CFU) in your first academic year, and 2 exams (minimum 20 CFU) in subsequent years."
        ]
      }
    ],
    links: [
      { label: "Polizia di Stato – Check Permit Status", url: "https://questure.poliziadistato.it/stranieri" },
      { label: "Portale Immigrazione (Track Application)", url: "https://www.portaleimmigrazione.it/" },
      { label: "Poste Italiane – Sportello Amico Finder", url: "https://www.poste.it/" }
    ],
  },
  {
    slug: "airport-to-city", title: "How to reach your city from the airport", category: "Arriving",
    summary: "Main airports, trains and buses for the most popular student cities.",
    sections: [
      { h: "Milan (Malpensa MXP / Linate LIN / Bergamo BGY)", list: ["MXP: Malpensa Express train to Cadorna / Centrale (~40–50 min).", "LIN: Metro M4 to the city centre (~15 min).", "BGY: ATB Airport Bus to Bergamo station, or buses to Milano Centrale (~1 h)."] },
      { h: "Rome (Fiumicino FCO / Ciampino CIA)", list: ["FCO: Leonardo Express to Roma Termini (32 min) or regional FL1 trains.", "CIA: buses to Termini or bus + train via Ciampino station."] },
      { h: "Bologna, Padua, Venice, Florence, Pisa", list: ["Bologna BLQ: Marconi Express monorail to Bologna Centrale (7 min).", "Venice VCE: ATVO/ACTV bus to Mestre / Piazzale Roma; for Padua take bus to Mestre then train.", "Florence FLR: T2 tram to Santa Maria Novella.", "Pisa PSA: PisaMover to Pisa Centrale (5 min)."] },
      { h: "Turin, Naples, South & Islands", list: ["Turin TRN: train or bus to Porta Susa / Porta Nuova.", "Naples NAP: Alibus to Napoli Centrale / port.", "Catania CTA, Palermo PMO: Alibus / Trinacria Express train.", "Smaller cities (Camerino, Macerata, Cassino, Sassari…): fly to the nearest hub then train or regional bus."] },
      { h: "General tips", list: ["Validate (stamp) regional tickets before boarding if they are paper.", "Download Trenitalia, Italo and Moovit apps.", "Arrive in daylight if possible and keep cash + a power bank."] },
    ],
    links: [{ label: "Trenitalia", url: "https://www.trenitalia.com/en.html" }, { label: "Italo", url: "https://www.italotreno.com/en" }],
  },
  {
    slug: "train-pass", title: "How to buy train & transport passes", category: "Arriving",
    summary: "Monthly city passes, regional student subscriptions and discount cards.",
    sections: [
      { h: "Trenitalia options", list: ["Regional monthly/annual subscriptions (abbonamento) – buy in the Trenitalia app or ticket machines; you need ID and sometimes a photo card.", "CartaFRECCIA Young / Trenitalia 'Young' offers for under-30 on high-speed trains.", "Italo 'Young' discounts for under-30."] },
      { h: "Local transport", list: ["Milan ATM: under-27 annual pass at reduced price.", "Rome ATAC: student annual pass (Metrebus).", "Bologna TPER, Turin GTT, Padua Busitalia: student passes via apps or offices.", "Many regions (Lombardy, Emilia-Romagna, Veneto, Piedmont) offer heavily discounted or free passes for under-26/university students – check your region each year."] },
      { h: "How to buy", steps: ["Get your codice fiscale and university enrolment certificate.", "Create an account in the operator app (Trenitalia / ATM / ATAC…).", "Upload a passport photo and student certificate if requested.", "Pay by card and keep the digital pass on your phone."] },
    ],
    links: [{ label: "Trenitalia subscriptions", url: "https://www.trenitalia.com/en.html" }],
  },
  {
    slug: "accommodation", title: "Accommodation: residences, shared flats & rent", category: "Living in Italy",
    summary: "Where students live and how much rent costs in different cities.",
    sections: [
      { h: "Options", list: ["DSU / Regional residences – cheapest; allocated with the regional scholarship.", "University or private student residences.", "Shared flat (single or double room) – the most common choice.", "Temporary stay first (hostel / Airbnb) and search on arrival."] },
      { h: "Approximate monthly rent for a single room", list: ["Milan: €600–900", "Rome, Bologna, Florence: €450–700", "Turin, Padua, Pavia, Pisa, Trento: €350–550", "Genoa, Parma, Verona, Siena: €300–450", "South & islands (Naples, Palermo, Catania, Messina, Cosenza): €200–350", "Small cities (Camerino, Macerata, Cassino, Teramo): €180–300"] },
      { h: "Websites", list: ["Spotahome, HousingAnywhere, Uniplaces (verified listings).", "Idealista, Immobiliare.it, Subito.it (local listings).", "Facebook groups of your university / city – beware of scams."] },
      { h: "Avoid scams", list: ["Never pay before seeing the room (video call at least) or signing a contract.", "Ask for a registered contract (contratto registrato) – needed for residence and permit.", "The deposit is usually 1–2 months."] },
    ],
    links: [{ label: "HousingAnywhere", url: "https://housinganywhere.com/" }, { label: "Idealista", url: "https://www.idealista.it/en/" }],
  },
  {
    slug: "scholarship-dsu", title: "How to apply for the regional scholarship (DSU)", category: "Applying",
    summary: "Guide to Italy's regional DSU scholarships: tuition exemption, ISEE Parificato, MUR AY 2026/27 national minimum tiers (from €7,171.11/yr fuori sede), meals, and housing.",
    sections: [
      {
        h: "What is the Regional DSU Scholarship?",
        p: [
          "DSU (Diritto allo Studio Universitario) is Italy's regional right-to-education scholarship system. Each Italian region funds a dedicated agency (e.g. ER.GO, ESU, DSU Toscana, DiSCo, EDISU) with its own annual call (Bando), eligibility rules, and benefit structure.",
          "DSU is primarily need-based (evaluated via the family financial indicator ISEE Parificato) alongside academic merit/CFU progression. Exact eligibility thresholds and grant amounts vary by regional call—always verify the active Bando for your region."
        ]
      },
      {
        h: "What Does the Scholarship Provide? (MUR AY 2026/27 national minimums, DD n. 175)",
        list: [
          "1. University Tuition Fee Waiver (Esonero Totale Tasse): Eligible recipients receive a tuition waiver (typically paying only the regional student tax / stamp duty, which may be refunded depending on the regional call).",
          "2. Campus Meals (Mensa): Subsidized or free daily meals at university cafeterias depending on the regional agency's call and benefit deduction rules.",
          "3. Student Accommodation (Alloggio): Access to university dormitory places or housing contribution where eligible and available under the regional Bando.",
          "4. Annual Cash Stipend (MUR AY 2026/27 national minimum thresholds, subject to regional call & ISEE): Under MUR Decreto Direttoriale n. 175 for AY 2026/27, national minimums are €7,171.11/year (Fuori Sede / out-of-town), €4,190.71/year (Pendolare / commuter), and €2,890.16/year (In Sede / in-town), before any regional dorm/meal deductions. AY 2027/28 regional calls publish separately."
        ]
      },
      {
        h: "Step-by-Step Application Timeline",
        steps: [
          "Step 1 – Check Agency & Call: Identify your region's agency (e.g. ER.GO for Emilia-Romagna, ESU for Veneto, DSU Toscana for Tuscany, DiSCo for Lazio, EDISU for Piedmont). Regional calls (Bandi) typically publish between June and July.",
          "Step 2 – Collect Family Documents: Gather official documents from the previous calendar year: Family Composition Certificate (FRC), Income Certificate of each earning family member, Real Estate / Property Certificate (with area in square meters, or a No-Property certificate), and Bank Balance Certificate showing movable assets as of December 31.",
          "Step 3 – Attestation & Translation: Attest the family documents at the issuing government offices and the Ministry of Foreign Affairs (MOFA, Dhaka). Translate all documents into Italian through an embassy-recognized certified translator.",
          "Step 4 – Obtain ISEE Parificato: Submit your legalized Italian-translated family dossier to an authorized Italian tax assistance center (CAF) online or in Italy to calculate your ISEE Parificato certificate (threshold is typically under €25,000–€27,000).",
          "Step 5 – Submit Online Application: Register on the regional DSU portal before the annual deadline (usually late August to early September). Select: Scholarship (Borsa di Studio) + Accommodation (Alloggio) + Canteen (Mensa).",
          "Step 6 – Review Graduatoria (Rankings): Provisional rankings (Graduatoria provvisoria) are published in September/October, followed by final rankings (Graduatoria definitiva).",
          "Step 7 – Maintain Academic Credits (CFU): To receive the second instalment (paid in spring/summer) and renew for your next year, Italian law requires earning minimum credits (usually 20 CFU by August 10 of your first academic year)."
        ]
      },
      {
        h: "Essential Documents for ISEE Parificato",
        list: [
          "Family Composition / Family Registration Certificate (FRC) detailing all family members.",
          "Annual Gross Income Certificate of each earning family member for the preceding calendar year.",
          "Property Certificate stating the square meters of the family residence (or Certificate of Non-Ownership from the Land Office).",
          "Bank Balance & Liquid Assets Certificate for all family bank accounts as of December 31 of the previous year.",
          "Valid Passport and University Admission / Pre-enrolment summary."
        ]
      },
      {
        h: "Main Regional DSU Agencies",
        list: [
          "Emilia-Romagna: ER.GO (Bologna, Ferrara, Modena, Parma)",
          "Veneto: ESU Padova (Padua), ESU Venezia (Venice), ESU Verona (Verona)",
          "Lombardy: EDiSU Pavia (Pavia), and university-specific DSU offices at PoliMi, UniMi, Bicocca",
          "Tuscany: DSU Toscana (Florence, Pisa, Siena)",
          "Lazio: DiSCo Lazio (Sapienza, Tor Vergata, Roma Tre)",
          "Piedmont: EDISU Piemonte (PoliTo, UniTo)",
          "Liguria: ALiSEO (Genoa)",
          "Marche: ERDIS Marche (Ancona, Macerata, Camerino, Urbino)",
          "Sicily: ERSU Palermo / ERSU Catania / ERSU Messina"
        ]
      }
    ],
    links: [
      { label: "ER.GO (Emilia-Romagna)", url: "https://www.er-go.it/" },
      { label: "ESU Padova (Veneto)", url: "https://www.esu.pd.it/" },
      { label: "DSU Toscana (Tuscany)", url: "https://www.dsu.toscana.it/" },
      { label: "DiSCo Lazio (Rome)", url: "https://www.laziodisco.it/" },
      { label: "EDISU Piemonte (Turin)", url: "https://www.edisu.piemonte.it/" }
    ],
  },
  {
    slug: "culture", title: "Italian culture & student life", category: "Living in Italy",
    summary: "What to expect: food, manners, weekly rhythm and making friends.",
    sections: [
      { h: "Everyday life", list: ["Coffee is drunk standing at the bar; cappuccino mostly in the morning.", "Lunch 12:30–14:00, dinner after 19:30. Many shops close in the early afternoon in small cities.", "Greet with 'Buongiorno' / 'Buonasera'; use 'Lei' (formal) with professors and offices.", "Sunday is quiet – supermarkets may have reduced hours."] },
      { h: "University culture", list: ["Exams are often oral; you can choose among several exam dates (appelli).", "Grades are out of 30 (18 = pass, 30 e lode = top). Final degree out of 110.", "Join ESN (Erasmus Student Network) for trips and events."] },
      { h: "Learn some Italian", p: ["Even in English-taught programmes, A2 Italian makes housing, offices and part-time jobs much easier. Most universities offer free Italian courses for international students."] },
    ],
    links: [{ label: "ESN Italy", url: "https://esnitalia.org/" }],
  },
  {
    slug: "health-insurance", title: "Health insurance & SSN registration", category: "Living in Italy",
    summary: "Private insurance for the visa, then optional voluntary enrolment in the national health service.",
    sections: [
      { h: "Steps", steps: ["Buy travel/health insurance valid for the visa and first months.", "After the permit receipt, you can register voluntarily with the SSN (Servizio Sanitario Nazionale) at your local ASL by paying the yearly student fee.", "Choose a family doctor (medico di base) and receive the tessera sanitaria."] },
    ],
    links: [{ label: "Ministry of Health", url: "https://www.salute.gov.it/" }],
  },
  {
    slug: "bank-sim-jobs", title: "Bank account, SIM card & part-time jobs", category: "Living in Italy",
    summary: "Practical setup in your first week.",
    sections: [
      { h: "SIM card", list: ["Iliad, Vodafone, WindTre, TIM, ho. – bring passport + codice fiscale.", "Monthly plans cost about €6–12 with 100GB+."] },
      { h: "Bank", list: ["Online banks (e.g. N26, Revolut, Hype, BBVA) are easiest to open.", "Traditional banks (Intesa, UniCredit) may ask for permit receipt and address."] },
      { h: "Part-time work", list: ["Student permits allow up to 20 hours/week (1,040 hours/year).", "University 150-hour collaborations (collaborazioni studentesche) are paid and flexible."] },
    ],
    links: [],
  },
  {
    slug: "phd-in-italy",
    title: "How to apply for a PhD in Italy (100% Fully Funded)",
    category: "Applying",
    summary: "Complete guide to Italian doctoral research (Dottorato di Ricerca): €1,200–€1,650/month tax-free stipends, PNRR scholarships, research proposals, supervisor outreach, and admission interview tips.",
    sections: [
      {
        h: "Why pursue a PhD in Italy?",
        list: [
          "3-year doctoral research degree (EQF Level 8) awarded as 'Dottorato di Ricerca', globally recognized across academia and industry.",
          "100% Fully Funded: Every standard doctoral position with scholarship (posto con borsa) receives a statutory tax-free monthly stipend.",
          "Active integration in European research networks: Horizon Europe, PNRR, Marie Skłodowska-Curie partnerships, and joint dual-degrees (co-tutelle de thèse).",
          "Social security & healthcare: Enrollment in INPS Gestione Separata for pension contributions and parental protections. Non-EU doctoral fellows with a study permit can register voluntarily with the Italian National Health Service (SSN) for an annual statutory student fee (approx. €700/year under current regulations) or purchase private health insurance, depending on university guidelines.",
          "Complete tuition waiver: You pay zero university tuition (only ~€140–€160/year regional stamp duty, often reimbursed).",
        ],
      },
      {
        h: "Scholarship & Financial Support",
        list: [
          "Base MUR Monthly Stipend: Minimum gross €16,243/year under Ministerial Decree 247/2022, translating to approximately €1,195 to €1,250 net per month deposited tax-free into your Italian bank account. Universities like PoliMi, PoliTo, Sapienza, and Bologna often top this up to €1,400–€1,650+ net/month.",
          "PNRR & Departmental Fellowships: Grants funded by the National Recovery and Resilience Plan (PNRR) or industry partners frequently provide €1,400 to €1,650+ net/month.",
          "50% Increase for Research Abroad: When you travel abroad for research, archival work, or lab experiments (up to 12 months, or 18 for co-tutelle), your monthly scholarship legally increases by 50% (approx. +€600/month extra).",
          "Dedicated Research Budget: Every PhD fellow receives an annual research budget of at least 10% of the scholarship (approx. €1,624/year) dedicated to conference travel, registration fees, hardware, and open-access publication costs.",
        ],
      },
      {
        h: "Eligibility & Academic Requirements",
        list: [
          "Master's Degree: 2-year Master's degree (Laurea Magistrale, 120 ECTS) or recognized foreign equivalent following a 3–4 year Bachelor's (total 5 years of university education).",
          "Graduating Students Allowed: Many calls allow pending Master's students to apply provided you obtain your degree before the specific deadline in that university's call (usually between September 30 and October 31 of the intake year). Always verify the exact cutoff in the official Bando.",
          "English Proficiency: Most PhD programs are conducted 100% in English. B2 or C1 proficiency is required (IELTS 6.0–6.5+, TOEFL 80+, or Medium of Instruction / MOI certificate). Some disciplines may require Italian language skills.",
          "No Age Limits: Italian public university doctoral admissions have strictly no age limit.",
        ],
      },
      {
        h: "How to Find Supervisors & Calls",
        steps: [
          "Check Bandi di Dottorato (Official Calls): Public calls are published between March and July each year for the academic cycle starting in November (e.g., Cycle 42, Cycle 43 for A.Y. 2027/28).",
          "Browse Target University Departments: Visit university websites (e.g. PoliMi, UniBo, UniPd, Sapienza, PoliTo), navigate to 'Dipartimenti', and inspect professors' research groups and recent publications.",
          "Reach out to Prospective Supervisors: Send a concise academic email 4–6 weeks before the call. Introduce your background, attach an academic CV and a 1-page summary of your proposed research idea, and ask if their group is recruiting under the upcoming cycle.",
          "Explore National PhD Programmes (Dottorati Nazionali): Italy offers inter-university nationwide PhDs in key strategic fields: AI (PhD-AI.it), Sustainable Development & Climate Change (PhD-SDC), Robotics, and Space Science.",
        ],
      },
      {
        h: "Writing the Research Proposal (Progetto di Ricerca)",
        steps: [
          "Length: Typically 3 to 5 pages (1,500–2,500 words), following the specific guidelines in the university's Bando.",
          "Title & Abstract: A concise, impactful title and a 200-word summary explaining research problem and expected contributions.",
          "State of the Art: Brief literature review demonstrating knowledge of recent advances and existing gaps in the discipline.",
          "Research Objectives & Novelty: What original hypotheses or questions will you investigate?",
          "Methodology & Work Plan: Clear description of theoretical models, datasets, experimental protocols, and software tools to be utilized.",
          "Gantt Chart & Timeline: Break down the 3-year timeline into 6-month milestones (Year 1: Literature & foundational setup; Year 2: Data collection & experiment execution; Year 3: Analysis, journal papers & thesis writing).",
          "Bibliography: 15–30 high-impact peer-reviewed references formatted consistently.",
        ],
      },
      {
        h: "Selection Stages & Interview",
        steps: [
          "Stage 1 – Valutazione dei Titoli (Qualifications & Proposal Evaluation): The doctoral committee reviews your CV, grades, publications, and research proposal (typically scored out of 40–60 points). Passing the threshold (e.g. 30/60) qualifies you for the interview.",
          "Stage 2 – Colloquio Orale (Oral Interview & Defense): Conducted online via MS Teams, Zoom, or Google Meet in English. You present your research project (10–15 min presentation) followed by Q&A on your methodology, background knowledge, and motivation.",
          "Graduatoria Finale (Final Ranking): The merit list is published online. Candidates ranked within the available positions with scholarship (posti con borsa) receive the formal admission decree.",
        ],
      },
      {
        h: "Visa, Italian Permesso & Career Advantages",
        list: [
          "Visa Financial Documentation: The official scholarship award decree (decreto di ammissione con borsa) serves as strong proof of financial subsistence. However, embassies (such as the Embassy of Italy in Dhaka) still require applicants to submit standard financial solvency evidence, sponsor documents, and family bank records per their official student visa checklist.",
          "Permesso di Soggiorno: Apply for a Permit of Stay for Study or Scientific Research (Permesso per Studio / Ricerca) within 8 working days in Italy.",
          "Post-PhD 1-Year Job Search Visa: Italian immigration law allows PhD graduates to obtain a 12-month permit to seek work or establish a startup (Permesso di Soggiorno per Ricerca Lavoro o Imprenditorialità), paving the way for EU permanent residency.",
        ],
      },
    ],
    links: [
      { label: "Dottorato.it – Official Italian PhD Portal", url: "https://dottorato.it/" },
      { label: "Universitaly – PhD Course Directory", url: "https://www.universitaly.it/" },
      { label: "Euraxess Italy – Research Jobs & Fellowships", url: "https://www.euraxess.it/" },
      { label: "MUR – Ministry of University and Research", url: "https://www.mur.gov.it/" },
    ],
  },
  {
    slug: "post-arrival-health-permesso",
    title: "Post-Arrival: Health Insurance (SSN vs Private), Codice Fiscale & Permesso di Soggiorno",
    category: "Arriving",
    summary: "Step-by-step guide for your first 30 days in Italy: register with SSN (€700/year), get your Codice Fiscale, and file your Permesso di Soggiorno within 8 working days.",
    sections: [
      {
        h: "Immediate Priorities (First 8 Working Days)",
        warning: "You must file your Permesso di Soggiorno application within 8 working days of arrival in Italy. This is a strict legal requirement – do not delay.",
        list: [
          "1. Collect Kit Giallo from any Poste Italiane with Sportello Amico desk.",
          "2. Fill Modulo 1, attach photocopies (passport, visa, entry stamp, admission letter, health insurance proof, financial means).",
          "3. Buy €16 Marca da Bollo (tobacco shop) + pay €70.46 permit fee + €30 postal fee.",
          "4. Keep the Ricevuta (postal receipt) – it is your legal temporary residence document.",
          "5. Attend Questura fingerprinting appointment when scheduled."
        ]
      },
      {
        h: "Health Insurance: SSN (Public) vs Private (WAI/INA Assitalia)",
        p: [
          "After receiving your Ricevuta, you have two main options for health coverage during your studies:",
          "A) Voluntary SSN Registration (Servizio Sanitario Nazionale) – €700 per calendar year (Jan 1–Dec 31). Gives you full public healthcare identical to Italian citizens: assigned family doctor (Medico di Base), free GP visits, subsidized specialist appointments, hospital emergency care, and discounted prescriptions. Pay via F24 form (tax code 8846) at Poste Italiane.",
          "B) Private Insurance (WAI – Welcome Association Italy / Generali / INA Assitalia) – €120–€150/year. Covers emergency hospitalization and urgent surgery; sufficient for initial visa and first Permesso kit. Does NOT give you a family doctor or subsidized routine care."
        ]
      },
      {
        h: "Which to Choose?",
        list: [
          "SSN (€700/year): Recommended if you plan to stay the full academic year or longer. Best value for comprehensive care.",
          "Private (€120–150/year): Suitable for short stays or if you only need emergency coverage. Many students start with private, then switch to SSN once settled.",
          "Important: You MUST have valid health coverage (either SSN receipt or private policy) to submit your Permesso di Soggiorno kit and for renewal."
        ]
      },
      {
        h: "Codice Fiscale (Tax Code)",
        p: [
          "You need this for: university enrolment, rent contract, SIM card, bank account, SSN registration, and Permesso di Soggiorno.",
          "Get it at any Agenzia delle Entrate office (bring passport + visa + AA4/8 form). Free, issued same day.",
          "Some universities generate it during enrolment – check with your Welcome Office first."
        ]
      },
      {
        h: "First-Week Checklist",
        list: [
          "☐ File Permesso di Soggiorno kit at Poste Italiane (within 8 working days)",
          "☐ Get Codice Fiscale at Agenzia delle Entrate",
          "☐ Choose health insurance: SSN (€700) or Private (€120–150)",
          "☐ If SSN: pay F24 (€700) at Poste Italiane → get tessera sanitaria → choose Medico di Base",
          "☐ If Private: buy policy online (WAI/Generali/INA) → keep certificate for Permesso kit",
          "☐ Buy SIM card (Iliad recommended: €7.99–9.99/mo, 150–200GB 5G, instant at Simbox)",
          "☐ Open bank account (online: N26/Revolut/Hype; or traditional with Ricevuta + enrolment proof)",
          "☐ Apply for student transit pass (varies by city – check local operator)",
          "☐ Register at university Welcome Office for enrolment completion"
        ]
      }
    ],
    links: [
      { label: "Agenzia delle Entrate – Codice Fiscale", url: "https://www.agenziaentrate.gov.it/portale/web/english" },
      { label: "Portale Immigrazione – Permesso Status", url: "https://www.portaleimmigrazione.it/" },
      { label: "SSN Registration – Ministry of Health", url: "https://www.salute.gov.it/portale/temi/p2_6.jsp?area=Assistenza%20sanitaria&id=1149" },
      { label: "WAI – Welcome Association Italy", url: "https://www.welcomeassociationitaly.com/" }
    ]
  }
];

export const guideBySlug = (s: string) => guides.find((g) => g.slug === s);
export const guideCategories = ["Before you apply", "Applying", "Visa & documents", "Arriving", "Living in Italy"] as const;