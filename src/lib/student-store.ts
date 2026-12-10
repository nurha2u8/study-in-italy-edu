/**
 * Paid Student Portal & Admin Credentials Management Store
 * 
 * Provides robust, reactive, and persistent state management for:
 * - Paid Student Profiles, Academic Metrics (HSC/BSc, IELTS NBLT), Financials (Paid, Due, Current Due)
 * - Dedicated Application Gmails & University Application Portal Credentials
 * - Consultancy Activity Logs & Timeline
 * - Student "About Me" & Required Document Checklists
 * - Co-Admin & Counselor Staff Management
 * - Secure Credentials Vault
 */

export interface UniversityApplicationCredential {
  id: string;
  universityName: string;
  universitySlug: string;
  subjectName: string;
  portalLink: string;
  userId: string;
  password: string;
  status: "Draft" | "Pending" | "Submitted" | "Under Evaluation" | "Pre-enrolled" | "Admitted" | "Offer Received" | "Rejected" | "Waitlisted" | "Visa In-Progress" | "Visa Approved";
  applicationFeeEur?: number;
  deadline?: string;
  notes?: string;
  pinNotes?: string;
  updatedAt: string;
}

export interface StudentActivityLog {
  id: string;
  title: string;
  description: string;
  timestamp: string;
  category: "application" | "financial" | "cimea" | "dsu" | "visa" | "system";
}

export interface StudentProfileDetails {
  passportNumber: string;
  passportExpiry: string;
  dateOfBirth: string;
  fatherName: string;
  motherName: string;
  presentAddress: string;
  permanentAddress: string;
  emergencyContact: string;
  documentsSubmitted: string[];
  notes: string;
}

export interface CimeaRequest {
  status: "Not Requested" | "Requested" | "Payment Pending" | "Payment Verified" | "Under Evaluation" | "Issued" | "Statement Issued";
  serviceType: "normal" | "urgent"; // normal = €300, urgent = €400
  type?: string | undefined;
  feeEur: number;
  requestedAt?: string | undefined;
  notes?: string | undefined;
  receiptNumber?: string | undefined;
}

export interface SavedExpenseBudget {
  rentEur: number;
  foodEur: number;
  transportEur: number;
  miscEur: number;
  oneTimeVisaEur: number;
  oneTimeFlightEur: number;
  oneTimeCimeaEur: number;
  oneTimeAttestationBdt: number;
  totalMonthlyEur: number;
  totalOneTimeEur: number;
  updatedAt: string;
}

export interface StudentDocumentItem {
  id: string;
  title: string;
  description: string;
  category: "academic" | "identity" | "language" | "visa";
  requiredFor: "Bachelor & Master" | "Bachelor" | "Master";
  status: "Pending" | "Submitted" | "Verified";
  fileName?: string | undefined;
  fileSize?: string | undefined;
  dataUrl?: string | undefined;
  driveUrl?: string | undefined;
  notes?: string | undefined;
  submittedAt?: string | undefined;
}

