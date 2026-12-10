import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect, useMemo, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { cmsConfigQuery, DEFAULT_CMS_CONFIG } from "@/lib/cms-store";
import {
  StudentStore,
  type PaidStudent,
  type UniversityApplicationCredential,
  type StudentActivityLog,
  type CimeaRequest,
  type SavedExpenseBudget,
  type StudentDocumentItem,
  DEFAULT_DOCUMENT_CHECKLIST,
  normalizeStudentRecord,
} from "@/lib/student-store";
import fallbackCalls from "@/data/calls.json";
import { CallCard } from "@/components/CallCard";
import { PageVideoHero } from "@/components/PageVideoHero";
import { SubjectDetailModal } from "@/components/SubjectDetailModal";
import { universities, bySlug } from "@/data/universities";
import {
  type CallRow,
  daysLeft,
  getCallStatusDetail,
  getLiveUniversityFee,
  sortCalls,
} from "@/lib/deadlines";
import { BRAND } from "@/data/brand";
import { Ambient3DBackdrop } from "@/components/motion";
import { ReadinessRing } from "@/components/engagement";
import {
  ShieldCheck,
  GraduationCap,
  Calendar,
  Coins,
  Wallet,
  CheckCircle2,
  Clock,
  ExternalLink,
  Copy,
  Check,
  Eye,
  EyeOff,
  User,
  Mail,
  Lock,
  Building2,
  FileText,
  AlertCircle,
  Sparkles,
  ArrowRight,
  Send,
  Plus,
  Trash2,
  Search,
  WhatsAppIcon,
  ChevronRight,
  CheckSquare,
} from "@/components/Icons";

export const Route = createFileRoute("/student")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Student Admission Portal – Euro-Bangla Study in Italy" },
      {
        name: "description",
        content:
          "Personalized Academic Luxury portal for enrolled students: track university applications, live fees, document readiness, CIMEA verification, DSU scholarships, and visa milestones.",
      },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: StudentPortalPage,
});

type TabType =
  | "overview"
  | "university-select"
  | "documents"
  | "deadlines"
  | "visa"
  | "credentials"
  | "profile"
  | "budget";

const CARD_SURFACE =
  "rounded-3xl border border-slate-200/80 bg-white shadow-[0_2px_12px_-4px_rgba(17,24,39,0.06)]";

const INPUT_CLASS =
  "w-full min-h-[44px] rounded-xl border border-slate-200 bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#111827] placeholder:text-slate-400 focus:border-[#D96B27] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#D96B27]/15 transition-colors";