export const DEFAULT_DOCUMENT_CHECKLIST: StudentDocumentItem[] = [
  {
    id: "doc-passport",
    title: "Valid International Passport",
    description: "Scan of bio-data and signature page (valid for minimum 18–24 months)",
    category: "identity",
    requiredFor: "Bachelor & Master",
    status: "Submitted",
    fileName: "passport_scan_bio.pdf",
    submittedAt: "10 Oct 2026",
  },
  {
    id: "doc-ssc",
    title: "SSC / 10th Certificate & Marksheet",
    description: "Original certificates attested by respective Education Board and MOFA",
    category: "academic",
    requiredFor: "Bachelor & Master",
    status: "Verified",
    fileName: "ssc_certificate_marksheet.pdf",
    submittedAt: "10 Oct 2026",
  },
  {
    id: "doc-hsc",
    title: "HSC / 12th Certificate & Marksheet",
    description: "12-Year schooling proof mandatory for Italy, attested by Education Board & MOFA",
    category: "academic",
    requiredFor: "Bachelor & Master",
    status: "Verified",
    fileName: "hsc_certificate_marksheet.pdf",
    submittedAt: "10 Oct 2026",
  },
  {
    id: "doc-bsc-cert",
    title: "BSc Degree Certificate / Provisional",
    description: "Attested by University Registrar, UGC (University Grants Commission) and MOFA",
    category: "academic",
    requiredFor: "Master",
    status: "Submitted",
    fileName: "bsc_degree_certificate.pdf",
    submittedAt: "12 Oct 2026",
  },
  {
    id: "doc-bsc-transcript",
    title: "BSc Complete 4-Year Academic Transcript",
    description: "Semester-wise grades with 180+ ECTS credits equivalence",
    category: "academic",
    requiredFor: "Master",
    status: "Submitted",
    fileName: "bsc_complete_transcript.pdf",
    submittedAt: "12 Oct 2026",
  },
  {
    id: "doc-ielts",
    title: "IELTS Academic Official Test Report Form (TRF)",
    description: "Minimum IELTS 6.0 overall (mandatory for Dhaka Embassy Visa)",
    category: "language",
    requiredFor: "Bachelor & Master",
    status: "Verified",
    fileName: "ielts_academic_trf_6.5.pdf",
    submittedAt: "14 Oct 2026",
  },
  {
    id: "doc-cv",
    title: "Curriculum Vitae (Europass Format)",
    description: "Standard chronological Europass format with academic history and technical projects",
    category: "academic",
    requiredFor: "Bachelor & Master",
    status: "Submitted",
    fileName: "europass_cv_en.pdf",
    submittedAt: "15 Oct 2026",
  },
  {
    id: "doc-sop",
    title: "Statement of Purpose / Motivation Letter",
    description: "Course-specific motivation letter addressed to admissions committee",
    category: "academic",
    requiredFor: "Bachelor & Master",
    status: "Submitted",
    fileName: "statement_of_purpose.pdf",
    submittedAt: "18 Oct 2026",
  },
  {
    id: "doc-lor",
    title: "Academic Recommendation Letters (LORs)",
    description: "Two signed and stamped letters from university professors or college teachers",
    category: "academic",
    requiredFor: "Bachelor & Master",
    status: "Submitted",
    fileName: "academic_lors_combined.pdf",
    submittedAt: "18 Oct 2026",
  },
  {
    id: "doc-syllabus",
    title: "Course Syllabus / Module Descriptions",
    description: "Detailed subject syllabus for curricular evaluation by Italian faculties",
    category: "academic",
    requiredFor: "Master",
    status: "Pending",
  },
  {
    id: "doc-cimea",
    title: "CIMEA Statement of Comparability / Verification",
    description: "Official credential evaluation certificate from CIMEA DiploMe portal",
    category: "academic",
    requiredFor: "Bachelor & Master",
    status: "Pending",
  },
  {
    id: "doc-nid-birth",
    title: "National ID (NID) / Birth Certificate",
    description: "Government English certified birth certificate with MOFA attestation",
    category: "identity",
    requiredFor: "Bachelor & Master",
    status: "Submitted",
    fileName: "nid_smart_card_translated.pdf",
    submittedAt: "20 Oct 2026",
  },
  {
    id: "doc-bank",
    title: "Bank Solvency Certificate & 6-Month Statement",
    description: "Proof of financial funds (approx. €6,000+ equivalent balance for Visa in Dhaka)",
    category: "visa",
    requiredFor: "Bachelor & Master",
    status: "Pending",
  },
  {
    id: "doc-photos",
    title: "Passport Size Photographs (35x45mm)",
    description: "Recent Schengen standard photographs with white background",
    category: "identity",
    requiredFor: "Bachelor & Master",
    status: "Submitted",
    fileName: "passport_photo_schengen.jpg",
    submittedAt: "20 Oct 2026",
  },
];

export const DEFAULT_VISA_CHECKLIST = {
  cimeaDov: false,
  universitaly: false,
  bankSolvency: false,
  vfsAppointment: false,
  dsuScholarship: false,
  notes: "",
  updatedAt: "",
};

export interface PaidStudent {
  id: string;
  name: string;
  email: string; // Login ID
  passwordConfigured?: boolean | undefined;
  passwordUpdatedAt?: string | undefined;
  status?: "Active" | "Pending Action" | "Docs Required" | "Visa In-Progress" | "Enrolled" | string | undefined;
  phone: string; // WhatsApp
  degreeLevel: "Bachelor" | "Master";
  targetYear: string;
  active?: number | undefined;
  currentStage?: string | undefined;
  nextStepMessage?: string | undefined;
  customVisaItems?: Array<{ id: string; label: string; status: string }> | undefined;
  assignedConsultantId?: string | undefined;
  assignedConsultantName?: string | undefined;
  assignedConsultantEmail?: string | undefined;
  assignedConsultantPhone?: string | undefined;
  ielts?: {
    overall: string;
    listening: string;
    reading: string;
    writing: string;
    speaking: string;
  } | undefined;
  academicBackground: {
    resultType: "HSC" | "BSc" | "A-Levels" | "Diploma";
    degree?: string | undefined;
    mediumOfInstruction?: string | undefined;
    resultGpa: string; // e.g. "GPA 4.85 / 5.00" or "CGPA 3.30 / 4.00"
    passingYear: string;
    institution: string;
    ieltsOverall: string;
    ieltsNblt: {
      listening: string;
      reading: string;
      writing: string;
      speaking: string;
    };
  };
  financials: {
    totalServiceFee: number;
    totalPaid: number;
    totalDue: number;
    currentDue: number;
    currency: "BDT" | "EUR";
    lastPaymentDate?: string | undefined;
    paymentHistory: {
      id: string;
      amount: number;
      date: string;
      method: string;
      receiptNumber?: string | undefined;
      reference?: string | undefined;
      notes?: string | undefined;
      note?: string | undefined;
      status?: "Pending Verification" | "Verified" | "Rejected" | undefined;
    }[];
  };
  paymentReceipts?: {
    id: string;
    amount: number;
    date: string;
    method: string;
    receiptNumber?: string | undefined;
    reference?: string | undefined;
    notes?: string | undefined;
    status?: "Pending Verification" | "Verified" | "Rejected" | undefined;
  }[] | undefined;
  // Dedicated Gmail created for application transparency
  applicationEmail: string;
  applicationEmailPassword: string;
  // Selected Universities & credentials
  selectedUniversities: {
    slug: string;
    universityName: string;
    subjectName: string;
  }[];
  universityCredentials: UniversityApplicationCredential[];
  activityLogs: StudentActivityLog[];
  profile: StudentProfileDetails;
  cimeaRequest?: CimeaRequest | undefined;
  savedExpenseBudget?: SavedExpenseBudget | undefined;
  documentsChecklist?: StudentDocumentItem[] | undefined;
  visaChecklist?: {
    cimeaDov?: boolean;
    universitaly?: boolean;
    bankSolvency?: boolean;
    vfsAppointment?: boolean;
    dsuScholarship?: boolean;
    notes?: string;
    updatedAt?: string;
  } | undefined;
  createdAt: string;
  updatedAt: string;
}

/**
 * Defensive student normalizer ensuring every nested object & array is safely initialized
 * so partial D1 JSON records never crash student or admin portals.
 */
/** Strip sensitive credential fields from student profile JSON before persistence or serialization. */
export function sanitizeStudentProfileData(
  data: Record<string, unknown> | null | undefined,
): Record<string, unknown> {
  if (!data || typeof data !== "object") return {};
  const {
    password: _password,
    portalPassword: _portalPassword,
    password_hash: _passwordHash,
    passwordHash: _passwordHashCamel,
    ...safeData
  } = data;
  return safeData;
}