function StudentPortalPage() {
  const { data: cmsData } = useQuery(cmsConfigQuery);
  const cms = cmsData ?? DEFAULT_CMS_CONFIG;
  const [noticeDismissed, setNoticeDismissed] = useState(false);
  const [student, setStudent] = useState<PaidStudent | null>(null);
  const [activeTab, setActiveTab] = useState<TabType>("overview");
  const [loading, setLoading] = useState(true);

  const [portalToast, setPortalToast] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (type: "success" | "error", message: string) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setPortalToast({ type, message });
    toastTimerRef.current = setTimeout(() => {
      setPortalToast(null);
    }, 4500);
  };

  const [liveCalls, setLiveCalls] = useState<CallRow[]>(fallbackCalls as CallRow[]);
  const [deadlinesFilter, setDeadlinesFilter] = useState<"all" | "open" | "urgent">("all");
  const [deadlineSearch, setDeadlineSearch] = useState("");

  useEffect(() => {
    fetch("/api/deadlines")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && data.ok && Array.isArray(data.calls) && data.calls.length > 0) {
          setLiveCalls(data.calls);
        }
      })
      .catch(() => {
        // Keep fallback calls
      });
  }, []);

  const [showGmailPass, setShowGmailPass] = useState(false);
  const [visiblePassMap, setVisiblePassMap] = useState<Record<string, boolean>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [selectedUniSlug, setSelectedUniSlug] = useState<string>("");
  const [selectedDegreeLevel, setSelectedDegreeLevel] = useState<"Bachelor" | "Master">("Master");
  const [selectedSubject, setSelectedSubject] = useState<string>("");
  const [customSubject, setCustomSubject] = useState<string>("");

  const [cimeaType, setCimeaType] = useState<"normal" | "urgent">("normal");
  const [cimeaSubmitting, setCimeaSubmitting] = useState(false);

  const [monthlyRent, setMonthlyRent] = useState<number>(350);
  const [monthlyFood, setMonthlyFood] = useState<number>(180);
  const [monthlyTransport, setMonthlyTransport] = useState<number>(25);
  const [monthlyMisc, setMonthlyMisc] = useState<number>(50);
  const [oneTimeVisa, setOneTimeVisa] = useState<number>(120);
  const [oneTimeFlight, setOneTimeFlight] = useState<number>(480);
  const [oneTimeCimea, setOneTimeCimea] = useState<number>(300);
  const [oneTimeAttestation, setOneTimeAttestation] = useState<number>(18000);

  const [aboutMeForm, setAboutMeForm] = useState({
    name: "",
    phone: "",
    degreeLevel: "Master" as "Bachelor" | "Master",
    targetYear: "2026/2027",
    resultType: "BSc" as "HSC" | "BSc" | "A-Levels" | "Diploma",
    resultGpa: "",
    passingYear: "",
    institution: "",
    ieltsOverall: "",
    ieltsListening: "",
    ieltsReading: "",
    ieltsWriting: "",
    ieltsSpeaking: "",
    applicationEmail: "",
    applicationEmailPassword: "",
    passportNumber: "",
    passportExpiry: "",
    dateOfBirth: "",
    fatherName: "",
    motherName: "",
    presentAddress: "",
    permanentAddress: "",
    emergencyContact: "",
    notes: "",
  });

  const [docUploadState, setDocUploadState] = useState<
    Record<
      string,
      { driveUrl?: string; notes?: string; fileName?: string; fileSize?: string; dataUrl?: string }
    >
  >({});

  const [currency, setCurrency] = useState<"BDT" | "EUR">("BDT");

  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("bKash / Nagad");
  const [paymentRef, setPaymentRef] = useState("");
  const [paymentNotes, setPaymentNotes] = useState("");

  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurPass, setShowCurPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfPass, setShowConfPass] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);

  const [visaNotesInput, setVisaNotesInput] = useState("");

  const [selectedModalSubject, setSelectedModalSubject] = useState<{
    name: string;
    level: string;
    unis: string[];
  } | null>(null);

  useEffect(() => {
    if (showPaymentModal || showPasswordModal || !!selectedModalSubject) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [showPaymentModal, showPasswordModal, selectedModalSubject]);

  const loadStudentSession = () => {
    fetch("/api/portal/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data || !data.ok || data.role !== "student") {
          setStudent(null);
          setLoading(false);
          return;
        }

        const s = normalizeStudentRecord({
          ...data.data,
          ...data.user,
        });

        setStudent(s);
        setSelectedDegreeLevel(s.degreeLevel || "Master");
        setVisaNotesInput(s.visaChecklist?.notes || "");
        setAboutMeForm({
          name: s.name || "",
          phone: s.phone || "",
          degreeLevel: s.degreeLevel || "Master",
          targetYear: s.targetYear || "2026/2027",
          resultType: s.academicBackground?.resultType || "BSc",
          resultGpa: s.academicBackground?.resultGpa || "",
          passingYear: s.academicBackground?.passingYear || "",
          institution: s.academicBackground?.institution || "",
          ieltsOverall: s.academicBackground?.ieltsOverall || s.ielts?.overall || "",
          ieltsListening: s.academicBackground?.ieltsNblt?.listening ?? s.ielts?.listening ?? "",
          ieltsReading: s.academicBackground?.ieltsNblt?.reading ?? s.ielts?.reading ?? "",
          ieltsWriting: s.academicBackground?.ieltsNblt?.writing ?? s.ielts?.writing ?? "",
          ieltsSpeaking: s.academicBackground?.ieltsNblt?.speaking ?? s.ielts?.speaking ?? "",
          applicationEmail: s.applicationEmail || "",
          applicationEmailPassword: s.applicationEmailPassword || "",
          passportNumber: s.profile?.passportNumber || "",
          passportExpiry: s.profile?.passportExpiry || "",
          dateOfBirth: s.profile?.dateOfBirth || "",
          fatherName: s.profile?.fatherName || "",
          motherName: s.profile?.motherName || "",
          presentAddress: s.profile?.presentAddress || "",
          permanentAddress: s.profile?.permanentAddress || "",
          emergencyContact: s.profile?.emergencyContact || "",
          notes: s.profile?.notes || "",
        });

        if (s.savedExpenseBudget) {
          setMonthlyRent(s.savedExpenseBudget.rentEur);
          setMonthlyFood(s.savedExpenseBudget.foodEur);
          setMonthlyTransport(s.savedExpenseBudget.transportEur);
          setMonthlyMisc(s.savedExpenseBudget.miscEur);
          setOneTimeVisa(s.savedExpenseBudget.oneTimeVisaEur);
          setOneTimeFlight(s.savedExpenseBudget.oneTimeFlightEur);
          setOneTimeCimea(s.savedExpenseBudget.oneTimeCimeaEur);
          setOneTimeAttestation(s.savedExpenseBudget.oneTimeAttestationBdt);
        }
        setLoading(false);
      })
      .catch(() => {
        setStudent(null);
        setLoading(false);
      });
  };

  useEffect(() => {
    loadStudentSession();
    const handleUpdate = () => loadStudentSession();
    window.addEventListener("eb_store_updated", handleUpdate);
    return () => window.removeEventListener("eb_store_updated", handleUpdate);
  }, []);

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const togglePassVisibility = (id: string) => {
    setVisiblePassMap((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/portal/logout", { method: "POST" });
    } catch {
      // Ignore
    }
    StudentStore.studentLogout();
    window.location.replace("/login");
  };

  const persistStudentUpdate = async (
    updated: PaidStudent,
    successMsg = "Saved to portal"
  ) => {
    const normalized = normalizeStudentRecord(updated);
    setStudent(normalized);
    try {
      const res = await StudentStore.saveStudentSelf(normalized);
      if (res.ok) {
        if (res.student) setStudent(normalizeStudentRecord(res.student));
        showToast("success", successMsg);
        return true;
      } else {
        showToast("error", res.error || "Could not save — please retry");
        return false;
      }
    } catch {
      showToast("error", "Network error saving to portal");
      return false;
    }
  };

  const activeUniversity = useMemo(() => {
    if (!selectedUniSlug) return null;
    return bySlug(selectedUniSlug) || null;
  }, [selectedUniSlug]);

  const availableSubjectsForSelectedUni = useMemo(() => {
    if (!activeUniversity) return [];
    if (selectedDegreeLevel === "Bachelor") {
      return activeUniversity.bachelors || [];
    }
    return activeUniversity.masters || [];
  }, [activeUniversity, selectedDegreeLevel]);

  const handleAddUniversityChoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!student || !activeUniversity) return;
    const finalSubject = (selectedSubject === "__custom__" ? customSubject : selectedSubject).trim();
    if (!finalSubject) {
      showToast("error", "Please select or enter a subject/programme name.");
      return;
    }

    const exists = (student.selectedUniversities || []).some(
      (u) =>
        u.slug === activeUniversity.slug &&
        u.subjectName.toLowerCase() === finalSubject.toLowerCase()
    );
    if (exists) {
      showToast("error", "This university and programme is already on your shortlist.");
      return;
    }

    const newChoice = {
      slug: activeUniversity.slug,
      universityName: activeUniversity.name,
      subjectName: finalSubject,
    };

    const newLog: StudentActivityLog = {
      id: `log-${Date.now()}`,
      title: `University Added: ${activeUniversity.name}`,
      description: `Selected programme: ${finalSubject}.`,
      timestamp: new Date().toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }),
      category: "application",
    };

    const credExists = (student.universityCredentials || []).some(
      (c) =>
        c.universitySlug === activeUniversity.slug &&
        c.subjectName.toLowerCase() === finalSubject.toLowerCase()
    );
    const newCreds: UniversityApplicationCredential[] = credExists
      ? student.universityCredentials
      : [
          ...(student.universityCredentials || []),
          {
            id: `cred-${Date.now()}`,
            universityName: activeUniversity.name,
            universitySlug: activeUniversity.slug,
            subjectName: finalSubject,
            portalLink: activeUniversity.website || "https://www.universitaly.it",
            userId: student.applicationEmail || student.email,
            password: "To be configured by counselor",
            status: "Submitted",
            notes: "Portal profile initiated by student choice.",
            updatedAt: new Date().toISOString(),
          },
        ];

    const updated: PaidStudent = {
      ...student,
      selectedUniversities: [...(student.selectedUniversities || []), newChoice],
      universityCredentials: newCreds,
      activityLogs: [newLog, ...(student.activityLogs || [])],
    };

    setSelectedSubject("");
    setCustomSubject("");
    await persistStudentUpdate(
      updated,
      `Added ${activeUniversity.name} (${finalSubject}) to your shortlist!`
    );
  };

  const handleRemoveUniversityChoice = async (slug: string, subjectName: string) => {
    if (!student) return;
    if (confirm(`Remove ${subjectName} from your shortlisted universities?`)) {
      const newLog: StudentActivityLog = {
        id: `log-${Date.now()}`,
        title: "University Programme Removed",
        description: `Removed programme ${subjectName} (${slug}).`,
        timestamp: new Date().toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }),
        category: "application",
      };

      const updated: PaidStudent = {
        ...student,
        selectedUniversities: (student.selectedUniversities || []).filter(
          (u) => !(u.slug === slug && u.subjectName.toLowerCase() === subjectName.toLowerCase())
        ),
        activityLogs: [newLog, ...(student.activityLogs || [])],
      };

      await persistStudentUpdate(updated, `Removed ${subjectName}`);
    }
  };

  const handleRequestCimea = async () => {
    if (!student) return;
    setCimeaSubmitting(true);
    const fee = cimeaType === "urgent" ? 400 : 300;
    const req: CimeaRequest = {
      status: "Payment Pending",
      serviceType: cimeaType,
      feeEur: fee,
      requestedAt: new Date().toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),
      notes: `Student requested ${cimeaType.toUpperCase()} processing (€${fee}). Please complete payment or submit receipt.`,
    };

    const newLog: StudentActivityLog = {
      id: `log-${Date.now()}`,
      title: `CIMEA ${cimeaType === "urgent" ? "Urgent Fast-Track" : "Normal"} Requested`,
      description: `Requested CIMEA Statement of Comparability (${cimeaType.toUpperCase()} - €${fee}). Status: Payment Pending.`,
      timestamp: new Date().toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }),
      category: "cimea",
    };

    const updated: PaidStudent = {
      ...student,
      cimeaRequest: req,
      activityLogs: [newLog, ...(student.activityLogs || [])],
    };

    await persistStudentUpdate(
      updated,
      `CIMEA ${cimeaType.toUpperCase()} request registered successfully.`
    );
    setCimeaSubmitting(false);
  };

  const handleSaveExpenseBudget = async () => {
    if (!student) return;
    const totalMonthly = monthlyRent + monthlyFood + monthlyTransport + monthlyMisc;
    const totalOneTime = oneTimeVisa + oneTimeFlight + oneTimeCimea;
    const budget: SavedExpenseBudget = {
      rentEur: monthlyRent,
      foodEur: monthlyFood,
      transportEur: monthlyTransport,
      miscEur: monthlyMisc,
      oneTimeVisaEur: oneTimeVisa,
      oneTimeFlightEur: oneTimeFlight,
      oneTimeCimeaEur: oneTimeCimea,
      oneTimeAttestationBdt: oneTimeAttestation,
      totalMonthlyEur: totalMonthly,
      totalOneTimeEur: totalOneTime,
      updatedAt: new Date().toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),
    };

    const newLog: StudentActivityLog = {
      id: `log-${Date.now()}`,
      title: "Living Expense Budget Saved",
      description: `Estimated monthly: €${totalMonthly}/mo, one-time: €${totalOneTime} + ৳${oneTimeAttestation.toLocaleString()}.`,
      timestamp: new Date().toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }),
      category: "financial",
    };

    const updated: PaidStudent = {
      ...student,
      savedExpenseBudget: budget,
      activityLogs: [newLog, ...(student.activityLogs || [])],
    };

    await persistStudentUpdate(updated, "Personal living budget saved to your profile!");
  };

  const handleSaveAboutMe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!student) return;

    const updated: PaidStudent = {
      ...student,
      name: aboutMeForm.name,
      phone: aboutMeForm.phone,
      degreeLevel: aboutMeForm.degreeLevel,
      targetYear: aboutMeForm.targetYear,
      ielts: {
        overall: aboutMeForm.ieltsOverall,
        listening: aboutMeForm.ieltsListening,
        reading: aboutMeForm.ieltsReading,
        writing: aboutMeForm.ieltsWriting,
        speaking: aboutMeForm.ieltsSpeaking,
      },
      academicBackground: {
        ...student.academicBackground,
        resultType: aboutMeForm.resultType,
        resultGpa: aboutMeForm.resultGpa,
        passingYear: aboutMeForm.passingYear,
        institution: aboutMeForm.institution,
        ieltsOverall: aboutMeForm.ieltsOverall,
        ieltsNblt: {
          listening: aboutMeForm.ieltsListening,
          reading: aboutMeForm.ieltsReading,
          writing: aboutMeForm.ieltsWriting,
          speaking: aboutMeForm.ieltsSpeaking,
        },
      },
      applicationEmail: aboutMeForm.applicationEmail,
      applicationEmailPassword: aboutMeForm.applicationEmailPassword,
      profile: {
        passportNumber: aboutMeForm.passportNumber,
        passportExpiry: aboutMeForm.passportExpiry,
        dateOfBirth: aboutMeForm.dateOfBirth,
        fatherName: aboutMeForm.fatherName,
        motherName: aboutMeForm.motherName,
        presentAddress: aboutMeForm.presentAddress,
        permanentAddress: aboutMeForm.permanentAddress,
        emergencyContact: aboutMeForm.emergencyContact,
        documentsSubmitted: student.profile?.documentsSubmitted || [],
        notes: aboutMeForm.notes,
      },
      activityLogs: [
        {
          id: `log-${Date.now()}`,
          title: "About Me & Credentials Updated",
          description:
            "Student updated personal profile, academic metrics, and dedicated application Gmail details.",
          timestamp: new Date().toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }),
          category: "system",
        },
        ...(student.activityLogs || []),
      ],
    };

    await persistStudentUpdate(updated, "Profile & application details saved successfully!");
  };

  const activeDocumentsList = useMemo(() => {
    if (!student) return DEFAULT_DOCUMENT_CHECKLIST;
    const baseList =
      student.documentsChecklist && student.documentsChecklist.length > 0
        ? student.documentsChecklist
        : DEFAULT_DOCUMENT_CHECKLIST;

    if (student.degreeLevel === "Bachelor") {
      return baseList.filter((d) => d.requiredFor !== "Master");
    }
    return baseList;
  }, [student]);

  const verifiedDocsCount = useMemo(() => {
    return activeDocumentsList.filter((d) => d.status === "Verified").length;
  }, [activeDocumentsList]);

  const submittedDocsCount = useMemo(() => {
    return activeDocumentsList.filter((d) => d.status === "Submitted" || d.status === "Verified")
      .length;
  }, [activeDocumentsList]);

  const handleFilePick = (docId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const sizeFormatted =
      file.size > 1024 * 1024
        ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
        : `${(file.size / 1024).toFixed(0)} KB`;

    if (file.size <= 300 * 1024) {
      const reader = new FileReader();
      reader.onload = () => {
        setDocUploadState((prev) => ({
          ...prev,
          [docId]: {
            ...prev[docId],
            fileName: file.name,
            fileSize: sizeFormatted,
            dataUrl: reader.result as string,
          },
        }));
      };
      reader.readAsDataURL(file);
    } else {
      setDocUploadState((prev) => ({
        ...prev,
        [docId]: {
          ...prev[docId],
          fileName: file.name,
          fileSize: sizeFormatted,
        },
      }));
    }
  };

  const handleSubmitDocument = async (docId: string) => {
    if (!student) return;
    const docState = docUploadState[docId] || {};
    const docMeta = activeDocumentsList.find((d) => d.id === docId);

    if (!docState.fileName && !docState.driveUrl) {
      showToast("error", "Select a file or provide a Google Drive link before submitting.");
      return;
    }

    const currentList =
      student.documentsChecklist && student.documentsChecklist.length > 0
        ? student.documentsChecklist
        : DEFAULT_DOCUMENT_CHECKLIST;

    const updatedList: StudentDocumentItem[] = currentList.map((item) => {
      if (item.id === docId) {
        const nextStatus: "Pending" | "Submitted" | "Verified" =
          item.status === "Verified" ? "Verified" : "Submitted";
        const updatedDoc: StudentDocumentItem = {
          ...item,
          status: nextStatus,
          fileName: docState.fileName || item.fileName || "document_uploaded.pdf",
          submittedAt: new Date().toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          }),
        };
        const fSize = docState.fileSize || item.fileSize;
        if (fSize) updatedDoc.fileSize = fSize;
        const dUrl = docState.dataUrl || item.dataUrl;
        if (dUrl) updatedDoc.dataUrl = dUrl;
        const drUrl = docState.driveUrl || item.driveUrl;
        if (drUrl) updatedDoc.driveUrl = drUrl;
        const nts = docState.notes || item.notes;
        if (nts) updatedDoc.notes = nts;
        return updatedDoc;
      }
      return item;
    });

    const newLog: StudentActivityLog = {
      id: `log-${Date.now()}`,
      title: `Document Submitted: ${docMeta?.title || "File"}`,
      description: `Submitted ${docState.fileName || "cloud document"}${docState.fileSize ? ` (${docState.fileSize})` : ""}. Notes: ${docState.notes || "None"}`,
      timestamp: new Date().toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }),
      category: "application",
    };

    const updated: PaidStudent = {
      ...student,
      documentsChecklist: updatedList,
      activityLogs: [newLog, ...(student.activityLogs || [])],
    };

    await persistStudentUpdate(
      updated,
      `Document "${docMeta?.title || "File"}" submitted for counselor verification!`
    );
  };

  const handleVisaChecklistToggle = async (
    key: "cimeaDov" | "universitaly" | "bankSolvency" | "vfsAppointment" | "dsuScholarship"
  ) => {
    if (!student) return;
    const current = student.visaChecklist || {};
    const updatedChecklist = {
      ...current,
      [key]: !current[key],
      updatedAt: new Date().toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),
    };

    const labels: Record<string, string> = {
      cimeaDov: "CIMEA / DOV Certificate",
      universitaly: "Universitaly Pre-enrollment",
      bankSolvency: "Bank Solvency & Statement (€6,000+)",
      vfsAppointment: "VFS Global Dhaka Visa Slot",
      dsuScholarship: "Regional DSU Scholarship",
    };

    const newLog: StudentActivityLog = {
      id: `log-${Date.now()}`,
      title: "Visa Checklist Updated",
      description: `Marked "${labels[key]}" as ${!current[key] ? "Completed" : "Pending"}.`,
      timestamp: new Date().toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }),
      category: "visa",
    };

    const updated: PaidStudent = {
      ...student,
      visaChecklist: updatedChecklist,
      activityLogs: [newLog, ...(student.activityLogs || [])],
    };

    await persistStudentUpdate(updated, "Visa & Scholarship checklist updated!");
  };

  const handleSaveVisaNotes = async () => {
    if (!student) return;
    const updatedChecklist = {
      ...(student.visaChecklist || {}),
      notes: visaNotesInput,
      updatedAt: new Date().toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),
    };

    const updated: PaidStudent = {
      ...student,
      visaChecklist: updatedChecklist,
    };

    await persistStudentUpdate(updated, "Visa preparation notes saved!");
  };

  const handleChangePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(false);

    if (!newPassword || newPassword.length < 8) {
      setPasswordError("New password must be at least 8 characters long.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("New passwords do not match.");
      return;
    }

    setPasswordLoading(true);
    try {
      const res = await fetch("/api/portal/student/change-password", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
      });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (data.ok) {
        setPasswordSuccess(true);
        showToast("success", "Portal password changed successfully! Synced to Admin Vault.");
        setTimeout(() => {
          setShowPasswordModal(false);
          setCurrentPassword("");
          setNewPassword("");
          setConfirmPassword("");
          setPasswordSuccess(false);
        }, 1500);
      } else {
        setPasswordError(data.error || "Failed to change password");
      }
    } catch {
      setPasswordError("Network error changing password. Please try again.");
    } finally {
      setPasswordLoading(false);
    }
  };

  const studentCalls = useMemo(() => {
    if (!student || !student.selectedUniversities || student.selectedUniversities.length === 0) {
      return [];
    }
    const selectedSlugs = new Set(student.selectedUniversities.map((u) => u.slug.toLowerCase()));
    const customRows: CallRow[] = (cms.customDeadlines || []).map((cd) => ({
      id: `cms-${cd.id}`,
      university_slug: cd.university.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      university_name: cd.university,
      call_name: cd.programme,
      level: cd.degreeLevel || "Master",
      open_date: null,
      close_date: cd.deadlineDate || null,
      deadline_str: cd.deadlineDate || null,
      fee: cd.applicationFee || null,
      certificate: null,
      portal_url: null,
      status: cd.status === "Closed" ? "closed" : cd.status === "Closing Soon" ? "soon" : "open",
      notes: [cd.intake, cd.region, cd.notes].filter(Boolean).join(" · ") || null,
    }));
    const all = [...customRows, ...(liveCalls || [])];
    return sortCalls(
      all.filter((c) => {
        const slug = (c.university_slug || "").toLowerCase();
        const name = (c.university_name || "").toLowerCase();
        return (
          selectedSlugs.has(slug) ||
          student.selectedUniversities.some(
            (su) =>
              su.universityName.toLowerCase() === name || slug.includes(su.slug.toLowerCase())
          )
        );
      })
    );
  }, [student, liveCalls, cms.customDeadlines]);

  const filteredStudentCalls = useMemo(() => {
    return studentCalls.filter((c) => {
      if (deadlineSearch) {
        const q = deadlineSearch.toLowerCase();
        const matchName = (c.university_name || "").toLowerCase().includes(q);
        const matchCall = (c.call_name || "").toLowerCase().includes(q);
        if (!matchName && !matchCall) return false;
      }

      if (deadlinesFilter === "all") return true;
      const status = getCallStatusDetail(c).official;
      if (deadlinesFilter === "open")
        return status === "open" || status === "soon" || status === "upcoming";
      if (deadlinesFilter === "urgent") {
        const dLeft = daysLeft(c.close_date);
        return dLeft !== null && dLeft >= 0 && dLeft <= 14;
      }
      return true;
    });
  }, [studentCalls, deadlinesFilter, deadlineSearch]);

  const nextUpcomingCall = useMemo(() => {
    const active = studentCalls.filter((c) => {
      const s = getCallStatusDetail(c).official;
      return s === "open" || s === "soon" || s === "upcoming";
    });
    return active[0] || studentCalls[0] || null;
  }, [studentCalls]);

  const formatMoney = (amountBdt: number) => {
    if (currency === "BDT") {
      return `৳${amountBdt.toLocaleString()}`;
    }
    const rate = cms.branding.eurToBdtRate || 135;
    return `€${Math.round(amountBdt / rate).toLocaleString()}`;
  };

  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!student) return;
    const num = parseInt(paymentAmount.replace(/[^0-9]/g, ""), 10) || 0;
    if (num <= 0) {
      showToast("error", "Please enter a valid payment amount.");
      return;
    }

    const newPayment = {
      id: `pay-${Date.now()}`,
      date: new Date().toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),
      amount: num,
      method: paymentMethod,
      reference: paymentRef || "N/A",
      receiptNumber: paymentRef || "N/A",
      note: paymentNotes || "Student payment installment receipt submission",
      notes: paymentNotes || "Student payment installment receipt submission",
      status: "Pending Verification" as const,
    };

    const newLog: StudentActivityLog = {
      id: `log-${Date.now()}`,
      title: `Payment Installment Submitted (৳${num.toLocaleString()})`,
      description: `Payment submitted via ${paymentMethod}. Transaction / Slip Ref: ${paymentRef || "N/A"}. Note: ${paymentNotes || "Awaiting counselor verification"}`,
      timestamp: new Date().toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }),
      category: "financial",
    };

    const updated: PaidStudent = {
      ...student,
      financials: {
        ...student.financials,
        paymentHistory: [newPayment, ...(student.financials?.paymentHistory || [])],
      },
      activityLogs: [newLog, ...(student.activityLogs || [])],
    };

    setShowPaymentModal(false);
    setPaymentAmount("");
    setPaymentRef("");
    setPaymentNotes("");
    await persistStudentUpdate(
      updated,
      "Payment installment receipt recorded! Awaiting counselor verification."
    );
  };

  // 6-Stage Application Progress Stepper
  const journeyStages = useMemo(() => {
    if (!student) return [];
    const profileDone = Boolean(
      student.name && student.academicBackground?.resultGpa && student.applicationEmail
    );
    const shortlistDone = (student.selectedUniversities?.length || 0) > 0;
    const docsCimeaDone =
      submittedDocsCount >= 3 &&
      Boolean(student.cimeaRequest && student.cimeaRequest.status !== "Not Requested");
    const universitalyDone = Boolean(student.visaChecklist?.universitaly);
    const dsuDone = Boolean(student.visaChecklist?.dsuScholarship);
    const visaDone = Boolean(student.visaChecklist?.vfsAppointment);

    return [
      {
        id: "profile",
        step: "01",
        label: "Profile",
        sub: profileDone ? "Verified" : "Complete bio",
        done: profileDone,
        tab: "profile" as TabType,
      },
      {
        id: "shortlist",
        step: "02",
        label: "Shortlist",
        sub: `${student.selectedUniversities?.length || 0} picked`,
        done: shortlistDone,
        tab: "university-select" as TabType,
      },
      {
        id: "docs-cimea",
        step: "03",
        label: "Docs & CIMEA",
        sub: `${verifiedDocsCount}/${activeDocumentsList.length} verified`,
        done: docsCimeaDone,
        tab: "documents" as TabType,
      },
      {
        id: "universitaly",
        step: "04",
        label: "Universitaly",
        sub: universitalyDone ? "Pre-enrolled" : "Pending",
        done: universitalyDone,
        tab: "visa" as TabType,
      },
      {
        id: "dsu",
        step: "05",
        label: "DSU Grant",
        sub: dsuDone ? "Submitted" : "Regional aid",
        done: dsuDone,
        tab: "visa" as TabType,
      },
      {
        id: "visa",
        step: "06",
        label: "Embassy Visa",
        sub: visaDone ? "Booked" : "VFS Dhaka",
        done: visaDone,
        tab: "visa" as TabType,
      },
    ];
  }, [student, submittedDocsCount, verifiedDocsCount, activeDocumentsList.length]);

  const completedStagesCount = useMemo(
    () => journeyStages.filter((s) => s.done).length,
    [journeyStages]
  );
  const progressPercentage = Math.round((completedStagesCount / 6) * 100);

  const nextActionItem = useMemo(() => {
    if (!student) return null;
    if (!student.academicBackground?.resultGpa || !student.applicationEmail) {
      return {
        title: "Complete your Academic Profile & Application Gmail",
        description:
          "Add your GPA, IELTS NBLT breakdown, and dedicated application Gmail so counselors can submit calls.",
        cta: "Open Profile & Gmail",
        tab: "profile" as TabType,
      };
    }
    if ((student.selectedUniversities?.length || 0) === 0) {
      return {
        title: "Shortlist your Target Italian Universities",
        description:
          "Select 3–6 Bachelor or Master programmes across Italy to track live deadlines and fees.",
        cta: "Add Universities",
        tab: "university-select" as TabType,
      };
    }
    if (submittedDocsCount < 4) {
      return {
        title: "Upload Required Documents to the Vault",
        description:
          "Upload your Passport, Transcripts, IELTS (6.0+ Visa rule), and MOI for counselor verification.",
        cta: "Upload Documents",
        tab: "documents" as TabType,
      };
    }
    if (!student.cimeaRequest || student.cimeaRequest.status === "Not Requested") {
      return {
        title: "Initiate CIMEA Statement of Comparability",
        description:
          "Request Normal (€300) or Urgent (€400) CIMEA verification ahead of Universitaly pre-enrollment.",
        cta: "Manage CIMEA & Visa",
        tab: "visa" as TabType,
      };
    }
    return {
      title: "Track Live Calls & Universitaly Pre-Enrollment",
      description:
        "Review your matched application deadlines, portal credentials, and VFS Dhaka visa checklist.",
      cta: "View Live Deadlines",
      tab: "deadlines" as TabType,
    };
  }, [student, submittedDocsCount]);

  const activeTabItems: Array<{ id: TabType; label: string; count?: number }> = [
    { id: "overview", label: "Overview" },
    {
      id: "university-select",
      label: "Applications & Shortlist",
      count: student?.selectedUniversities?.length || 0,
    },
    {
      id: "documents",
      label: "Document Vault",
      count: activeDocumentsList.length,
    },
    {
      id: "deadlines",
      label: "Live Deadlines",
      count: studentCalls.length,
    },
    { id: "visa", label: "CIMEA & Visa" },
    {
      id: "credentials",
      label: "Portal Vault",
      count: student?.universityCredentials?.length || 0,
    },
    { id: "profile", label: "Profile & Gmail" },
    { id: "budget", label: "Budget & Logs" },
  ];

  const consultantWaBase = student?.assignedConsultantPhone
    ? `https://wa.me/${student.assignedConsultantPhone.replace(/[^0-9]/g, "")}`
    : BRAND.whatsappUrl;

  const whatsappPrefill = student
    ? `${consultantWaBase}?text=${encodeURIComponent(
        `Hi ${student.assignedConsultantName || "Euro-Bangla Admissions Desk"}, I am ${student.name} (ID: ${student.id}, Progress: ${progressPercentage}%). I need guidance with my Italy 2026/27 application.`
      )}`
    : BRAND.whatsappUrl;

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center px-4">
        <div className={`${CARD_SURFACE} px-8 py-10 text-center max-w-sm w-full`}>
          <div className="h-10 w-10 border-[3px] border-[#D96B27] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="mt-4 text-sm font-semibold text-[#111827]">
            Loading your Academic Workspace...
          </p>
          <p className="mt-1 text-xs text-slate-500">Syncing live calls, documents & portal state</p>
        </div>
      </div>
    );
  }

  // Polished Unauthenticated / Login Gate
  if (!student) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] text-[#111827]">
        <PageVideoHero
          routePath="/student"
          compact
          headingAs="h1"
          eyebrowOverride="Applicant Workspace · AY 2026/27"
          titleOverride="Euro-Bangla Student Portal"
          subtitleOverride="Sign in to access your university shortlist, verified document vault, CIMEA tracker, and visa milestones."
        />
        <div className="mx-auto max-w-lg px-4 py-12 sm:py-16">
          <div className={`${CARD_SURFACE} p-7 sm:p-10 text-center`}>
            <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#D96B27]/10 text-[#D96B27]">
              <Lock className="h-7 w-7" />
            </div>
            <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-600">
              Enrolled Applicant Access
            </span>
            <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-[#111827]">
              Sign in to Your Workspace
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Your admissions dossier, verified documents, CIMEA status, and portal credentials are
              protected. Sign in with your student email and password to continue.
            </p>
            <div className="mt-7 flex flex-col sm:flex-row gap-3">
              <Link
                to="/login"
                className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-2xl bg-[#111827] px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-slate-800 transition-colors"
              >
                Sign In to Student Portal
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/consultation"
                className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-[#111827] hover:bg-slate-50 transition-colors"
              >
                Book Consultation
              </Link>
            </div>
            <p className="mt-5 text-xs text-slate-500">
              Need login credentials? Contact Admissions Desk on{" "}
              <a
                href={BRAND.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#10B981] hover:underline"
              >
                WhatsApp ({BRAND.whatsapp})
              </a>
            </p>
          </div>
        </div>
      </div>
    );
  }

  const firstName = (student.name || "Scholar").trim().split(/\s+/)[0];
  const nextCallDetail = nextUpcomingCall ? getCallStatusDetail(nextUpcomingCall) : null;
  const nextCallDays = nextUpcomingCall ? daysLeft(nextUpcomingCall.close_date) : null;

  return (
    <div className="relative min-h-screen bg-[#FAF9F6] text-[#111827] overflow-x-hidden pb-28">
      <Ambient3DBackdrop variant="warm" className="-z-10" />
      {/* Non-blocking Toast */}
      {portalToast && (
        <div
          role="status"
          className={`fixed bottom-5 right-4 left-4 sm:left-auto sm:max-w-sm z-50 flex items-center gap-3 rounded-2xl border px-4 py-3.5 text-sm font-semibold shadow-lg transition-all ${
            portalToast.type === "success"
              ? "border-[#10B981]/30 bg-white text-[#111827]"
              : "border-rose-300 bg-white text-rose-800"
          }`}
        >
          <span
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
              portalToast.type === "success"
                ? "bg-[#10B981]/15 text-[#10B981]"
                : "bg-rose-100 text-rose-600"
            }`}
          >
            {portalToast.type === "success" ? (
              <CheckCircle2 className="h-4 w-4" />
            ) : (
              <AlertCircle className="h-4 w-4" />
            )}
          </span>
          <span className="min-w-0 flex-1 leading-snug">{portalToast.message}</span>
        </div>
      )}

      {/* Compact Live Video Header */}
      <PageVideoHero
        routePath="/student"
        compact
        headingAs="h1"
        eyebrowOverride={`Applicant Workspace · AY ${student.targetYear || "2026/27"}`}
        titleOverride={`Welcome back, ${firstName}`}
        subtitleOverride={`ID ${student.id} · ${student.degreeLevel} Track · ${student.selectedUniversities?.length || 0} Shortlisted Programmes`}
      >
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3.5 py-1 text-xs font-bold text-white backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            AY {student.targetYear || "2026/27"} Intake
          </span>
          <button
            type="button"
            onClick={() => setCurrency((c) => (c === "BDT" ? "EUR" : "BDT"))}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3.5 py-1 text-xs font-semibold text-white hover:bg-white/25 transition-colors backdrop-blur-md"
          >
            <Coins className="h-3.5 w-3.5" />
            Currency: {currency}
          </button>
          <button
            type="button"
            onClick={() => setShowPasswordModal(true)}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3.5 py-1 text-xs font-semibold text-white hover:bg-white/25 transition-colors backdrop-blur-md"
          >
            <Lock className="h-3.5 w-3.5" />
            Password
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-white/25 bg-slate-900/60 px-3.5 py-1 text-xs font-semibold text-white hover:bg-slate-900/80 transition-colors backdrop-blur-md"
          >
            Sign Out
          </button>
        </div>
      </PageVideoHero>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        {/* Admin Portal Notice Banner */}
        {cms.studentPortalNotice?.enabled && cms.studentPortalNotice?.message && !noticeDismissed && (
          <div className="flex items-start justify-between gap-3 rounded-2xl border border-[#D96B27]/25 bg-[#D96B27]/[0.07] px-4 py-3.5 text-sm text-[#111827]">
            <div className="flex items-start gap-2.5 min-w-0">
              <AlertCircle className="h-4 w-4 text-[#D96B27] shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                <span className="font-bold text-[#D96B27]">
                  {cms.studentPortalNotice.title || "Counselor Notice"}:{" "}
                </span>
                {cms.studentPortalNotice.message}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setNoticeDismissed(true)}
              className="shrink-0 rounded-lg px-2 py-1 text-xs font-semibold text-slate-500 hover:bg-white/70 hover:text-[#111827]"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* 6-Stage Application Progress Stepper */}
        <section className={`${CARD_SURFACE} p-4 sm:p-6`}>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#D96B27]">
                Admission Roadmap
              </p>
              <h2 className="text-base sm:text-lg font-extrabold tracking-tight text-[#111827]">
                6-Stage Italy 2026/27 Progress
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold tabular-nums text-slate-600">
                {completedStagesCount} / 6 stages complete
              </span>
              <span className="inline-flex items-center rounded-full bg-[#10B981]/10 px-2.5 py-1 text-xs font-extrabold tabular-nums text-[#10B981]">
                {progressPercentage}%
              </span>
            </div>
          </div>

          {/* Mobile compact progress bar */}
          <div className="md:hidden mb-3">
            <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#D96B27] to-[#10B981] transition-all duration-500"
                style={{ width: `${Math.max(8, progressPercentage)}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
            {journeyStages.map((stage) => (
              <button
                key={stage.id}
                type="button"
                onClick={() => setActiveTab(stage.tab)}
                className={`group min-h-[44px] text-left rounded-2xl border p-3 transition-all hover:-translate-y-0.5 ${
                  stage.done
                    ? "border-[#10B981]/30 bg-[#10B981]/[0.05]"
                    : "border-slate-200 bg-[#FAF9F6] hover:border-[#D96B27]/40 hover:bg-white"
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span
                    className={`text-[11px] font-extrabold tabular-nums ${
                      stage.done ? "text-[#10B981]" : "text-slate-400"
                    }`}
                  >
                    {stage.step}
                  </span>
                  {stage.done ? (
                    <CheckCircle2 className="h-4 w-4 text-[#10B981] shrink-0" />
                  ) : (
                    <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  )}
                </div>
                <p className="mt-1.5 text-xs font-bold text-[#111827] truncate">{stage.label}</p>
                <p className="text-[11px] text-slate-500 truncate">{stage.sub}</p>
              </button>
            ))}
          </div>
        </section>

        {/* Overview KPI Strip (2x2 mobile, 4-col desktop) */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <button
            type="button"
            onClick={() => setActiveTab("university-select")}
            className={`${CARD_SURFACE} p-4 sm:p-5 text-left transition-transform hover:-translate-y-0.5`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Applications
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#D96B27]/10 text-[#D96B27]">
                <GraduationCap className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2.5 text-2xl sm:text-3xl font-extrabold tabular-nums text-[#111827]">
              {student.selectedUniversities?.length || 0}
            </p>
            <p className="mt-1 text-xs text-slate-500 truncate">
              {student.universityCredentials?.length || 0} portal records active
            </p>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("documents")}
            className={`${CARD_SURFACE} p-4 sm:p-5 text-left transition-transform hover:-translate-y-0.5`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Doc Readiness
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#10B981]/10 text-[#10B981]">
                <FileText className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2.5 text-2xl sm:text-3xl font-extrabold tabular-nums text-[#111827]">
              {verifiedDocsCount}
              <span className="text-base font-bold text-slate-400">
                /{activeDocumentsList.length}
              </span>
            </p>
            <p className="mt-1 text-xs text-slate-500 truncate">
              {submittedDocsCount} submitted · Verified
            </p>
          </button>

          <Link
            to="/cents-seat-tracker"
            className={`${CARD_SURFACE} p-4 sm:p-5 text-left transition-transform hover:-translate-y-0.5 block`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                CEnT-S Seats
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-[#10B981]">
                <ShieldCheck className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2.5 text-lg sm:text-xl font-extrabold text-[#111827] truncate">
              Live Tracker
            </p>
            <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-[#D96B27]">
              Check @CASA seats <ChevronRight className="h-3.5 w-3.5" />
            </p>
          </Link>

          <button
            type="button"
            onClick={() => setActiveTab("deadlines")}
            className={`${CARD_SURFACE} p-4 sm:p-5 text-left transition-transform hover:-translate-y-0.5`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Next Deadline
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-[#D96B27]">
                <Calendar className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2.5 text-lg sm:text-xl font-extrabold tabular-nums text-[#111827] truncate">
              {nextCallDays !== null && nextCallDays >= 0
                ? `${nextCallDays}d left`
                : nextCallDetail
                  ? nextCallDetail.official.toUpperCase()
                  : "Add Unis"}
            </p>
            <p className="mt-1 text-xs text-slate-500 truncate">
              {nextUpcomingCall?.university_name || "Shortlist to track calls"}
            </p>
          </button>
        </section>

        {/* Horizontal Scrollable Tab Bar */}
        <nav
          aria-label="Student Portal Sections"
          className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar"
        >
          {activeTabItems.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[44px] shrink-0 inline-flex items-center gap-2 rounded-2xl px-4 py-2 text-xs sm:text-sm font-bold transition-all ${
                  isActive
                    ? "bg-[#111827] text-white shadow-sm"
                    : "border border-slate-200/80 bg-white text-slate-600 hover:border-slate-300 hover:text-[#111827]"
                }`}
              >
                <span>{tab.label}</span>
                {typeof tab.count === "number" && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] tabular-nums ${
                      isActive ? "bg-white/15 text-white" : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* TAB 1: OVERVIEW */}
        {activeTab === "overview" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6 min-w-0">
              {/* Priority Action Card */}
              {nextActionItem && (
                <div className="rounded-3xl border border-[#D96B27]/25 bg-gradient-to-br from-white to-[#D96B27]/[0.05] p-5 sm:p-6 shadow-[0_2px_12px_-4px_rgba(17,24,39,0.06)]">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="min-w-0">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D96B27]/10 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#D96B27]">
                        <Sparkles className="h-3 w-3" />
                        Recommended Next Step
                      </span>
                      <h3 className="mt-2.5 text-lg sm:text-xl font-extrabold text-[#111827]">
                        {nextActionItem.title}
                      </h3>
                      <p className="mt-1 text-sm text-slate-600 leading-relaxed">
                        {student.nextStepMessage || nextActionItem.description}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab(nextActionItem.tab)}
                      className="min-h-[44px] shrink-0 inline-flex items-center justify-center gap-2 rounded-2xl bg-[#D96B27] px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[#c25b1d] transition-colors"
                    >
                      {nextActionItem.cta}
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* Financial Summary & Installments */}
              <div className={`${CARD_SURFACE} p-5 sm:p-6`}>
                <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                  <div>
                    <h3 className="text-lg font-extrabold text-[#111827]">
                      Consultancy & Service Ledger
                    </h3>
                    <p className="text-xs text-slate-500">
                      Track your paid installments, balance due, and submit receipts
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowPaymentModal(true)}
                    className="min-h-[44px] inline-flex items-center gap-2 rounded-2xl bg-[#111827] px-4 py-2 text-xs sm:text-sm font-bold text-white hover:bg-slate-800 transition-colors"
                  >
                    <Plus className="h-4 w-4" />
                    Submit Payment Receipt
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
                  <div className="rounded-2xl border border-slate-200/80 bg-[#FAF9F6] p-4">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Total Package
                    </p>
                    <p className="mt-1.5 text-xl font-extrabold tabular-nums text-[#111827]">
                      {formatMoney(student.financials?.totalServiceFee || 0)}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-[#10B981]/25 bg-[#10B981]/[0.05] p-4">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#10B981]">
                      Total Paid
                    </p>
                    <p className="mt-1.5 text-xl font-extrabold tabular-nums text-[#10B981]">
                      {formatMoney(student.financials?.totalPaid || 0)}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-[#D96B27]/25 bg-[#D96B27]/[0.05] p-4">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#D96B27]">
                      Remaining Due
                    </p>
                    <p className="mt-1.5 text-xl font-extrabold tabular-nums text-[#D96B27]">
                      {formatMoney(
                        student.financials?.totalDue ??
                          Math.max(
                            0,
                            (student.financials?.totalServiceFee || 0) -
                              (student.financials?.totalPaid || 0)
                          )
                      )}
                    </p>
                  </div>
                </div>

                {(student.financials?.paymentHistory || []).length > 0 ? (
                  <div className="space-y-2.5">
                    {student.financials.paymentHistory.slice(0, 5).map((p) => (
                      <div
                        key={p.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-100 bg-[#FAF9F6] px-4 py-3 text-sm"
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-[#111827] tabular-nums">
                            {formatMoney(p.amount)} · {p.method}
                          </p>
                          <p className="text-xs text-slate-500 truncate">
                            {p.date} · Ref: {p.reference || p.receiptNumber || "N/A"}
                          </p>
                        </div>
                        <span
                          className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                            p.status === "Verified"
                              ? "bg-[#10B981]/15 text-[#10B981]"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {p.status || "Verified"}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">No payment receipts logged yet.</p>
                )}
              </div>
            </div>

            {/* Right Sidebar: Counselor Updates & Quick Actions */}
            <aside className="space-y-6 min-w-0">
              <ReadinessRing
                percentage={progressPercentage}
                label="2026/27 Admission Readiness"
                sublabel={`${completedStagesCount} of 6 roadmap milestones completed`}
              />
              <div className={`${CARD_SURFACE} p-5 sm:p-6`}>
                <h3 className="text-base font-extrabold text-[#111827]">
                  Counselor Desk & Quick Actions
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Direct admissions support for {student.targetYear || "2026/27"}
                </p>

                <div className="mt-4 space-y-2.5">
                  <a
                    href={whatsappPrefill}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#10B981] px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-600 transition-colors"
                  >
                    <WhatsAppIcon className="h-4 w-4" />
                    {student.assignedConsultantName
                      ? `WhatsApp ${student.assignedConsultantName}`
                      : `WhatsApp Helpline (${BRAND.whatsapp})`}
                  </a>
                  <Link
                    to="/consultation"
                    className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-[#111827] hover:bg-slate-50 transition-colors"
                  >
                    <Calendar className="h-4 w-4 text-[#D96B27]" />
                    Book 1-on-1 Consultation
                  </Link>
                  <Link
                    to="/cents-seat-tracker"
                    className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-[#FAF9F6] px-4 py-2.5 text-sm font-semibold text-[#111827] hover:bg-slate-100 transition-colors"
                  >
                    <ShieldCheck className="h-4 w-4 text-[#10B981]" />
                    CEnT-S @CASA Seat Alerts
                  </Link>
                </div>

                {student.profile?.notes && (
                  <div className="mt-4 rounded-2xl border border-slate-200/80 bg-[#FAF9F6] p-3.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Counselor Note
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-700">
                      {student.profile.notes}
                    </p>
                  </div>
                )}
              </div>

              {/* Recent Activity */}
              <div className={`${CARD_SURFACE} p-5 sm:p-6`}>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-base font-extrabold text-[#111827]">Recent Updates</h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab("budget")}
                    className="text-xs font-bold text-[#D96B27] hover:underline"
                  >
                    View all
                  </button>
                </div>
                <div className="space-y-3">
                  {(student.activityLogs || []).slice(0, 4).map((log) => (
                    <div
                      key={log.id}
                      className="border-l-2 border-[#D96B27]/40 pl-3 py-0.5 text-xs"
                    >
                      <p className="font-bold text-[#111827]">{log.title}</p>
                      <p className="text-slate-600 line-clamp-2 mt-0.5">{log.description}</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">{log.timestamp}</p>
                    </div>
                  ))}
                  {(student.activityLogs || []).length === 0 && (
                    <p className="text-xs text-slate-500">No activity recorded yet.</p>
                  )}
                </div>
              </div>
            </aside>
          </div>
        )}

        {/* TAB 2: MY APPLICATIONS & SHORTLIST */}
        {activeTab === "university-select" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg sm:text-xl font-extrabold text-[#111827]">
                    My Applications & Shortlist
                  </h2>
                  <p className="text-xs text-slate-500">
                    Fees and call statuses sync live with /deadlines
                  </p>
                </div>
                <span className="rounded-full bg-white border border-slate-200 px-3 py-1 text-xs font-bold tabular-nums text-[#111827]">
                  {student.selectedUniversities?.length || 0} Shortlisted
                </span>
              </div>

              {(student.selectedUniversities || []).length === 0 ? (
                <div className={`${CARD_SURFACE} p-8 text-center`}>
                  <Building2 className="h-9 w-9 text-slate-300 mx-auto" />
                  <p className="mt-3 text-sm font-bold text-[#111827]">
                    No universities shortlisted yet
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Use the selector panel to add your target Italian Bachelor or Master programmes.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {(student.selectedUniversities || []).map((choice) => {
                    const uniData = bySlug(choice.slug);
                    const liveFee = getLiveUniversityFee(
                      choice.slug,
                      uniData?.fee ?? "Check call",
                      liveCalls
                    ).label;
                    const matchedCalls = studentCalls.filter(
                      (c) =>
                        (c.university_slug || "").toLowerCase() === choice.slug.toLowerCase()
                    );
                    const topCall = matchedCalls[0];
                    const statusInfo = topCall ? getCallStatusDetail(topCall) : null;
                    const statusLabel =
                      statusInfo?.official === "open"
                        ? "Open"
                        : statusInfo?.official === "soon"
                          ? "Closing Soon"
                          : statusInfo?.official === "upcoming"
                            ? "Upcoming"
                            : statusInfo?.official === "closed"
                              ? "Closed"
                              : null;
                    const cred = (student.universityCredentials || []).find(
                      (cr) =>
                        cr.universitySlug === choice.slug &&
                        cr.subjectName.toLowerCase() === choice.subjectName.toLowerCase()
                    );

                    return (
                      <div
                        key={`${choice.slug}-${choice.subjectName}`}
                        className={`${CARD_SURFACE} p-5 flex flex-col justify-between gap-4 transition-transform hover:-translate-y-0.5`}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <span className="inline-flex items-center rounded-full bg-[#FAF9F6] border border-slate-200 px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
                              {uniData?.city || "Italy"} · Fee:{" "}
                              <span className="ml-1 text-[#D96B27] tabular-nums">{liveFee}</span>
                            </span>
                            {statusInfo && statusLabel && (
                              <span
                                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                  statusInfo.official === "open" || statusInfo.official === "soon"
                                    ? "bg-[#10B981]/15 text-[#10B981]"
                                    : "bg-slate-100 text-slate-600"
                                }`}
                              >
                                {statusLabel}
                              </span>
                            )}
                          </div>

                          <h3 className="mt-3 text-base font-extrabold text-[#111827] leading-snug">
                            {choice.universityName}
                          </h3>
                          <p className="mt-1 text-sm font-medium text-slate-600">
                            {choice.subjectName}
                          </p>
                          {cred && (
                            <p className="mt-2 text-xs text-slate-500">
                              Portal Status:{" "}
                              <span className="font-bold text-[#111827]">{cred.status}</span>
                            </p>
                          )}
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100">
                          <Link
                            to="/blog/$slug"
                            params={{ slug: choice.slug }}
                            className="min-h-[44px] inline-flex items-center gap-1.5 text-xs font-bold text-[#D96B27] hover:underline"
                          >
                            University Dossier
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Link>
                          <button
                            type="button"
                            onClick={() =>
                              handleRemoveUniversityChoice(choice.slug, choice.subjectName)
                            }
                            className="min-h-[44px] inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Remove
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Add University Form */}
            <form onSubmit={handleAddUniversityChoice} className={`${CARD_SURFACE} p-5 sm:p-6 h-fit space-y-4`}>
              <div>
                <h3 className="text-base font-extrabold text-[#111827]">Add to Shortlist</h3>
                <p className="text-xs text-slate-500">
                  Choose a university and English-taught programme
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Degree Level
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(["Bachelor", "Master"] as const).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => {
                        setSelectedDegreeLevel(lvl);
                        setSelectedSubject("");
                      }}
                      className={`min-h-[44px] rounded-xl text-xs font-bold border transition-colors ${
                        selectedDegreeLevel === lvl
                          ? "border-[#111827] bg-[#111827] text-white"
                          : "border-slate-200 bg-[#FAF9F6] text-slate-600 hover:bg-white"
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Italian University
                </label>
                <select
                  value={selectedUniSlug}
                  onChange={(e) => {
                    setSelectedUniSlug(e.target.value);
                    setSelectedSubject("");
                  }}
                  className={INPUT_CLASS}
                  required
                >
                  <option value="">Select university...</option>
                  {universities.map((u) => (
                    <option key={u.slug} value={u.slug}>
                      {u.name} ({u.city})
                    </option>
                  ))}
                </select>
              </div>

              {activeUniversity && (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-slate-700">Programme</label>
                    <span className="text-[11px] font-semibold text-[#D96B27]">
                      Live Fee:{" "}
                      {
                        getLiveUniversityFee(
                          activeUniversity.slug,
                          activeUniversity.fee,
                          liveCalls
                        ).label
                      }
                    </span>
                  </div>
                  <select
                    value={selectedSubject}
                    onChange={(e) => setSelectedSubject(e.target.value)}
                    className={INPUT_CLASS}
                    required
                  >
                    <option value="">Select programme...</option>
                    {availableSubjectsForSelectedUni.map((subj) => (
                      <option key={subj} value={subj}>
                        {subj}
                      </option>
                    ))}
                    <option value="__custom__">+ Enter custom programme name</option>
                  </select>
                </div>
              )}

              {selectedSubject === "__custom__" && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Custom Programme Name
                  </label>
                  <input
                    type="text"
                    value={customSubject}
                    onChange={(e) => setCustomSubject(e.target.value)}
                    placeholder="e.g. MSc Data Science & AI"
                    className={INPUT_CLASS}
                    required
                  />
                </div>
              )}

              {selectedSubject && selectedSubject !== "__custom__" && activeUniversity && (
                <button
                  type="button"
                  onClick={() =>
                    setSelectedModalSubject({
                      name: selectedSubject,
                      level: selectedDegreeLevel,
                      unis: [activeUniversity.slug],
                    })
                  }
                  className="text-xs font-bold text-[#D96B27] hover:underline"
                >
                  Inspect programme details
                </button>
              )}

              <button
                type="submit"
                disabled={!selectedUniSlug}
                className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#D96B27] px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[#c25b1d] disabled:opacity-50 transition-colors"
              >
                <Plus className="h-4 w-4" />
                Add to My Shortlist
              </button>
            </form>
          </div>
        )}

        {/* TAB 3: DOCUMENT VAULT & CHECKLIST */}
        {activeTab === "documents" && (
          <div className="space-y-4">
            <div className={`${CARD_SURFACE} p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4`}>
              <div>
                <h2 className="text-lg sm:text-xl font-extrabold text-[#111827]">
                  Document Vault & Checklist
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                  IELTS 6.0+ overall is required for the Bangladesh Embassy Visa rule. Upload PDFs
                  or share your Google Drive folder link.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-[#10B981]/10 px-3 py-1.5 text-xs font-extrabold tabular-nums text-[#10B981]">
                  {verifiedDocsCount} Verified
                </span>
                <span className="rounded-full bg-amber-50 px-3 py-1.5 text-xs font-extrabold tabular-nums text-amber-800">
                  {submittedDocsCount - verifiedDocsCount} Under Review
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {activeDocumentsList.map((doc) => {
                const draft = docUploadState[doc.id] || {};
                const statusBadge =
                  doc.status === "Verified"
                    ? { label: "Verified", cls: "bg-[#10B981]/15 text-[#10B981]" }
                    : doc.status === "Submitted"
                      ? { label: "Under Review", cls: "bg-amber-100 text-amber-800" }
                      : { label: "Action Needed", cls: "bg-rose-100 text-rose-700" };

                return (
                  <div key={doc.id} className={`${CARD_SURFACE} p-5 space-y-4`}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          {doc.category} · {doc.requiredFor}
                        </span>
                        <h3 className="mt-1 text-base font-extrabold text-[#111827]">
                          {doc.title}
                        </h3>
                        <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                          {doc.description}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${statusBadge.cls}`}
                      >
                        {statusBadge.label}
                      </span>
                    </div>

                    {(doc.fileName || doc.driveUrl) && (
                      <div className="rounded-xl bg-[#FAF9F6] border border-slate-200/80 px-3.5 py-2.5 text-xs text-slate-700 flex flex-wrap items-center justify-between gap-2">
                        <span className="truncate font-semibold">
                          {doc.fileName || "Drive Link Attached"}
                          {doc.fileSize ? ` (${doc.fileSize})` : ""}
                        </span>
                        {doc.submittedAt && (
                          <span className="text-slate-400">{doc.submittedAt}</span>
                        )}
                      </div>
                    )}

                    <div className="space-y-2.5 pt-1">
                      <div className="flex flex-col sm:flex-row gap-2">
                        <label className="min-h-[44px] flex-1 cursor-pointer inline-flex items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-[#FAF9F6] px-3 py-2 text-xs font-semibold text-slate-700 hover:border-[#D96B27] hover:bg-white transition-colors">
                          <FileText className="h-4 w-4 text-[#D96B27]" />
                          <span className="truncate">
                            {draft.fileName || "Choose PDF / Scan"}
                          </span>
                          <input
                            type="file"
                            className="sr-only"
                            onChange={(e) => handleFilePick(doc.id, e)}
                          />
                        </label>
                        <input
                          type="url"
                          placeholder="Or paste Google Drive URL..."
                          value={draft.driveUrl ?? doc.driveUrl ?? ""}
                          onChange={(e) =>
                            setDocUploadState((prev) => ({
                              ...prev,
                              [doc.id]: { ...prev[doc.id], driveUrl: e.target.value },
                            }))
                          }
                          className={`${INPUT_CLASS} sm:w-52`}
                        />
                      </div>

                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          placeholder="Optional note for counselor..."
                          value={draft.notes ?? doc.notes ?? ""}
                          onChange={(e) =>
                            setDocUploadState((prev) => ({
                              ...prev,
                              [doc.id]: { ...prev[doc.id], notes: e.target.value },
                            }))
                          }
                          className={`${INPUT_CLASS} flex-1`}
                        />
                        <button
                          type="button"
                          onClick={() => handleSubmitDocument(doc.id)}
                          className="min-h-[44px] shrink-0 inline-flex items-center justify-center gap-2 rounded-xl bg-[#111827] px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 transition-colors"
                        >
                          <Send className="h-3.5 w-3.5" />
                          Submit
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 4: LIVE DEADLINES */}
        {activeTab === "deadlines" && (
          <div className="space-y-4">
            <div className={`${CARD_SURFACE} p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3`}>
              <div className="relative flex-1">
                <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={deadlineSearch}
                  onChange={(e) => setDeadlineSearch(e.target.value)}
                  placeholder="Search shortlisted university calls..."
                  className={`${INPUT_CLASS} pl-10`}
                />
              </div>
              <div className="flex items-center gap-2">
                {(
                  [
                    { id: "all", label: "All Calls" },
                    { id: "open", label: "Open / Upcoming" },
                    { id: "urgent", label: "Urgent (≤14d)" },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setDeadlinesFilter(f.id)}
                    className={`min-h-[44px] rounded-xl px-3.5 py-2 text-xs font-bold transition-colors ${
                      deadlinesFilter === f.id
                        ? "bg-[#111827] text-white"
                        : "border border-slate-200 bg-[#FAF9F6] text-slate-600 hover:bg-white"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredStudentCalls.length === 0 ? (
              <div className={`${CARD_SURFACE} p-8 text-center`}>
                <Calendar className="h-9 w-9 text-slate-300 mx-auto" />
                <p className="mt-3 text-sm font-bold text-[#111827]">
                  No matching live calls for your shortlist
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Shortlist universities under Applications or browse the full{" "}
                  <Link to="/deadlines" className="font-bold text-[#D96B27] hover:underline">
                    Deadlines Radar
                  </Link>
                  .
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredStudentCalls.map((call, idx) => (
                  <CallCard key={call.id || `${call.university_slug}-${idx}`} call={call} />
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 5: CIMEA & VISA */}
        {activeTab === "visa" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* CIMEA Card */}
            <div className={`${CARD_SURFACE} p-5 sm:p-6 space-y-5`}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#D96B27]">
                    Statement of Comparability
                  </span>
                  <h3 className="mt-1 text-lg font-extrabold text-[#111827]">
                    CIMEA Verification Request
                  </h3>
                </div>
                <span className="rounded-full bg-[#FAF9F6] border border-slate-200 px-3 py-1 text-xs font-bold text-[#111827]">
                  {student.cimeaRequest?.status || "Not Requested"}
                </span>
              </div>

              {student.cimeaRequest?.notes && (
                <div className="rounded-2xl border border-slate-200/80 bg-[#FAF9F6] p-4 text-xs text-slate-700 leading-relaxed">
                  {student.cimeaRequest.notes}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(
                  [
                    {
                      id: "normal" as const,
                      title: "Normal Processing",
                      fee: "€300",
                      desc: "Standard 30–60 working days timeline",
                    },
                    {
                      id: "urgent" as const,
                      title: "Urgent Fast-Track",
                      fee: "€400",
                      desc: "Priority 15 working days review",
                    },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setCimeaType(opt.id)}
                    className={`min-h-[44px] text-left rounded-2xl border p-4 transition-all ${
                      cimeaType === opt.id
                        ? "border-[#D96B27] bg-[#D96B27]/[0.06]"
                        : "border-slate-200 bg-[#FAF9F6] hover:bg-white"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-extrabold text-[#111827]">{opt.title}</span>
                      <span className="text-sm font-extrabold tabular-nums text-[#D96B27]">
                        {opt.fee}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">{opt.desc}</p>
                  </button>
                ))}
              </div>

              <button
                type="button"
                disabled={cimeaSubmitting}
                onClick={handleRequestCimea}
                className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#111827] px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-50 transition-colors"
              >
                {cimeaSubmitting ? "Registering Request..." : `Request CIMEA (${cimeaType.toUpperCase()})`}
              </button>
            </div>

            {/* Visa, Universitaly & DSU Checklist */}
            <div className={`${CARD_SURFACE} p-5 sm:p-6 space-y-4`}>
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#10B981]">
                  Pre-Enrollment & Embassy File
                </span>
                <h3 className="mt-1 text-lg font-extrabold text-[#111827]">
                  Universitaly, DSU & Visa Checklist
                </h3>
              </div>

              <div className="space-y-2.5">
                {(
                  [
                    { key: "cimeaDov", label: "CIMEA / DOV Certificate" },
                    { key: "universitaly", label: "Universitaly Pre-enrollment" },
                    { key: "dsuScholarship", label: "Regional DSU Scholarship" },
                    { key: "bankSolvency", label: "Bank Solvency & Statement (€6,000+)" },
                    { key: "vfsAppointment", label: "VFS Global Dhaka Visa Slot" },
                  ] as const
                ).map((item) => {
                  const checked = Boolean(student.visaChecklist?.[item.key]);
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => handleVisaChecklistToggle(item.key)}
                      className={`min-h-[44px] w-full flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition-colors ${
                        checked
                          ? "border-[#10B981]/30 bg-[#10B981]/[0.06]"
                          : "border-slate-200 bg-[#FAF9F6] hover:bg-white"
                      }`}
                    >
                      <span className="text-sm font-semibold text-[#111827]">{item.label}</span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          checked
                            ? "bg-[#10B981]/15 text-[#10B981]"
                            : "bg-slate-200/70 text-slate-600"
                        }`}
                      >
                        <CheckSquare className="h-3.5 w-3.5" />
                        {checked ? "Done" : "Pending"}
                      </span>
                    </button>
                  );
                })}
                {(student.customVisaItems ?? []).map((item) => {
                  const isDone =
                    item.status.toLowerCase() === "done" ||
                    item.status.toLowerCase() === "completed";
                  return (
                    <div
                      key={item.id}
                      className={`min-h-[44px] w-full flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 ${
                        isDone
                          ? "border-[#10B981]/30 bg-[#10B981]/[0.06]"
                          : "border-slate-200 bg-[#FAF9F6]"
                      }`}
                    >
                      <span className="text-sm font-semibold text-[#111827]">{item.label}</span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          isDone
                            ? "bg-[#10B981]/15 text-[#10B981]"
                            : "bg-slate-200/70 text-slate-600"
                        }`}
                      >
                        <CheckSquare className="h-3.5 w-3.5" />
                        {item.status || "Pending"}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="pt-2 space-y-2">
                <label className="block text-xs font-bold text-slate-700">
                  Visa Preparation Notes
                </label>
                <textarea
                  rows={3}
                  value={visaNotesInput}
                  onChange={(e) => setVisaNotesInput(e.target.value)}
                  placeholder="Embassy appointment dates, sponsor notes, or DSU region..."
                  className={INPUT_CLASS}
                />
                <button
                  type="button"
                  onClick={handleSaveVisaNotes}
                  className="min-h-[44px] inline-flex items-center justify-center rounded-2xl bg-[#D96B27] px-5 py-2 text-xs font-bold text-white hover:bg-[#c25b1d] transition-colors"
                >
                  Save Visa Notes
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 6: PORTAL VAULT */}
        {activeTab === "credentials" && (
          <div className="space-y-4">
            <div className={`${CARD_SURFACE} p-5 sm:p-6`}>
              <h2 className="text-lg sm:text-xl font-extrabold text-[#111827]">
                University Portal Credentials Vault
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-slate-600">
                Full transparency: view your dedicated application Gmail and university portal
                logins managed alongside your counselor.
              </p>

              {student.applicationEmail && (
                <div className="mt-4 rounded-2xl border border-slate-200/80 bg-[#FAF9F6] p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Dedicated Application Gmail
                    </p>
                    <p className="mt-0.5 text-sm font-bold text-[#111827] truncate">
                      {student.applicationEmail}
                    </p>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Password:{" "}
                      <span className="font-mono font-semibold">
                        {showGmailPass
                          ? student.applicationEmailPassword || "Not set"
                          : "••••••••••••"}
                      </span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowGmailPass((v) => !v)}
                      className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                    >
                      {showGmailPass ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      {showGmailPass ? "Hide" : "Show"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopy(student.applicationEmail || "", "gmail")}
                      className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-[#111827] px-3 py-2 text-xs font-bold text-white"
                    >
                      {copiedKey === "gmail" ? (
                        <Check className="h-3.5 w-3.5 text-[#10B981]" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      {copiedKey === "gmail" ? "Copied" : "Copy Email"}
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(student.universityCredentials || []).map((cred) => {
                const isVis = Boolean(visiblePassMap[cred.id]);
                return (
                  <div key={cred.id} className={`${CARD_SURFACE} p-5 space-y-3`}>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="text-base font-extrabold text-[#111827] truncate">
                          {cred.universityName}
                        </h3>
                        <p className="text-xs font-medium text-slate-600 truncate">
                          {cred.subjectName}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full bg-[#10B981]/10 px-2.5 py-1 text-[11px] font-bold text-[#10B981]">
                        {cred.status}
                      </span>
                    </div>

                    <div className="rounded-2xl bg-[#FAF9F6] border border-slate-200/80 p-3.5 space-y-2 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-500">User ID:</span>
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono font-bold text-[#111827] truncate">
                            {cred.userId}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopy(cred.userId, `${cred.id}-uid`)}
                            className="p-1 text-slate-500 hover:text-[#111827] shrink-0"
                            aria-label="Copy User ID"
                          >
                            {copiedKey === `${cred.id}-uid` ? (
                              <Check className="h-3.5 w-3.5 text-[#10B981]" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-500">Password:</span>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-[#111827]">
                            {isVis ? cred.password : "••••••••••"}
                          </span>
                          <button
                            type="button"
                            onClick={() => togglePassVisibility(cred.id)}
                            className="p-1 text-slate-500 hover:text-[#111827]"
                            aria-label="Toggle password"
                          >
                            {isVis ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCopy(cred.password, cred.id)}
                            className="p-1 text-slate-500 hover:text-[#111827]"
                            aria-label="Copy password"
                          >
                            {copiedKey === cred.id ? (
                              <Check className="h-3.5 w-3.5 text-[#10B981]" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      </div>
                    </div>

                    {(cred.pinNotes || cred.notes) && (
                      <p className="text-xs text-slate-600 rounded-xl bg-[#FAF9F6] px-3 py-2 border border-slate-100">
                        <strong className="text-[#111827]">PIN / Notes:</strong>{" "}
                        {cred.pinNotes || cred.notes}
                      </p>
                    )}

                    {cred.portalLink && (
                      <a
                        href={cred.portalLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[44px] inline-flex items-center gap-1.5 text-xs font-bold text-[#D96B27] hover:underline"
                      >
                        Open Portal ↗
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 7: PROFILE & SECURITY */}
        {activeTab === "profile" && (
          <form onSubmit={handleSaveAboutMe} className={`${CARD_SURFACE} p-5 sm:p-7 space-y-6`}>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg sm:text-xl font-extrabold text-[#111827]">
                  About Me, Academics & Dedicated Gmail
                </h2>
                <p className="text-xs text-slate-500">
                  Keep your passport, GPA, IELTS NBLT, and application email synced with your
                  counselor
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPasswordModal(true)}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-[#FAF9F6] px-4 py-2 text-xs font-bold text-[#111827] hover:bg-white"
              >
                <Lock className="h-3.5 w-3.5 text-[#D96B27]" />
                Change Portal Password
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Full Name</label>
                <input
                  type="text"
                  value={aboutMeForm.name}
                  onChange={(e) => setAboutMeForm({ ...aboutMeForm, name: e.target.value })}
                  className={INPUT_CLASS}
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  WhatsApp / Phone
                </label>
                <input
                  type="text"
                  value={aboutMeForm.phone}
                  onChange={(e) => setAboutMeForm({ ...aboutMeForm, phone: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Degree Track
                </label>
                <select
                  value={aboutMeForm.degreeLevel}
                  onChange={(e) =>
                    setAboutMeForm({
                      ...aboutMeForm,
                      degreeLevel: e.target.value as "Bachelor" | "Master",
                    })
                  }
                  className={INPUT_CLASS}
                >
                  <option value="Bachelor">Bachelor</option>
                  <option value="Master">Master</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Previous Qualification
                </label>
                <select
                  value={aboutMeForm.resultType}
                  onChange={(e) =>
                    setAboutMeForm({
                      ...aboutMeForm,
                      resultType: e.target.value as "HSC" | "BSc" | "A-Levels" | "Diploma",
                    })
                  }
                  className={INPUT_CLASS}
                >
                  <option value="HSC">HSC</option>
                  <option value="BSc">BSc / Honours</option>
                  <option value="A-Levels">A-Levels</option>
                  <option value="Diploma">Diploma</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  GPA / CGPA
                </label>
                <input
                  type="text"
                  value={aboutMeForm.resultGpa}
                  onChange={(e) => setAboutMeForm({ ...aboutMeForm, resultGpa: e.target.value })}
                  placeholder="e.g. 3.65 / 4.00"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  IELTS Overall (6.0+ Visa Rule)
                </label>
                <input
                  type="text"
                  value={aboutMeForm.ieltsOverall}
                  onChange={(e) =>
                    setAboutMeForm({ ...aboutMeForm, ieltsOverall: e.target.value })
                  }
                  placeholder="e.g. 6.5"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Passport Number
                </label>
                <input
                  type="text"
                  value={aboutMeForm.passportNumber}
                  onChange={(e) =>
                    setAboutMeForm({ ...aboutMeForm, passportNumber: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Application Gmail
                </label>
                <input
                  type="email"
                  value={aboutMeForm.applicationEmail}
                  onChange={(e) =>
                    setAboutMeForm({ ...aboutMeForm, applicationEmail: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Application Gmail Password
                </label>
                <input
                  type="text"
                  value={aboutMeForm.applicationEmailPassword}
                  onChange={(e) =>
                    setAboutMeForm({ ...aboutMeForm, applicationEmailPassword: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="min-h-[44px] inline-flex items-center gap-2 rounded-2xl bg-[#111827] px-6 py-2.5 text-sm font-bold text-white hover:bg-slate-800 transition-colors"
              >
                Save Profile & Academics
              </button>
            </div>
          </form>
        )}

        {/* TAB 8: BUDGET & LOGS */}
        {activeTab === "budget" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className={`${CARD_SURFACE} p-5 sm:p-6 space-y-5`}>
              <div>
                <h3 className="text-lg font-extrabold text-[#111827]">
                  Italy Living Expense Planner
                </h3>
                <p className="text-xs text-slate-500">
                  Customize monthly EUR & one-time relocation estimates
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Monthly Rent (€)
                  </label>
                  <input
                    type="number"
                    value={monthlyRent}
                    onChange={(e) => setMonthlyRent(Number(e.target.value) || 0)}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Food & Groceries (€)
                  </label>
                  <input
                    type="number"
                    value={monthlyFood}
                    onChange={(e) => setMonthlyFood(Number(e.target.value) || 0)}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Transport (€)
                  </label>
                  <input
                    type="number"
                    value={monthlyTransport}
                    onChange={(e) => setMonthlyTransport(Number(e.target.value) || 0)}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Misc (€)
                  </label>
                  <input
                    type="number"
                    value={monthlyMisc}
                    onChange={(e) => setMonthlyMisc(Number(e.target.value) || 0)}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Visa & Insurance (€)
                  </label>
                  <input
                    type="number"
                    value={oneTimeVisa}
                    onChange={(e) => setOneTimeVisa(Number(e.target.value) || 0)}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Flight One-Way (€)
                  </label>
                  <input
                    type="number"
                    value={oneTimeFlight}
                    onChange={(e) => setOneTimeFlight(Number(e.target.value) || 0)}
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-[#FAF9F6] p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-slate-500">Estimated Monthly Burn</p>
                  <p className="text-xl font-extrabold tabular-nums text-[#111827]">
                    €{monthlyRent + monthlyFood + monthlyTransport + monthlyMisc}/mo
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleSaveExpenseBudget}
                  className="min-h-[44px] rounded-2xl bg-[#D96B27] px-5 py-2 text-xs font-bold text-white hover:bg-[#c25b1d] transition-colors"
                >
                  Save Budget
                </button>
              </div>
            </div>

            <div className={`${CARD_SURFACE} p-5 sm:p-6`}>
              <h3 className="text-lg font-extrabold text-[#111827] mb-4">
                Full Activity & Audit Log
              </h3>
              <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
                {(student.activityLogs || []).map((log) => (
                  <div
                    key={log.id}
                    className="rounded-2xl border border-slate-100 bg-[#FAF9F6] p-3.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-bold text-[#111827]">{log.title}</p>
                      <span className="text-[10px] uppercase font-bold text-slate-400">
                        {log.category}
                      </span>
                    </div>
                    <p className="mt-1 text-slate-600">{log.description}</p>
                    <p className="mt-1 text-[11px] text-slate-400">{log.timestamp}</p>
                  </div>
                ))}
                {(student.activityLogs || []).length === 0 && (
                  <p className="text-xs text-slate-500">No activity logs recorded yet.</p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Payment Receipt Modal */}
      {showPaymentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <form
            onSubmit={handlePaymentSubmit}
            className={`${CARD_SURFACE} w-full max-w-md p-6 space-y-4`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-[#111827]">Submit Payment Receipt</h3>
              <button
                type="button"
                onClick={() => setShowPaymentModal(false)}
                className="text-xs font-bold text-slate-500 hover:text-[#111827]"
              >
                Close
              </button>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Amount (BDT)</label>
              <input
                type="number"
                value={paymentAmount}
                onChange={(e) => setPaymentAmount(e.target.value)}
                placeholder="e.g. 15000"
                className={INPUT_CLASS}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Method</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="bKash / Nagad">bKash / Nagad</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="Cash Desk">Cash Desk</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Transaction / Slip Reference
              </label>
              <input
                type="text"
                value={paymentRef}
                onChange={(e) => setPaymentRef(e.target.value)}
                placeholder="TrxID or Deposit Slip No."
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Notes</label>
              <input
                type="text"
                value={paymentNotes}
                onChange={(e) => setPaymentNotes(e.target.value)}
                placeholder="Installment note..."
                className={INPUT_CLASS}
              />
            </div>
            <button
              type="submit"
              className="min-h-[44px] w-full rounded-2xl bg-[#111827] py-2.5 text-sm font-bold text-white hover:bg-slate-800"
            >
              Submit Receipt for Verification
            </button>
          </form>
        </div>
      )}

      {/* Change Password Modal */}
      {showPasswordModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleChangePasswordSubmit}
            className={`${CARD_SURFACE} w-full max-w-md p-6 space-y-4`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-[#111827]">Change Portal Password</h3>
              <button
                type="button"
                onClick={() => setShowPasswordModal(false)}
                className="text-xs font-bold text-slate-500 hover:text-[#111827]"
              >
                Close
              </button>
            </div>

            {passwordError && (
              <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                {passwordError}
              </p>
            )}
            {passwordSuccess && (
              <p className="rounded-xl bg-[#10B981]/10 px-3 py-2 text-xs font-semibold text-[#10B981]">
                Password updated successfully!
              </p>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Current Password
              </label>
              <div className="relative">
                <input
                  type={showCurPass ? "text" : "password"}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className={INPUT_CLASS}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowCurPass((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                >
                  {showCurPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">New Password</label>
              <div className="relative">
                <input
                  type={showNewPass ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className={INPUT_CLASS}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowNewPass((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                >
                  {showNewPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Confirm New Password
              </label>
              <div className="relative">
                <input
                  type={showConfPass ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className={INPUT_CLASS}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfPass((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                >
                  {showConfPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={passwordLoading}
              className="min-h-[44px] w-full rounded-2xl bg-[#111827] py-2.5 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {passwordLoading ? "Updating..." : "Update Password"}
            </button>
          </form>
        </div>
      )}

      {/* Subject Detail Modal */}
      {selectedModalSubject && (
        <SubjectDetailModal
          isOpen={Boolean(selectedModalSubject)}
          subjectName={selectedModalSubject.name}
          level={selectedModalSubject.level}
          universitySlugs={selectedModalSubject.unis}
          onClose={() => setSelectedModalSubject(null)}
        />
      )}
    </div>
  );
}