export function normalizeStudentRecord(raw: any): PaidStudent {
  const src: any = sanitizeStudentProfileData(raw && typeof raw === "object" ? raw : {});
  const rawAb = src.academicBackground && typeof src.academicBackground === "object" ? src.academicBackground : {};
  const rawIelts = src.ielts && typeof src.ielts === "object" ? src.ielts : {};
  const rawNblt = rawAb.ieltsNblt && typeof rawAb.ieltsNblt === "object" ? rawAb.ieltsNblt : {};

  const listening = String(rawIelts.listening ?? rawNblt.listening ?? "");
  const reading = String(rawIelts.reading ?? rawNblt.reading ?? "");
  const writing = String(rawIelts.writing ?? rawNblt.writing ?? "");
  const speaking = String(rawIelts.speaking ?? rawNblt.speaking ?? "");
  const overall = String(rawIelts.overall ?? rawAb.ieltsOverall ?? "");

  const safeIelts = {
    overall,
    listening,
    reading,
    writing,
    speaking,
    ...rawIelts,
  };

  const safeAcademicBackground: PaidStudent["academicBackground"] = {
    resultType: (rawAb.resultType || "BSc") as "HSC" | "BSc" | "A-Levels" | "Diploma",
    degree: String(rawAb.degree ?? rawAb.resultType ?? ""),
    mediumOfInstruction: String(rawAb.mediumOfInstruction ?? "English"),
    institution: String(rawAb.institution ?? ""),
    resultGpa: String(rawAb.resultGpa ?? ""),
    passingYear: String(rawAb.passingYear ?? ""),
    ieltsOverall: overall,
    ...rawAb,
    ieltsNblt: {
      listening,
      reading,
      writing,
      speaking,
      ...rawNblt,
    },
  };

  const rawFin = src.financials && typeof src.financials === "object" ? src.financials : {};
  const totalServiceFee = Number(rawFin.totalServiceFee ?? src.totalServiceFee ?? 150000) || 0;
  const totalPaid = Number(rawFin.totalPaid ?? src.totalPaid ?? 0) || 0;
  const totalDue = Number(rawFin.totalDue ?? src.totalDue ?? Math.max(0, totalServiceFee - totalPaid)) || 0;
  const currentDue = Number(rawFin.currentDue ?? src.currentDue ?? totalDue) || 0;

  const paymentHistory = Array.isArray(rawFin.paymentHistory) ? rawFin.paymentHistory : [];
  const paymentReceipts = Array.isArray(src.paymentReceipts) ? src.paymentReceipts : paymentHistory;

  const safeFinancials: PaidStudent["financials"] = {
    ...rawFin,
    totalServiceFee,
    totalPaid,
    totalDue,
    currentDue,
    currency: rawFin.currency === "EUR" ? "EUR" : "BDT",
    lastPaymentDate: String(rawFin.lastPaymentDate || ""),
    paymentHistory,
  };

  const rawCimea = src.cimeaRequest && typeof src.cimeaRequest === "object"
    ? src.cimeaRequest
    : (Array.isArray(src.cimeaRequests) && src.cimeaRequests[0] ? src.cimeaRequests[0] : {});
  const cimeaServiceType: "normal" | "urgent" =
    rawCimea.serviceType === "urgent" || String(rawCimea.type || "").toLowerCase() === "urgent" ? "urgent" : "normal";
  const safeCimeaRequest: CimeaRequest = {
    status: (rawCimea.status || "Not Requested") as CimeaRequest["status"],
    serviceType: cimeaServiceType,
    type: String(rawCimea.type || (cimeaServiceType === "urgent" ? "Urgent" : "Normal")),
    feeEur: Number(rawCimea.feeEur ?? (cimeaServiceType === "urgent" ? 400 : 300)) || 300,
    requestedAt: String(rawCimea.requestedAt || rawCimea.submittedDate || ""),
    notes: String(rawCimea.notes || ""),
    receiptNumber: String(rawCimea.receiptNumber || rawCimea.diplomeReference || ""),
    ...rawCimea,
  };

  const rawVisa = src.visaChecklist && typeof src.visaChecklist === "object" && !Array.isArray(src.visaChecklist)
    ? src.visaChecklist
    : {};
  const safeVisaChecklist = {
    ...DEFAULT_VISA_CHECKLIST,
    ...rawVisa,
  };

  const rawProfile = src.profile && typeof src.profile === "object" ? src.profile : {};
  const safeProfile: StudentProfileDetails = {
    passportNumber: String(rawProfile.passportNumber || ""),
    passportExpiry: String(rawProfile.passportExpiry || ""),
    dateOfBirth: String(rawProfile.dateOfBirth || ""),
    fatherName: String(rawProfile.fatherName || ""),
    motherName: String(rawProfile.motherName || ""),
    presentAddress: String(rawProfile.presentAddress || ""),
    permanentAddress: String(rawProfile.permanentAddress || ""),
    emergencyContact: String(rawProfile.emergencyContact || ""),
    documentsSubmitted: Array.isArray(rawProfile.documentsSubmitted) ? rawProfile.documentsSubmitted : [],
    notes: String(rawProfile.notes || ""),
    ...rawProfile,
  };

  const documentsChecklist =
    Array.isArray(src.documentsChecklist) && src.documentsChecklist.length > 0
      ? src.documentsChecklist
      : (Array.isArray(src.documents) && src.documents.length > 0 ? src.documents : DEFAULT_DOCUMENT_CHECKLIST);

  const activityLogs = Array.isArray(src.activityLogs)
    ? src.activityLogs
    : (Array.isArray(src.activityLog) ? src.activityLog : []);

  return {
    ...src,
    id: String(src.id || src.studentId || "EB-2026-001"),
    name: String(src.name || src.full_name || src.fullName || "Student"),
    email: String(src.email || ""),
    passwordConfigured: Boolean(src.passwordConfigured ?? src.passwordUpdatedAt ?? true),
    phone: String(src.phone || ""),
    status: String(src.status || "Active"),
    degreeLevel: src.degreeLevel === "Bachelor" ? "Bachelor" : "Master",
    targetYear: String(src.targetYear || "2026/2027"),
    ielts: safeIelts,
    academicBackground: safeAcademicBackground,
    financials: safeFinancials,
    paymentReceipts,
    applicationEmail: String(src.applicationEmail || ""),
    applicationEmailPassword: String(src.applicationEmailPassword || ""),
    selectedUniversities: Array.isArray(src.selectedUniversities) ? src.selectedUniversities : [],
    universityCredentials: Array.isArray(src.universityCredentials) ? src.universityCredentials : [],
    activityLogs,
    profile: safeProfile,
    cimeaRequest: safeCimeaRequest,
    documentsChecklist,
    visaChecklist: safeVisaChecklist,
    createdAt: String(src.createdAt || ""),
    updatedAt: String(src.updatedAt || ""),
  };
}

export interface CoAdminUser {
  id: string;
  name: string;
  email: string;
  password?: string;
  role: "Super Admin" | "Co-Admin" | "Senior Counselor" | "Visa Specialist";
  phone: string;
  status: "Active" | "Inactive";
  createdAt: string;
}

// Initial Seed Data (Authentic real-world Euro-Bangla paid student profiles)
const INITIAL_STUDENTS: PaidStudent[] = [
  {
    id: "EB-2026-001",
    name: "Tanvir Ahmed",
    email: "tanvir.student@eurobangla.com",
    passwordConfigured: true,
    phone: "+8801712345678",
    degreeLevel: "Master",
    targetYear: "2026/2027",
    academicBackground: {
      resultType: "BSc",
      resultGpa: "CGPA 3.35 / 4.00",
      passingYear: "2024",
      institution: "Ahsanullah University of Science & Technology (AUST)",
      ieltsOverall: "6.5",
      ieltsNblt: {
        listening: "6.5",
        reading: "6.5",
        writing: "6.0",
        speaking: "7.0",
      },
    },
    financials: {
      totalServiceFee: 50000,
      totalPaid: 35000,
      totalDue: 15000,
      currentDue: 10000,
      currency: "BDT",
      lastPaymentDate: "05 Nov 2026",
      paymentHistory: [
        {
          id: "pay-1",
          amount: 20000,
          date: "15 Sep 2026",
          method: "Bank Transfer (City Bank)",
          receiptNumber: "EB-REC-9012",
          notes: "Initial registration & profile assessment fee",
        },
        {
          id: "pay-2",
          amount: 15000,
          date: "05 Nov 2026",
          method: "bKash Merchant",
          receiptNumber: "EB-REC-9450",
          notes: "First application submission installment",
        },
      ],
    },
    applicationEmail: "tanvir.italy.applications@gmail.com",
    applicationEmailPassword: "",
    selectedUniversities: [
      { slug: "polimi", universityName: "Politecnico di Milano", subjectName: "MSc Computer Science and Engineering" },
      { slug: "padova", universityName: "University of Padua", subjectName: "MSc Artificial Intelligence for Science & Tech" },
      { slug: "pavia", universityName: "University of Pavia", subjectName: "MSc Computer Engineering" },
    ],
    universityCredentials: [
      {
        id: "cred-1",
        universityName: "Politecnico di Milano",
        universitySlug: "polimi",
        subjectName: "MSc Computer Science and Engineering",
        portalLink: "https://www.polimi.it/en/international-prospective-students",
        userId: "10984521",
        password: "",
        status: "Submitted",
        applicationFeeEur: 50,
        deadline: "01 Dec 2026",
        notes: "First Call submitted on 15 Oct. Application fee €50 paid with euro card.",
        updatedAt: "10 Nov 2026",
      },
      {
        id: "cred-2",
        universityName: "University of Padua",
        universitySlug: "padova",
        subjectName: "MSc Artificial Intelligence for Science & Tech",
        portalLink: "https://apply.unipd.it/",
        userId: "AP-892401",
        password: "",
        status: "Under Evaluation",
        applicationFeeEur: 30,
        deadline: "02 Feb 2027",
        notes: "Profile forwarded to academic department for curricular review.",
        updatedAt: "08 Nov 2026",
      },
      {
        id: "cred-3",
        universityName: "University of Pavia",
        universitySlug: "pavia",
        subjectName: "MSc Computer Engineering",
        portalLink: "https://apply.unipv.eu/",
        userId: "PV-554109",
        password: "",
        status: "Draft",
        applicationFeeEur: 35,
        deadline: "15 Jan 2027",
        notes: "Documents uploaded, pending final English transcript verification.",
        updatedAt: "02 Nov 2026",
      },
    ],
    activityLogs: [
      {
        id: "log-1",
        title: "Politecnico di Milano Application Dossier Submitted",
        description: "Official 1st Call application submitted with verified transcripts and CV. Fee €50 paid.",
        timestamp: "15 Oct 2026 · 14:30",
        category: "application",
      },
      {
        id: "log-2",
        title: "CIMEA Verification Dossier Registered",
        description: "Bachelor degree and transcript submitted on CIMEA DiploMe portal for Statement of Verification.",
        timestamp: "22 Oct 2026 · 11:15",
        category: "cimea",
      },
      {
        id: "log-3",
        title: "Padova Application Call Upload Complete",
        description: "All module descriptions and IELTS 6.5 TRF successfully loaded into apply.unipd.it.",
        timestamp: "04 Nov 2026 · 16:45",
        category: "application",
      },
      {
        id: "log-4",
        title: "Installment Payment Verified (BDT 15,000)",
        description: "Second installment credited to Euro-Bangla accounts. Receipt EB-REC-9450 generated.",
        timestamp: "05 Nov 2026 · 17:00",
        category: "financial",
      },
      {
        id: "log-5",
        title: "DSU Scholarship Document Checklist Issued",
        description: "Issued checklist for foreign family income certificate and property valuation for ISEE Parificato.",
        timestamp: "09 Nov 2026 · 10:20",
        category: "dsu",
      },
    ],
    profile: {
      passportNumber: "A04892150",
      passportExpiry: "18 Jun 2031",
      dateOfBirth: "14 Aug 2001",
      fatherName: "Md. Rafiqul Islam",
      motherName: "Nasima Begum",
      presentAddress: "House 42, Road 11, Sector 4, Uttara, Dhaka-1230",
      permanentAddress: "Vill: Kashipur, PO: Narail Sadar, Narail",
      emergencyContact: "+8801911223344 (Father)",
      documentsSubmitted: [
        "Passport Scan (Main Page)",
        "SSC Certificate & Marksheet",
        "HSC Certificate & Marksheet",
        "BSc Degree Certificate",
        "BSc Complete Academic Transcript",
        "IELTS Academic Official TRF (6.5)",
        "Curriculum Vitae (Europass Format)",
        "Statement of Purpose (SOP)",
        "Two Academic Recommendation Letters",
      ],
      notes: "Student is aiming for Lombardy / Veneto DSU scholarship. Bank statement preparation starts December 2026.",
    },
    cimeaRequest: {
      status: "Under Evaluation",
      serviceType: "normal",
      feeEur: 300,
      requestedAt: "22 Oct 2026",
      receiptNumber: "CIMEA-EUR-8841",
      notes: "BSc credentials uploaded to CIMEA DiploMe portal. Comparability statement expected by late November.",
    },
    savedExpenseBudget: {
      rentEur: 350,
      foodEur: 180,
      transportEur: 25,
      miscEur: 50,
      oneTimeVisaEur: 120,
      oneTimeFlightEur: 480,
      oneTimeCimeaEur: 300,
      oneTimeAttestationBdt: 18000,
      totalMonthlyEur: 605,
      totalOneTimeEur: 1050,
      updatedAt: "08 Nov 2026",
    },
    documentsChecklist: DEFAULT_DOCUMENT_CHECKLIST,
    createdAt: "10 Sep 2026",
    updatedAt: "10 Nov 2026",
  },
  {
    id: "EB-2026-002",
    name: "Sumaiya Jahan",
    email: "sumaiya.student@eurobangla.com",
    passwordConfigured: true,
    phone: "+8801822334455",
    degreeLevel: "Bachelor",
    targetYear: "2026/2027",
    academicBackground: {
      resultType: "HSC",
      resultGpa: "GPA 4.92 / 5.00 (Science)",
      passingYear: "2025",
      institution: "Viqarunnisa Noon School and College",
      ieltsOverall: "6.5",
      ieltsNblt: {
        listening: "7.0",
        reading: "6.5",
        writing: "6.0",
        speaking: "6.5",
      },
    },
    financials: {
      totalServiceFee: 50000,
      totalPaid: 25000,
      totalDue: 25000,
      currentDue: 15000,
      currency: "BDT",
      lastPaymentDate: "20 Oct 2026",
      paymentHistory: [
        {
          id: "pay-3",
          amount: 25000,
          date: "20 Oct 2026",
          method: "Bank Deposit (BRAC Bank)",
          receiptNumber: "EB-REC-9201",
          notes: "Initial admission and CEnT-S registration package",
        },
      ],
    },
    applicationEmail: "sumaiya.italy.admissions@gmail.com",
    applicationEmailPassword: "",
    selectedUniversities: [
      { slug: "bologna", universityName: "University of Bologna", subjectName: "BSc Genomics & Biotechnology" },
      { slug: "sapienza", universityName: "Sapienza University of Rome", subjectName: "BSc Applied Computer Science & AI" },
    ],
    universityCredentials: [
      {
        id: "cred-4",
        universityName: "University of Bologna",
        universitySlug: "bologna",
        subjectName: "BSc Genomics & Biotechnology",
        portalLink: "https://studenti.unibo.it/",
        userId: "sumaiya.jahan@studio.unibo.it",
        password: "",
        status: "Submitted",
        applicationFeeEur: 20,
        deadline: "15 Jan 2027",
        notes: "12-Year schooling verified with Education Board & Ministry apostille. TOLC scheduled.",
        updatedAt: "05 Nov 2026",
      },
      {
        id: "cred-5",
        universityName: "Sapienza University of Rome",
        universitySlug: "sapienza",
        subjectName: "BSc Applied Computer Science & AI",
        portalLink: "https://www.uniroma1.it/en/pagina-strutturale/international-students",
        userId: "2198034",
        password: "",
        status: "Draft",
        applicationFeeEur: 30,
        deadline: "28 Feb 2027",
        notes: "Pending official TOLC-I / CEnT-S test score report upload.",
        updatedAt: "08 Nov 2026",
      },
    ],
    activityLogs: [
      {
        id: "log-6",
        title: "HSC Board Attestation & Translation Complete",
        description: "HSC certificates translated into Italian and verified by Ministry of Foreign Affairs (MOFA).",
        timestamp: "25 Oct 2026 · 11:00",
        category: "cimea",
      },
      {
        id: "log-7",
        title: "CEnT-S At-Home Exam Slot Booked",
        description: "Booked CISIA CEnT-S Online @CASA test date for 10 Dec 2026. Safe Exam Browser audit complete.",
        timestamp: "02 Nov 2026 · 15:10",
        category: "application",
      },
    ],
    profile: {
      passportNumber: "A09124578",
      passportExpiry: "12 Mar 2033",
      dateOfBirth: "05 Dec 2006",
      fatherName: "Khandaker Anwar Hossain",
      motherName: "Farzana Parveen",
      presentAddress: "House 15, Road 7, Dhanmondi, Dhaka-1205",
      permanentAddress: "Dhanmondi, Dhaka",
      emergencyContact: "+8801711998877 (Father)",
      documentsSubmitted: [
        "Passport Scan",
        "SSC Certificate & Marksheet",
        "HSC Certificate & Marksheet",
        "IELTS Academic Official TRF (6.5)",
        "Birth Certificate (Attested)",
      ],
      notes: "Mandatory IELTS 6.0 is satisfied. Preparing for ER.GO (Bologna) regional scholarship.",
    },
    cimeaRequest: {
      status: "Not Requested",
      serviceType: "normal",
      feeEur: 300,
      notes: "CIMEA not yet initiated. Considering DoV through Dhaka Embassy.",
    },
    savedExpenseBudget: {
      rentEur: 320,
      foodEur: 160,
      transportEur: 22,
      miscEur: 45,
      oneTimeVisaEur: 120,
      oneTimeFlightEur: 460,
      oneTimeCimeaEur: 300,
      oneTimeAttestationBdt: 15000,
      totalMonthlyEur: 547,
      totalOneTimeEur: 1005,
      updatedAt: "02 Nov 2026",
    },
    documentsChecklist: DEFAULT_DOCUMENT_CHECKLIST.filter((d) => d.requiredFor !== "Master"),
    createdAt: "15 Oct 2026",
    updatedAt: "08 Nov 2026",
  },
];

const INITIAL_CO_ADMINS: CoAdminUser[] = [
  {
    id: "admin-1",
    name: "Md Saiful Islam",
    email: "admin@eurobangla.com",
    password: "",
    role: "Super Admin",
    phone: "+39 393 475 4740",
    status: "Active",
    createdAt: "01 Jan 2026",
  },
  {
    id: "admin-2",
    name: "Kazi Nabil",
    email: "nabil.counselor@eurobangla.com",
    password: "",
    role: "Senior Counselor",
    phone: "+880 1410-005623",
    status: "Active",
    createdAt: "15 Mar 2026",
  },
  {
    id: "admin-3",
    name: "Farhan Chowdhury",
    email: "farhan.visa@eurobangla.com",
    password: "",
    role: "Visa Specialist",
    phone: "+880 1711-223344",
    status: "Active",
    createdAt: "01 Jun 2026",
  },
];

const STORAGE_KEY_STUDENTS = "eb_paid_students_v1";
const STORAGE_KEY_COADMINS = "eb_co_admins_v1";
const STORAGE_KEY_STUDENT_SESSION = "eb_student_session";
const STORAGE_KEY_STAFF_SESSION = "eb_staff_session";

// Safe browser localStorage access
function safeGetItem(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSetItem(key: string, value: string): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key, value);
    window.dispatchEvent(new Event("eb_store_updated"));
  } catch (err) {
    console.error("Storage error:", err);
  }
}

// Data store API
export const StudentStore = {
  // Students
  getStudents(): PaidStudent[] {
    const raw = safeGetItem(STORAGE_KEY_STUDENTS);
    if (!raw) {
      if (typeof window !== "undefined") {
        safeSetItem(STORAGE_KEY_STUDENTS, JSON.stringify(INITIAL_STUDENTS));
      }
      return INITIAL_STUDENTS.map(normalizeStudentRecord);
    }
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.map(normalizeStudentRecord) : INITIAL_STUDENTS.map(normalizeStudentRecord);
    } catch {
      return INITIAL_STUDENTS.map(normalizeStudentRecord);
    }
  },

  getStudentById(id: string): PaidStudent | undefined {
    return this.getStudents().find((s) => s.id === id);
  },

  async syncWithServer(): Promise<void> {
    try {
      const res = await fetch("/api/portal/admin/students");
      if (res.ok) {
        const data = await res.json() as { ok: boolean; students?: PaidStudent[] };
        if (data.ok && Array.isArray(data.students) && data.students.length > 0) {
          safeSetItem(STORAGE_KEY_STUDENTS, JSON.stringify(data.students.map(normalizeStudentRecord)));
        }
      }
    } catch {
      // Fallback to cached state
    }
  },

  saveStudent(student: PaidStudent): void {
    const normalized = normalizeStudentRecord(student);
    const students = this.getStudents();
    const idx = students.findIndex((s) => s.id === normalized.id);
    normalized.updatedAt = new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
    if (idx >= 0) {
      students[idx] = normalized;
      fetch(`/api/portal/admin/students/${encodeURIComponent(normalized.id)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(normalized),
      }).catch(() => {});
    } else {
      students.unshift(normalized);
      fetch("/api/portal/admin/students", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(normalized),
      }).catch(() => {});
    }
    safeSetItem(STORAGE_KEY_STUDENTS, JSON.stringify(students));
  },

  async saveStudentSelf(student: PaidStudent): Promise<{ ok: boolean; student?: PaidStudent; error?: string }> {
    const normalized = normalizeStudentRecord(student);
    const students = this.getStudents();
    const idx = students.findIndex((s) => s.id === normalized.id);
    normalized.updatedAt = new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
    if (idx >= 0) {
      students[idx] = normalized;
    } else {
      students.unshift(normalized);
    }
    safeSetItem(STORAGE_KEY_STUDENTS, JSON.stringify(students));
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("eb_store_updated"));
    }

    try {
      const res = await fetch("/api/portal/student/update", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(normalized),
      });
      const data = await res.json() as { ok: boolean; student?: PaidStudent; error?: string };
      if (data.ok && data.student) {
        data.student = normalizeStudentRecord(data.student);
      }
      return data;
    } catch (err: any) {
      return { ok: false, error: err?.message || "Network error saving to portal" };
    }
  },

  deleteStudent(id: string): void {
    const students = this.getStudents().filter((s) => s.id !== id);
    fetch(`/api/portal/admin/students/${encodeURIComponent(id)}`, {
      method: "DELETE",
    }).catch(() => {});
    safeSetItem(STORAGE_KEY_STUDENTS, JSON.stringify(students));
  },

  // Co-Admins (D1-backed via /api/portal/admin/staff with localStorage reactive cache)
  getCoAdmins(): CoAdminUser[] {
    const raw = safeGetItem(STORAGE_KEY_COADMINS);
    if (!raw) {
      if (typeof window !== "undefined") {
        safeSetItem(STORAGE_KEY_COADMINS, JSON.stringify(INITIAL_CO_ADMINS));
      }
      return INITIAL_CO_ADMINS;
    }
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as CoAdminUser[]) : INITIAL_CO_ADMINS;
    } catch {
      return INITIAL_CO_ADMINS;
    }
  },

  async syncStaffFromServer(): Promise<CoAdminUser[]> {
    try {
      const res = await fetch("/api/portal/admin/staff", { credentials: "include" });
      if (res.ok) {
        const data = (await res.json()) as { ok: boolean; staff?: CoAdminUser[] };
        if (data.ok && Array.isArray(data.staff)) {
          safeSetItem(STORAGE_KEY_COADMINS, JSON.stringify(data.staff));
          return data.staff;
        }
      }
    } catch {
      // Fallback to cached state
    }
    return this.getCoAdmins();
  },

  async saveCoAdmin(admin: CoAdminUser, isNew = false): Promise<{ ok: boolean; staff?: CoAdminUser; error?: string }> {
    try {
      const url = isNew
        ? "/api/portal/admin/staff"
        : `/api/portal/admin/staff/${encodeURIComponent(admin.id)}`;
      const res = await fetch(url, {
        method: isNew ? "POST" : "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(admin),
      });
      const data = (await res.json()) as { ok: boolean; staff?: CoAdminUser; error?: string };
      if (data.ok) {
        await this.syncStaffFromServer();
      }
      return data;
    } catch (err: any) {
      return { ok: false, error: err?.message || "Network error saving staff account" };
    }
  },

  async deleteCoAdmin(id: string): Promise<{ ok: boolean; error?: string }> {
    try {
      const res = await fetch(`/api/portal/admin/staff/${encodeURIComponent(id)}`, {
        method: "DELETE",
        credentials: "include",
      });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (data.ok) {
        await this.syncStaffFromServer();
      }
      return data;
    } catch (err: any) {
      return { ok: false, error: err?.message || "Network error deleting staff account" };
    }
  },

  studentLogout(): void {
    if (typeof window === "undefined") return;
    localStorage.removeItem(STORAGE_KEY_STUDENT_SESSION);
    window.dispatchEvent(new Event("eb_store_updated"));
  },

  staffLogout(): void {
    if (typeof window === "undefined") return;
    localStorage.removeItem(STORAGE_KEY_STAFF_SESSION);
    window.dispatchEvent(new Event("eb_store_updated"));
  },
};
