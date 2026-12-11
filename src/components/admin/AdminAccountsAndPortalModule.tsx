import { useState, useEffect, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  normalizeStudentRecord,
  DEFAULT_DOCUMENT_CHECKLIST,
  type PaidStudent,
  type UniversityApplicationCredential,
  type StudentDocumentItem,
} from "@/lib/student-store";
import { universities } from "@/data/universities";
import {
  CheckCircle2,
  Copy,
  Check,
  Plus,
  Trash2,
  Lock,
  User,
  Search,
  Eye,
  EyeOff,
  ExternalLink,
} from "@/components/Icons";
import { AdminOutboxStatusCard } from "./AdminOutboxStatusCard";

interface Props {
  isConsultant: boolean;
  onNotify: (type: "ok" | "err", msg: string) => void;
}

type PortalEditorTab =
  | "progress"
  | "universities"
  | "documents"
  | "visa"
  | "payments"
  | "credentials"
  | "logs";

const STAGES = [
  "Profile",
  "Shortlist",
  "Documents & CIMEA",
  "Universitaly",
  "DSU Grant",
  "Embassy Visa",
] as const;

const INPUT_CLS =
  "mt-1 w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#111827] placeholder:text-slate-400 focus:border-[#D96B27] focus:outline-none focus:ring-2 focus:ring-[#D96B27]/15";

const LABEL_CLS = "block text-xs font-bold uppercase tracking-wide text-slate-600";

function generateStrongPassword(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%";
  let out = "Eb";
  for (let i = 0; i < 10; i++) {
    out += chars[Math.floor(Math.random() * chars.length)] ?? "9";
  }
  return out;
}

export function AdminAccountsAndPortalModule({ isConsultant, onNotify }: Props) {
  const qc = useQueryClient();
  const editorRef = useRef<HTMLDivElement | null>(null);

  const [subView, setSubView] = useState<"students" | "consultants">("students");
  const [studentSearch, setStudentSearch] = useState("");
  const [consultantSearch, setConsultantSearch] = useState("");
  const [showCreateStudent, setShowCreateStudent] = useState(false);
  const [showCreateConsultant, setShowCreateConsultant] = useState(false);

  const [selectedStudentId, setSelectedStudentId] = useState<string>("");
  const [editorTab, setEditorTab] = useState<PortalEditorTab>("progress");
  const [busy, setBusy] = useState(false);

  const [showGmailPass, setShowGmailPass] = useState(false);
  const [credPassVisible, setCredPassVisible] = useState<Record<string, boolean>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [createdCreds, setCreatedCreds] = useState<{
    role: string;
    name: string;
    email: string;
    password: string;
  } | null>(null);

  const [newStudent, setNewStudent] = useState({
    name: "",
    email: "",
    phone: "",
    degreeLevel: "Master" as "Bachelor" | "Master",
    targetYear: "2026/27",
    totalServiceFee: "45000",
    assignedConsultantId: "",
    password: generateStrongPassword(),
  });

  const [newConsultant, setNewConsultant] = useState({
    name: "",
    email: "",
    phone: "",
    department: "Admissions & Visa",
    password: generateStrongPassword(),
  });

  const [editingConsultant, setEditingConsultant] = useState<{
    id: string;
    name: string;
    phone: string;
  } | null>(null);

  const usersQuery = useQuery({
    queryKey: ["admin-users-and-students", isConsultant],
    queryFn: async () => {
      if (isConsultant) {
        const res = await fetch("/api/portal/admin/students", { credentials: "include" });
        const data = (await res.json()) as { ok: boolean; students?: any[] };
        return {
          students: (data.students || []).map(normalizeStudentRecord),
          consultants: [] as any[],
        };
      }
      const res = await fetch("/api/admin/users", { credentials: "include" });
      const data = (await res.json()) as { ok: boolean; students?: any[]; consultants?: any[] };
      return {
        students: (data.students || []).map(normalizeStudentRecord),
        consultants: data.consultants || [],
      };
    },
  });

  const students = usersQuery.data?.students ?? [];
  const consultants = usersQuery.data?.consultants ?? [];
  const selectedStudent =
    students.find((s) => s.id === selectedStudentId) || students[0] || null;

  const [draft, setDraft] = useState<PaidStudent | null>(null);

  // Add-item states for the 7 sections
  const [addAppForm, setAddAppForm] = useState({
    universityName: universities[0]?.name || "University of Padua",
    subjectName: "",
    degreeLevel: "Master's",
    status: "Pending",
    fee: "€30",
    portalLink: "https://www.universitaly.it",
    notes: "",
  });

  const [addDocForm, setAddDocForm] = useState({
    title: "",
    status: "Submitted" as "Pending" | "Submitted" | "Verified",
    driveUrl: "",
    notes: "",
  });

  const [newCustomVisaLabel, setNewCustomVisaLabel] = useState("");

  const [addReceiptForm, setAddReceiptForm] = useState({
    date: new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }),
    amount: "",
    method: "bKash / Nagad",
    reference: "",
    status: "Verified" as "Verified" | "Pending Verification",
  });

  const [addCredForm, setAddCredForm] = useState({
    universityName: "",
    portalLink: "",
    userId: "",
    password: "",
    pinNotes: "",
  });

  const [newLogTitle, setNewLogTitle] = useState("");
  const [newLogDesc, setNewLogDesc] = useState("");

  useEffect(() => {
    if (selectedStudent) {
      setDraft(normalizeStudentRecord(selectedStudent));
      if (!selectedStudentId) setSelectedStudentId(selectedStudent.id);
    }
  }, [selectedStudent?.id]);

  const reload = async () => {
    await qc.invalidateQueries({ queryKey: ["admin-users-and-students"] });
  };

  const copyValue = (val: string, key: string) => {
    navigator.clipboard.writeText(val);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleCreateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const assigned = consultants.find((c: any) => c.id === newStudent.assignedConsultantId);
      const res = await fetch("/api/admin/users", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: "student",
          name: newStudent.name,
          email: newStudent.email,
          phone: newStudent.phone,
          degreeLevel: newStudent.degreeLevel,
          targetYear: newStudent.targetYear,
          totalServiceFee: Number(newStudent.totalServiceFee) || 0,
          assignedConsultantId: assigned?.id || "",
          assignedConsultantName: assigned?.name || "",
          assignedConsultantEmail: assigned?.email || "",
          assignedConsultantPhone: assigned?.phone || "",
          password: newStudent.password,
        }),
      });
      const data = (await res.json()) as { ok: boolean; error?: string; user?: any };
      if (!res.ok || !data.ok) {
        onNotify("err", data.error || "Failed to create student");
      } else {
        setCreatedCreds({
          role: "Student",
          name: newStudent.name,
          email: newStudent.email,
          password: newStudent.password,
        });
        setNewStudent({
          name: "",
          email: "",
          phone: "",
          degreeLevel: "Master",
          targetYear: "2026/27",
          totalServiceFee: "45000",
          assignedConsultantId: "",
          password: generateStrongPassword(),
        });
        setShowCreateStudent(false);
        await reload();
        onNotify("ok", "Student account created with PBKDF2 hash.");
      }
    } catch (err: any) {
      onNotify("err", err?.message || "Network error");
    } finally {
      setBusy(false);
    }
  };

  const handleCreateConsultant = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: "consultant",
          name: newConsultant.name,
          email: newConsultant.email,
          phone: newConsultant.phone,
          department: newConsultant.department,
          password: newConsultant.password,
        }),
      });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !data.ok) {
        onNotify("err", data.error || "Failed to create consultant");
      } else {
        setCreatedCreds({
          role: "Consultant",
          name: newConsultant.name,
          email: newConsultant.email,
          password: newConsultant.password,
        });
        setNewConsultant({
          name: "",
          email: "",
          phone: "",
          department: "Admissions & Visa",
          password: generateStrongPassword(),
        });
        setShowCreateConsultant(false);
        await reload();
        onNotify("ok", "Consultant account created.");
      }
    } catch (err: any) {
      onNotify("err", err?.message || "Network error");
    } finally {
      setBusy(false);
    }
  };

  const handleSaveConsultantEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingConsultant) return;
    setBusy(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingConsultant.id,
          accountType: "consultant",
          name: editingConsultant.name,
          phone: editingConsultant.phone,
        }),
      });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (data.ok) {
        setEditingConsultant(null);
        await reload();
        onNotify("ok", "Consultant updated.");
      } else {
        onNotify("err", data.error || "Update failed");
      }
    } finally {
      setBusy(false);
    }
  };

  const handleToggleActive = async (
    id: string,
    accountType: "student" | "consultant",
    currentActive: number
  ) => {
    setBusy(true);
    try {
      const nextActive = currentActive === 0 ? 1 : 0;
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, accountType, active: nextActive }),
      });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (data.ok) {
        await reload();
        onNotify("ok", nextActive ? "Account activated." : "Account suspended.");
      } else {
        onNotify("err", data.error || "Status update failed");
      }
    } finally {
      setBusy(false);
    }
  };

  const handleResetPassword = async (id: string, name: string, accountType: "student" | "consultant") => {
    const nextPass = generateStrongPassword();
    setBusy(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, accountType, password: nextPass }),
      });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (data.ok) {
        setCreatedCreds({ role: accountType, name, email: id, password: nextPass });
        await reload();
        onNotify("ok", "Password reset and hashed.");
      } else {
        onNotify("err", data.error || "Password reset failed");
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteUser = async (id: string, type: "student" | "consultant") => {
    if (!confirm(`Delete this ${type} account permanently?`)) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/users?id=${encodeURIComponent(id)}&type=${type}`, {
        method: "DELETE",
        credentials: "include",
      });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (data.ok) {
        await reload();
        onNotify("ok", `${type} removed.`);
      } else {
        onNotify("err", data.error || "Delete failed");
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSavePortalControl = async () => {
    if (!draft) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/students/${encodeURIComponent(draft.id)}/portal`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !data.ok) {
        onNotify("err", data.error || "Failed to save student portal changes");
      } else {
        await reload();
        onNotify("ok", `Saved all portal sections for ${draft.name}`);
      }
    } catch (err: any) {
      onNotify("err", err?.message || "Network error");
    } finally {
      setBusy(false);
    }
  };

  const filteredStudents = students.filter((s) => {
    const q = studentSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      s.name.toLowerCase().includes(q) ||
      s.email.toLowerCase().includes(q) ||
      s.id.toLowerCase().includes(q) ||
      (s.assignedConsultantName || "").toLowerCase().includes(q)
    );
  });

  const filteredConsultants = consultants.filter((c: any) => {
    const q = consultantSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      String(c.name || "").toLowerCase().includes(q) ||
      String(c.email || "").toLowerCase().includes(q) ||
      String(c.role || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6 min-w-0 w-full">
      {/* Created ID & Password Copy Modal */}
      {createdCreds && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#10B981]/10 px-3 py-1 text-xs font-bold text-[#10B981]">
                <CheckCircle2 className="h-4 w-4" />
                {createdCreds.role} Credentials Ready
              </span>
              <button
                type="button"
                onClick={() => setCreatedCreds(null)}
                className="min-h-[44px] px-3 text-sm font-bold text-slate-500 hover:text-[#111827]"
              >
                Close
              </button>
            </div>
            <div className="rounded-2xl bg-[#FAF9F6] border border-slate-200 p-4 space-y-2 text-sm">
              <p>
                <strong>Name:</strong> {createdCreds.name}
              </p>
              <p className="break-all">
                <strong>Login ID / Email:</strong>{" "}
                <span className="font-mono">{createdCreds.email}</span>
              </p>
              <p className="break-all">
                <strong>Password:</strong>{" "}
                <span className="font-mono font-bold text-[#D96B27]">{createdCreds.password}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                copyValue(
                  `Euro-Bangla Portal Login\nURL: https://study-in-italy-edu.nurha2u8.workers.dev/login\nID: ${createdCreds.email}\nPassword: ${createdCreds.password}`,
                  "modal-cred"
                )
              }
              className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#111827] px-4 py-2.5 text-sm font-bold text-white"
            >
              {copiedKey === "modal-cred" ? (
                <Check className="h-4 w-4 text-[#10B981]" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
              {copiedKey === "modal-cred" ? "Copied ID & Password" : "Copy ID & Password"}
            </button>
          </div>
        </div>
      )}

      {/* Sub-view Switcher */}
      {!isConsultant && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSubView("students")}
            className={`min-h-[44px] rounded-2xl px-4 py-2 text-sm font-bold transition ${
              subView === "students"
                ? "bg-[#111827] text-white"
                : "border border-slate-200 bg-white text-slate-700"
            }`}
          >
            Students ({students.length})
          </button>
          <button
            type="button"
            onClick={() => setSubView("consultants")}
            className={`min-h-[44px] rounded-2xl px-4 py-2 text-sm font-bold transition ${
              subView === "consultants"
                ? "bg-[#111827] text-white"
                : "border border-slate-200 bg-white text-slate-700"
            }`}
          >
            Consultants &amp; Staff ({consultants.length})
          </button>
        </div>
      )}

      {/* ==================== STUDENTS DIRECTORY ==================== */}
      {subView === "students" && (
        <div className="space-y-6">
          {!isConsultant && (
            <div className="luxury-glass-card rounded-3xl p-4 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base sm:text-lg font-extrabold text-[#111827] flex items-center gap-2">
                    <User className="h-5 w-5 text-[#D96B27]" />
                    Student Directory &amp; Enrollment
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500">
                    Create student accounts, assign consultants, and manage live portal dossiers
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCreateStudent((v) => !v)}
                  className="min-h-[44px] inline-flex items-center gap-2 rounded-2xl bg-[#D96B27] px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-[#c25a1e]"
                >
                  <Plus className="h-4 w-4" />
                  <span>{showCreateStudent ? "Close Form" : "Create Enrolled Student"}</span>
                </button>
              </div>

              {showCreateStudent && (
                <form
                  onSubmit={handleCreateStudent}
                  className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-slate-100 pt-4"
                >
                  <div>
                    <label className={LABEL_CLS}>Full Name *</label>
                    <input
                      required
                      placeholder="e.g. Tanvir Ahmed"
                      value={newStudent.name}
                      onChange={(e) => setNewStudent({ ...newStudent, name: e.target.value })}
                      className={INPUT_CLS}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLS}>Login Email / ID *</label>
                    <input
                      required
                      type="email"
                      placeholder="student@eurobangla.com"
                      value={newStudent.email}
                      onChange={(e) => setNewStudent({ ...newStudent, email: e.target.value })}
                      className={INPUT_CLS}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLS}>WhatsApp Phone</label>
                    <input
                      placeholder="+88017XXXXXXXX"
                      value={newStudent.phone}
                      onChange={(e) => setNewStudent({ ...newStudent, phone: e.target.value })}
                      className={INPUT_CLS}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLS}>Intake Year</label>
                    <input
                      placeholder="AY 2026/27"
                      value={newStudent.targetYear}
                      onChange={(e) => setNewStudent({ ...newStudent, targetYear: e.target.value })}
                      className={INPUT_CLS}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLS}>Assigned Consultant</label>
                    <select
                      value={newStudent.assignedConsultantId}
                      onChange={(e) =>
                        setNewStudent({ ...newStudent, assignedConsultantId: e.target.value })
                      }
                      className={INPUT_CLS}
                    >
                      <option value="">Unassigned (Admin Managed)</option>
                      {consultants.map((c: any) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.role})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={LABEL_CLS}>Package Total (BDT)</label>
                    <input
                      type="number"
                      placeholder="45000"
                      value={newStudent.totalServiceFee}
                      onChange={(e) =>
                        setNewStudent({ ...newStudent, totalServiceFee: e.target.value })
                      }
                      className={INPUT_CLS}
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className={LABEL_CLS}>Portal Password (min 8 chars) *</label>
                    <div className="mt-1 flex flex-col sm:flex-row gap-2">
                      <input
                        required
                        value={newStudent.password}
                        onChange={(e) => setNewStudent({ ...newStudent, password: e.target.value })}
                        className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setNewStudent({ ...newStudent, password: generateStrongPassword() })
                        }
                        className="min-h-[44px] shrink-0 rounded-xl border border-slate-300 bg-[#FAF9F6] px-4 py-2 text-sm font-bold text-[#D96B27]"
                      >
                        Generate Strong Password
                      </button>
                    </div>
                  </div>
                  <div className="md:col-span-2 flex justify-end">
                    <button
                      type="submit"
                      disabled={busy}
                      className="min-h-[44px] w-full sm:w-auto rounded-2xl bg-[#111827] px-6 py-2.5 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-50"
                    >
                      {busy ? "Creating..." : "Create Student Account"}
                    </button>
                  </div>
                </form>
              )}

              {/* Searchable Student Directory */}
              <div className="pt-2 space-y-3">
                <div className="relative">
                  <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    value={studentSearch}
                    onChange={(e) => setStudentSearch(e.target.value)}
                    placeholder="Search students by name, ID, email, or consultant..."
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white pl-10 pr-4 py-2 text-sm"
                  />
                </div>

                {/* Mobile Stacked Cards */}
                <div className="grid grid-cols-1 gap-3 md:hidden">
                  {filteredStudents.map((st) => {
                    const isActive = st.active !== 0;
                    return (
                      <div
                        key={st.id}
                        className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-base font-extrabold text-[#111827] truncate">
                              {st.name}
                            </p>
                            <p className="text-xs font-mono text-slate-500 break-all">
                              {st.id} · {st.email}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${
                              isActive
                                ? "bg-[#10B981]/15 text-[#065F46]"
                                : "bg-rose-100 text-rose-700"
                            }`}
                          >
                            {isActive ? "Active" : "Suspended"}
                          </span>
                        </div>
                        <div className="text-xs text-slate-600 space-y-1">
                          <p>
                            <strong>Stage:</strong> {st.currentStage || st.status || "Profile"}
                          </p>
                          <p>
                            <strong>Consultant:</strong>{" "}
                            {st.assignedConsultantName || "Admin Managed"}
                          </p>
                        </div>
                        <div className="grid grid-cols-2 gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedStudentId(st.id);
                              setDraft(normalizeStudentRecord(st));
                              editorRef.current?.scrollIntoView({ behavior: "smooth" });
                            }}
                            className="min-h-[44px] rounded-xl bg-[#111827] px-3 py-2 text-xs font-bold text-white"
                          >
                            Manage Portal
                          </button>
                          <button
                            type="button"
                            onClick={() => handleResetPassword(st.id, st.name, "student")}
                            className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-[#111827]"
                          >
                            Reset Pass
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleToggleActive(st.id, "student", st.active ?? 1)
                            }
                            className="min-h-[44px] rounded-xl border border-slate-300 bg-[#FAF9F6] px-3 py-2 text-xs font-bold text-slate-700"
                          >
                            {isActive ? "Suspend" : "Activate"}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteUser(st.id, "student")}
                            className="min-h-[44px] rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Desktop Table */}
                <div className="hidden md:block overflow-x-auto rounded-2xl border border-slate-200 bg-white">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 bg-[#FAF9F6] text-xs font-bold uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Student</th>
                        <th className="px-4 py-3">Consultant</th>
                        <th className="px-4 py-3">Stage</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredStudents.map((st) => {
                        const isActive = st.active !== 0;
                        return (
                          <tr key={st.id} className="hover:bg-[#FAF9F6]/70">
                            <td className="px-4 py-3">
                              <p className="font-bold text-[#111827]">{st.name}</p>
                              <p className="text-xs text-slate-500">
                                {st.id} · {st.email}
                              </p>
                            </td>
                            <td className="px-4 py-3 text-xs text-slate-600">
                              {st.assignedConsultantName || "Admin Managed"}
                            </td>
                            <td className="px-4 py-3 text-xs font-semibold text-[#D96B27]">
                              {st.currentStage || st.status || "Profile"}
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                                  isActive
                                    ? "bg-[#10B981]/15 text-[#065F46]"
                                    : "bg-rose-100 text-rose-700"
                                }`}
                              >
                                {isActive ? "Active" : "Suspended"}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedStudentId(st.id);
                                  setDraft(normalizeStudentRecord(st));
                                  editorRef.current?.scrollIntoView({ behavior: "smooth" });
                                }}
                                className="rounded-lg bg-[#111827] px-2.5 py-1.5 text-xs font-bold text-white"
                              >
                                Manage Portal
                              </button>
                              <button
                                type="button"
                                onClick={() => handleResetPassword(st.id, st.name, "student")}
                                className="rounded-lg border px-2.5 py-1.5 text-xs font-bold"
                              >
                                Reset Pass
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleToggleActive(st.id, "student", st.active ?? 1)
                                }
                                className="rounded-lg border px-2.5 py-1.5 text-xs font-bold"
                              >
                                {isActive ? "Suspend" : "Activate"}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteUser(st.id, "student")}
                                className="rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-bold text-rose-600"
                              >
                                Delete
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ==================== 7-SECTION STUDENT PORTAL CONTROL EDITOR ==================== */}
          <div ref={editorRef} className="luxury-glass-card rounded-3xl p-4 sm:p-6 space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-200 pb-4">
              <div>
                <h2 className="text-base sm:text-lg font-extrabold text-[#111827]">
                  Student Portal Control Editor (7 Sections)
                </h2>
                <p className="text-xs sm:text-sm text-slate-500">
                  Manage live D1 portal state rendered on /student
                </p>
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <select
                  aria-label="Select student to edit"
                  value={draft?.id || ""}
                  onChange={(e) => setSelectedStudentId(e.target.value)}
                  className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-bold"
                >
                  {students.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.name} ({st.id})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={busy || !draft}
                  onClick={handleSavePortalControl}
                  className="min-h-[44px] rounded-xl bg-[#10B981] px-5 py-2 text-sm font-bold text-white hover:bg-emerald-600 disabled:opacity-50"
                >
                  {busy ? "Saving..." : "Save Student Portal"}
                </button>
              </div>
            </div>

            {!draft ? (
              <p className="text-sm text-slate-500">No students available.</p>
            ) : (
              <>
                {/* Horizontal Scrollable 7-Section Tabs */}
                <div className="flex flex-nowrap overflow-x-auto no-scrollbar gap-2 pb-1">
                  {(
                    [
                      { id: "progress", label: "1. Progress & Notice" },
                      { id: "universities", label: "2. Shortlist & Apps" },
                      { id: "documents", label: "3. Document Vault" },
                      { id: "visa", label: "4. CIMEA & Visa" },
                      { id: "payments", label: "5. Payment Ledger" },
                      { id: "credentials", label: "6. Portal Credentials" },
                      { id: "logs", label: "7. Activity Log" },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setEditorTab(t.id)}
                      className={`min-h-[44px] shrink-0 rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition ${
                        editorTab === t.id
                          ? "bg-[#111827] text-white"
                          : "border border-slate-200 bg-[#FAF9F6] text-slate-700 hover:bg-white"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                {/* SECTION 1: PROGRESS & NOTICE */}
                {editorTab === "progress" && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className={LABEL_CLS}>Current 6-Stage Milestone</label>
                      <select
                        value={draft.currentStage || "Profile"}
                        onChange={(e) => setDraft({ ...draft, currentStage: e.target.value })}
                        className={INPUT_CLS}
                      >
                        {STAGES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className={LABEL_CLS}>Overall Account Status</label>
                      <input
                        value={draft.status || "Active"}
                        onChange={(e) => setDraft({ ...draft, status: e.target.value as any })}
                        className={INPUT_CLS}
                      />
                    </div>
                    <div>
                      <label className={LABEL_CLS}>Full Name</label>
                      <input
                        value={draft.name}
                        onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                        className={INPUT_CLS}
                      />
                    </div>
                    <div>
                      <label className={LABEL_CLS}>WhatsApp / Phone</label>
                      <input
                        value={draft.phone}
                        onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
                        className={INPUT_CLS}
                      />
                    </div>
                    <div>
                      <label className={LABEL_CLS}>Intake Year</label>
                      <input
                        value={draft.targetYear}
                        onChange={(e) => setDraft({ ...draft, targetYear: e.target.value })}
                        className={INPUT_CLS}
                      />
                    </div>
                    {!isConsultant && (
                      <div>
                        <label className={LABEL_CLS}>Assigned Consultant</label>
                        <select
                          value={draft.assignedConsultantId || ""}
                          onChange={(e) => {
                            const c = consultants.find((x: any) => x.id === e.target.value);
                            setDraft({
                              ...draft,
                              assignedConsultantId: c?.id || "",
                              assignedConsultantName: c?.name || "",
                              assignedConsultantEmail: c?.email || "",
                              assignedConsultantPhone: c?.phone || "",
                            });
                          }}
                          className={INPUT_CLS}
                        >
                          <option value="">Unassigned (Admin Managed)</option>
                          {consultants.map((c: any) => (
                            <option key={c.id} value={c.id}>
                              {c.name} ({c.role})
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                    <div className="md:col-span-2">
                      <label className={LABEL_CLS}>Priority Next Step Banner</label>
                      <input
                        placeholder="e.g. Upload attested BSc transcript & IELTS 6.0 TRF before 20 Dec"
                        value={draft.nextStepMessage || ""}
                        onChange={(e) =>
                          setDraft({ ...draft, nextStepMessage: e.target.value })
                        }
                        className={INPUT_CLS}
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className={LABEL_CLS}>Counselor Notice / Announcement</label>
                      <textarea
                        rows={3}
                        value={draft.profile?.notes || ""}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            profile: { ...draft.profile, notes: e.target.value },
                          })
                        }
                        className={INPUT_CLS}
                      />
                    </div>
                  </div>
                )}

                {/* SECTION 2: SHORTLIST & APPS */}
                {editorTab === "universities" && (
                  <div className="space-y-5">
                    <div className="rounded-2xl border border-slate-200 bg-[#FAF9F6] p-4 space-y-3">
                      <p className="text-sm font-extrabold text-[#111827]">
                        + Add University Application
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <label className={LABEL_CLS}>University</label>
                          <select
                            value={addAppForm.universityName}
                            onChange={(e) =>
                              setAddAppForm({ ...addAppForm, universityName: e.target.value })
                            }
                            className={INPUT_CLS}
                          >
                            {universities.map((u) => (
                              <option key={u.slug} value={u.name}>
                                {u.name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className={LABEL_CLS}>Programme / Degree</label>
                          <input
                            placeholder="e.g. MSc Computer Science"
                            value={addAppForm.subjectName}
                            onChange={(e) =>
                              setAddAppForm({ ...addAppForm, subjectName: e.target.value })
                            }
                            className={INPUT_CLS}
                          />
                        </div>
                        <div>
                          <label className={LABEL_CLS}>Application Status</label>
                          <select
                            value={addAppForm.status}
                            onChange={(e) =>
                              setAddAppForm({ ...addAppForm, status: e.target.value })
                            }
                            className={INPUT_CLS}
                          >
                            <option value="Pending">Pending</option>
                            <option value="Submitted">Submitted</option>
                            <option value="Offer Received">Offer Received</option>
                            <option value="Rejected">Rejected</option>
                          </select>
                        </div>
                        <div>
                          <label className={LABEL_CLS}>Application Fee</label>
                          <input
                            placeholder="e.g. €30 or Free"
                            value={addAppForm.fee}
                            onChange={(e) => setAddAppForm({ ...addAppForm, fee: e.target.value })}
                            className={INPUT_CLS}
                          />
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (!addAppForm.subjectName.trim()) {
                            onNotify("err", "Please enter a programme name.");
                            return;
                          }
                          const uniObj = universities.find(
                            (u) => u.name === addAppForm.universityName
                          );
                          setDraft({
                            ...draft,
                            selectedUniversities: [
                              ...(draft.selectedUniversities || []),
                              {
                                slug: uniObj?.slug || "italy",
                                universityName: addAppForm.universityName,
                                subjectName: addAppForm.subjectName.trim(),
                              },
                            ],
                          });
                          setAddAppForm({ ...addAppForm, subjectName: "" });
                        }}
                        className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-[#D96B27] px-4 py-2 text-sm font-bold text-white"
                      >
                        <Plus className="h-4 w-4" />
                        Add University Application
                      </button>
                    </div>

                    <div className="space-y-2.5">
                      {(draft.selectedUniversities || []).map((su, idx) => (
                        <div
                          key={`${su.slug}-${idx}`}
                          className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-extrabold text-[#111827]">
                              {su.universityName}
                            </p>
                            <p className="text-xs text-slate-600">{su.subjectName}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setDraft({
                                ...draft,
                                selectedUniversities: draft.selectedUniversities.filter(
                                  (_, i) => i !== idx
                                ),
                              })
                            }
                            className="min-h-[44px] inline-flex items-center justify-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700"
                          >
                            <Trash2 className="h-4 w-4" /> Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* SECTION 3: DOCUMENT VAULT */}
                {editorTab === "documents" && (
                  <div className="space-y-4">
                    <div className="rounded-2xl border border-slate-200 bg-[#FAF9F6] p-4 space-y-3">
                      <p className="text-sm font-extrabold text-[#111827]">+ Add Document</p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <label className={LABEL_CLS}>Document Name</label>
                          <input
                            placeholder="e.g. Statement of Purpose (SOP)"
                            value={addDocForm.title}
                            onChange={(e) =>
                              setAddDocForm({ ...addDocForm, title: e.target.value })
                            }
                            className={INPUT_CLS}
                          />
                        </div>
                        <div>
                          <label className={LABEL_CLS}>Status</label>
                          <select
                            value={addDocForm.status}
                            onChange={(e) =>
                              setAddDocForm({ ...addDocForm, status: e.target.value as any })
                            }
                            className={INPUT_CLS}
                          >
                            <option value="Verified">Verified</option>
                            <option value="Submitted">Under Review</option>
                            <option value="Pending">Action Needed / Missing</option>
                          </select>
                        </div>
                        <div>
                          <label className={LABEL_CLS}>Google Drive / File URL</label>
                          <input
                            placeholder="https://drive.google.com/..."
                            value={addDocForm.driveUrl}
                            onChange={(e) =>
                              setAddDocForm({ ...addDocForm, driveUrl: e.target.value })
                            }
                            className={INPUT_CLS}
                          />
                        </div>
                        <div>
                          <label className={LABEL_CLS}>Counselor Review Note</label>
                          <input
                            placeholder="Verified MOFA stamp..."
                            value={addDocForm.notes}
                            onChange={(e) =>
                              setAddDocForm({ ...addDocForm, notes: e.target.value })
                            }
                            className={INPUT_CLS}
                          />
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (!addDocForm.title.trim()) return;
                          const baseList = draft.documentsChecklist?.length
                            ? draft.documentsChecklist
                            : DEFAULT_DOCUMENT_CHECKLIST;
                          const newDoc: StudentDocumentItem = {
                            id: `doc-${Date.now()}`,
                            title: addDocForm.title.trim(),
                            description: addDocForm.notes.trim() || "Added by admissions desk",
                            category: "academic",
                            requiredFor: "Bachelor & Master",
                            status: addDocForm.status,
                            driveUrl: addDocForm.driveUrl.trim() || undefined,
                            notes: addDocForm.notes.trim() || undefined,
                          };
                          setDraft({ ...draft, documentsChecklist: [...baseList, newDoc] });
                          setAddDocForm({ title: "", status: "Submitted", driveUrl: "", notes: "" });
                        }}
                        className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-[#D96B27] px-4 py-2 text-sm font-bold text-white"
                      >
                        <Plus className="h-4 w-4" /> Add Document
                      </button>
                    </div>

                    <div className="space-y-3">
                      {(draft.documentsChecklist?.length
                        ? draft.documentsChecklist
                        : DEFAULT_DOCUMENT_CHECKLIST
                      ).map((doc, idx) => (
                        <div
                          key={doc.id}
                          className="rounded-2xl border border-slate-200 bg-white p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-center"
                        >
                          <div className="md:col-span-5">
                            <p className="text-sm font-bold text-[#111827]">{doc.title}</p>
                            <input
                              placeholder="Counselor review note..."
                              value={doc.notes || ""}
                              onChange={(e) => {
                                const list = [
                                  ...(draft.documentsChecklist?.length
                                    ? draft.documentsChecklist
                                    : DEFAULT_DOCUMENT_CHECKLIST),
                                ];
                                list[idx] = { ...doc, notes: e.target.value };
                                setDraft({ ...draft, documentsChecklist: list });
                              }}
                              className={INPUT_CLS}
                            />
                          </div>
                          <div className="md:col-span-4">
                            <input
                              placeholder="Drive / File URL"
                              value={doc.driveUrl || ""}
                              onChange={(e) => {
                                const list = [
                                  ...(draft.documentsChecklist?.length
                                    ? draft.documentsChecklist
                                    : DEFAULT_DOCUMENT_CHECKLIST),
                                ];
                                list[idx] = { ...doc, driveUrl: e.target.value };
                                setDraft({ ...draft, documentsChecklist: list });
                              }}
                              className={INPUT_CLS}
                            />
                          </div>
                          <div className="md:col-span-3 flex items-center gap-2">
                            <select
                              value={doc.status}
                              onChange={(e) => {
                                const list = [
                                  ...(draft.documentsChecklist?.length
                                    ? draft.documentsChecklist
                                    : DEFAULT_DOCUMENT_CHECKLIST),
                                ];
                                list[idx] = { ...doc, status: e.target.value as any };
                                setDraft({ ...draft, documentsChecklist: list });
                              }}
                              className={INPUT_CLS}
                            >
                              <option value="Pending">Action Needed</option>
                              <option value="Submitted">Under Review</option>
                              <option value="Verified">Verified</option>
                            </select>
                            <button
                              type="button"
                              aria-label="Delete document"
                              onClick={() => {
                                const list = (
                                  draft.documentsChecklist?.length
                                    ? draft.documentsChecklist
                                    : DEFAULT_DOCUMENT_CHECKLIST
                                ).filter((_, i) => i !== idx);
                                setDraft({ ...draft, documentsChecklist: list });
                              }}
                              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* SECTION 4: CIMEA & VISA */}
                {editorTab === "visa" && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className={LABEL_CLS}>CIMEA Service Type</label>
                        <select
                          value={draft.cimeaRequest?.serviceType || "normal"}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              cimeaRequest: {
                                ...(draft.cimeaRequest || {
                                  status: "Not Requested",
                                  feeEur: 300,
                                }),
                                serviceType: e.target.value as "normal" | "urgent",
                                feeEur: e.target.value === "urgent" ? 400 : 300,
                              },
                            })
                          }
                          className={INPUT_CLS}
                        >
                          <option value="normal">Normal (€300)</option>
                          <option value="urgent">Urgent Fast-Track (€400)</option>
                        </select>
                      </div>
                      <div>
                        <label className={LABEL_CLS}>CIMEA Status</label>
                        <select
                          value={draft.cimeaRequest?.status || "Not Requested"}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              cimeaRequest: {
                                ...(draft.cimeaRequest || { serviceType: "normal", feeEur: 300 }),
                                status: e.target.value as any,
                              },
                            })
                          }
                          className={INPUT_CLS}
                        >
                          <option value="Not Requested">Not Requested</option>
                          <option value="Payment Pending">Payment Pending</option>
                          <option value="Payment Verified">Payment Verified</option>
                          <option value="Under Evaluation">Under Evaluation</option>
                          <option value="Issued">Issued</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {(
                        [
                          { key: "cimeaDov", label: "CIMEA / DOV Certificate" },
                          { key: "universitaly", label: "Universitaly Pre-Enrollment" },
                          { key: "dsuScholarship", label: "Regional DSU Scholarship" },
                          { key: "bankSolvency", label: "Bank Solvency (€6,000+)" },
                          { key: "vfsAppointment", label: "VFS / Embassy Visa Appointment" },
                        ] as const
                      ).map((item) => (
                        <label
                          key={item.key}
                          className="min-h-[44px] flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-[#111827]"
                        >
                          <input
                            type="checkbox"
                            className="h-4 w-4 accent-[#10B981]"
                            checked={Boolean(draft.visaChecklist?.[item.key])}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                visaChecklist: {
                                  ...draft.visaChecklist,
                                  [item.key]: e.target.checked,
                                },
                              })
                            }
                          />
                          <span>{item.label}</span>
                        </label>
                      ))}
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-[#FAF9F6] p-4 space-y-3">
                      <label className={LABEL_CLS}>+ Add Custom Visa / Arrival Checklist Item</label>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          placeholder="e.g. Health Insurance (€149) or Housing Contract"
                          value={newCustomVisaLabel}
                          onChange={(e) => setNewCustomVisaLabel(e.target.value)}
                          className={INPUT_CLS}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (!newCustomVisaLabel.trim()) return;
                            setDraft({
                              ...draft,
                              customVisaItems: [
                                ...(draft.customVisaItems || []),
                                {
                                  id: `cvisa-${Date.now()}`,
                                  label: newCustomVisaLabel.trim(),
                                  status: "Pending",
                                },
                              ],
                            });
                            setNewCustomVisaLabel("");
                          }}
                          className="min-h-[44px] shrink-0 rounded-xl bg-[#111827] px-4 py-2 text-sm font-bold text-white"
                        >
                          Add Item
                        </button>
                      </div>
                      {(draft.customVisaItems || []).map((cv, idx) => (
                        <div
                          key={cv.id}
                          className="flex items-center justify-between gap-2 rounded-xl border bg-white px-3.5 py-2.5 text-sm"
                        >
                          <span className="font-semibold">{cv.label}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setDraft({
                                ...draft,
                                customVisaItems: (draft.customVisaItems || []).filter(
                                  (_, i) => i !== idx
                                ),
                              })
                            }
                            className="text-xs font-bold text-rose-600"
                          >
                            Delete
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* SECTION 5: PAYMENT LEDGER */}
                {editorTab === "payments" && (
                  <div className="space-y-5">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className={LABEL_CLS}>Total Package Fee</label>
                        <input
                          type="number"
                          value={draft.financials.totalServiceFee}
                          onChange={(e) => {
                            const total = Number(e.target.value) || 0;
                            const paid = draft.financials.totalPaid || 0;
                            setDraft({
                              ...draft,
                              financials: {
                                ...draft.financials,
                                totalServiceFee: total,
                                totalDue: Math.max(0, total - paid),
                                currentDue: Math.max(0, total - paid),
                              },
                            });
                          }}
                          className={INPUT_CLS}
                        />
                      </div>
                      <div>
                        <label className={LABEL_CLS}>Total Paid</label>
                        <input
                          type="number"
                          value={draft.financials.totalPaid}
                          onChange={(e) => {
                            const paid = Number(e.target.value) || 0;
                            const total = draft.financials.totalServiceFee || 0;
                            setDraft({
                              ...draft,
                              financials: {
                                ...draft.financials,
                                totalPaid: paid,
                                totalDue: Math.max(0, total - paid),
                                currentDue: Math.max(0, total - paid),
                              },
                            });
                          }}
                          className={INPUT_CLS}
                        />
                      </div>
                      <div>
                        <label className={LABEL_CLS}>Currency &amp; Due ({draft.financials.totalDue})</label>
                        <select
                          value={draft.financials.currency}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              financials: {
                                ...draft.financials,
                                currency: e.target.value as "BDT" | "EUR",
                              },
                            })
                          }
                          className={INPUT_CLS}
                        >
                          <option value="BDT">BDT (৳)</option>
                          <option value="EUR">EUR (€)</option>
                        </select>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-[#FAF9F6] p-4 space-y-3">
                      <p className="text-sm font-extrabold text-[#111827]">+ Add Payment Receipt</p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <label className={LABEL_CLS}>Date</label>
                          <input
                            value={addReceiptForm.date}
                            onChange={(e) =>
                              setAddReceiptForm({ ...addReceiptForm, date: e.target.value })
                            }
                            className={INPUT_CLS}
                          />
                        </div>
                        <div>
                          <label className={LABEL_CLS}>Amount</label>
                          <input
                            type="number"
                            placeholder="15000"
                            value={addReceiptForm.amount}
                            onChange={(e) =>
                              setAddReceiptForm({ ...addReceiptForm, amount: e.target.value })
                            }
                            className={INPUT_CLS}
                          />
                        </div>
                        <div>
                          <label className={LABEL_CLS}>Payment Method</label>
                          <input
                            value={addReceiptForm.method}
                            onChange={(e) =>
                              setAddReceiptForm({ ...addReceiptForm, method: e.target.value })
                            }
                            className={INPUT_CLS}
                          />
                        </div>
                        <div>
                          <label className={LABEL_CLS}>Reference / Note</label>
                          <input
                            placeholder="TrxID / Slip No."
                            value={addReceiptForm.reference}
                            onChange={(e) =>
                              setAddReceiptForm({ ...addReceiptForm, reference: e.target.value })
                            }
                            className={INPUT_CLS}
                          />
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const amt = Number(addReceiptForm.amount) || 0;
                          if (amt <= 0) return;
                          const rec = {
                            id: `pay-${Date.now()}`,
                            date: addReceiptForm.date,
                            amount: amt,
                            method: addReceiptForm.method,
                            reference: addReceiptForm.reference || "Admin Entry",
                            receiptNumber: addReceiptForm.reference || "Admin Entry",
                            status: addReceiptForm.status,
                          };
                          setDraft({
                            ...draft,
                            financials: {
                              ...draft.financials,
                              paymentHistory: [rec, ...(draft.financials.paymentHistory || [])],
                            },
                          });
                          setAddReceiptForm({ ...addReceiptForm, amount: "", reference: "" });
                        }}
                        className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-[#D96B27] px-4 py-2 text-sm font-bold text-white"
                      >
                        <Plus className="h-4 w-4" /> Add Receipt
                      </button>
                    </div>

                    <div className="space-y-2">
                      {(draft.financials.paymentHistory || []).map((p, idx) => (
                        <div
                          key={p.id}
                          className="rounded-2xl border border-slate-200 bg-white p-3.5 flex flex-wrap items-center justify-between gap-2 text-sm"
                        >
                          <div>
                            <p className="font-bold">
                              {p.amount.toLocaleString()} · {p.method}
                            </p>
                            <p className="text-xs text-slate-500">
                              {p.date} · Ref: {p.reference || "N/A"} ({p.status || "Verified"})
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setDraft({
                                ...draft,
                                financials: {
                                  ...draft.financials,
                                  paymentHistory: draft.financials.paymentHistory.filter(
                                    (_, i) => i !== idx
                                  ),
                                },
                              })
                            }
                            className="min-h-[44px] rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700"
                          >
                            Delete
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* SECTION 6: PORTAL CREDENTIALS (APPLICATION GMAIL + UNIVERSITY & OFFICIAL PORTAL CREDENTIALS) */}
                {editorTab === "credentials" && (
                  <div className="space-y-6">
                    {/* Dedicated Application Gmail */}
                    <div className="rounded-2xl border border-slate-200 bg-[#FAF9F6] p-4 space-y-3">
                      <h3 className="text-sm font-extrabold text-[#111827]">
                        Dedicated Application Gmail
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className={LABEL_CLS}>Application Gmail</label>
                          <div className="mt-1 flex gap-2">
                            <input
                              value={draft.applicationEmail || ""}
                              onChange={(e) =>
                                setDraft({ ...draft, applicationEmail: e.target.value })
                              }
                              placeholder="student.italy2026@gmail.com"
                              className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
                            />
                            <button
                              type="button"
                              onClick={() => copyValue(draft.applicationEmail || "", "app-gmail")}
                              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white"
                            >
                              {copiedKey === "app-gmail" ? (
                                <Check className="h-4 w-4 text-[#10B981]" />
                              ) : (
                                <Copy className="h-4 w-4" />
                              )}
                            </button>
                          </div>
                        </div>
                        <div>
                          <label className={LABEL_CLS}>Application Gmail Password</label>
                          <div className="mt-1 flex gap-2">
                            <input
                              type={showGmailPass ? "text" : "password"}
                              value={draft.applicationEmailPassword || ""}
                              onChange={(e) =>
                                setDraft({ ...draft, applicationEmailPassword: e.target.value })
                              }
                              placeholder="••••••••••••"
                              className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 font-mono text-sm"
                            />
                            <button
                              type="button"
                              onClick={() => setShowGmailPass((v) => !v)}
                              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white"
                            >
                              {showGmailPass ? (
                                <EyeOff className="h-4 w-4" />
                              ) : (
                                <Eye className="h-4 w-4" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                copyValue(draft.applicationEmailPassword || "", "app-gmail-pass")
                              }
                              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white"
                            >
                              {copiedKey === "app-gmail-pass" ? (
                                <Check className="h-4 w-4 text-[#10B981]" />
                              ) : (
                                <Copy className="h-4 w-4" />
                              )}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* + Add University / Official Portal Credential */}
                    <div className="rounded-2xl border border-slate-200 bg-[#FAF9F6] p-4 space-y-3">
                      <h3 className="text-sm font-extrabold text-[#111827]">
                        + Add Portal Credential (Universitaly, CISIA, CIMEA, DSU, University Portals)
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <label className={LABEL_CLS}>Portal / University Name *</label>
                          <input
                            placeholder="e.g. Universitaly / University of Padua"
                            value={addCredForm.universityName}
                            onChange={(e) =>
                              setAddCredForm({ ...addCredForm, universityName: e.target.value })
                            }
                            className={INPUT_CLS}
                          />
                        </div>
                        <div>
                          <label className={LABEL_CLS}>Portal Login URL</label>
                          <input
                            placeholder="https://apply.unipd.it"
                            value={addCredForm.portalLink}
                            onChange={(e) =>
                              setAddCredForm({ ...addCredForm, portalLink: e.target.value })
                            }
                            className={INPUT_CLS}
                          />
                        </div>
                        <div>
                          <label className={LABEL_CLS}>Username / Login Email *</label>
                          <input
                            placeholder="login@gmail.com or Codice Fiscale"
                            value={addCredForm.userId}
                            onChange={(e) =>
                              setAddCredForm({ ...addCredForm, userId: e.target.value })
                            }
                            className={INPUT_CLS}
                          />
                        </div>
                        <div>
                          <label className={LABEL_CLS}>Password *</label>
                          <input
                            placeholder="Portal password"
                            value={addCredForm.password}
                            onChange={(e) =>
                              setAddCredForm({ ...addCredForm, password: e.target.value })
                            }
                            className={`${INPUT_CLS} font-mono`}
                          />
                        </div>
                        <div className="md:col-span-2">
                          <label className={LABEL_CLS}>PIN / Recovery Notes</label>
                          <input
                            placeholder="e.g. Recovery PIN 4829, security question answer..."
                            value={addCredForm.pinNotes}
                            onChange={(e) =>
                              setAddCredForm({ ...addCredForm, pinNotes: e.target.value })
                            }
                            className={INPUT_CLS}
                          />
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (!addCredForm.universityName.trim() || !addCredForm.userId.trim()) {
                            onNotify("err", "Portal Name and Username/Email are required.");
                            return;
                          }
                          const newCred: UniversityApplicationCredential = {
                            id: `cred-${Date.now()}`,
                            universityName: addCredForm.universityName.trim(),
                            universitySlug: addCredForm.universityName
                              .toLowerCase()
                              .replace(/[^a-z0-9]+/g, "-"),
                            subjectName: "Official Portal Login",
                            portalLink: addCredForm.portalLink.trim() || "https://www.universitaly.it",
                            userId: addCredForm.userId.trim(),
                            password: addCredForm.password.trim() || "Not set",
                            status: "Submitted",
                            notes: addCredForm.pinNotes.trim(),
                            ...(addCredForm.pinNotes.trim()
                              ? { pinNotes: addCredForm.pinNotes.trim() }
                              : {}),
                            updatedAt: new Date().toISOString(),
                          };
                          setDraft({
                            ...draft,
                            universityCredentials: [
                              ...(draft.universityCredentials || []),
                              newCred,
                            ],
                          });
                          setAddCredForm({
                            universityName: "",
                            portalLink: "",
                            userId: "",
                            password: "",
                            pinNotes: "",
                          });
                        }}
                        className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-[#D96B27] px-4 py-2 text-sm font-bold text-white"
                      >
                        <Plus className="h-4 w-4" /> Add Portal Credential
                      </button>
                    </div>

                    {/* Editable List of Portal Credentials */}
                    <div className="space-y-3">
                      {(draft.universityCredentials || []).map((cred, idx) => {
                        const isVis = Boolean(credPassVisible[cred.id]);
                        return (
                          <div
                            key={cred.id}
                            className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-sm font-extrabold text-[#111827]">
                                {cred.universityName}
                              </span>
                              <div className="flex items-center gap-2">
                                {cred.portalLink && (
                                  <a
                                    href={cred.portalLink}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-xs font-bold text-[#D96B27] hover:underline"
                                  >
                                    Open <ExternalLink className="h-3.5 w-3.5" />
                                  </a>
                                )}
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDraft({
                                      ...draft,
                                      universityCredentials: draft.universityCredentials.filter(
                                        (_, i) => i !== idx
                                      ),
                                    })
                                  }
                                  className="min-h-[44px] inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700"
                                >
                                  <Trash2 className="h-4 w-4" /> Delete
                                </button>
                              </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              <div>
                                <label className={LABEL_CLS}>Portal / University Name</label>
                                <input
                                  value={cred.universityName}
                                  onChange={(e) => {
                                    const list = [...draft.universityCredentials];
                                    list[idx] = { ...cred, universityName: e.target.value };
                                    setDraft({ ...draft, universityCredentials: list });
                                  }}
                                  className={INPUT_CLS}
                                />
                              </div>
                              <div>
                                <label className={LABEL_CLS}>Portal Login URL</label>
                                <input
                                  value={cred.portalLink}
                                  onChange={(e) => {
                                    const list = [...draft.universityCredentials];
                                    list[idx] = { ...cred, portalLink: e.target.value };
                                    setDraft({ ...draft, universityCredentials: list });
                                  }}
                                  className={INPUT_CLS}
                                />
                              </div>
                              <div>
                                <label className={LABEL_CLS}>Username / Login Email</label>
                                <div className="mt-1 flex gap-2">
                                  <input
                                    value={cred.userId}
                                    onChange={(e) => {
                                      const list = [...draft.universityCredentials];
                                      list[idx] = { ...cred, userId: e.target.value };
                                      setDraft({ ...draft, universityCredentials: list });
                                    }}
                                    className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => copyValue(cred.userId, `${cred.id}-uid`)}
                                    className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-slate-300 bg-[#FAF9F6]"
                                  >
                                    {copiedKey === `${cred.id}-uid` ? (
                                      <Check className="h-4 w-4 text-[#10B981]" />
                                    ) : (
                                      <Copy className="h-4 w-4" />
                                    )}
                                  </button>
                                </div>
                              </div>
                              <div>
                                <label className={LABEL_CLS}>Password</label>
                                <div className="mt-1 flex gap-2">
                                  <input
                                    type={isVis ? "text" : "password"}
                                    value={cred.password}
                                    onChange={(e) => {
                                      const list = [...draft.universityCredentials];
                                      list[idx] = { ...cred, password: e.target.value };
                                      setDraft({ ...draft, universityCredentials: list });
                                    }}
                                    className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 font-mono text-sm"
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setCredPassVisible((p) => ({ ...p, [cred.id]: !p[cred.id] }))
                                    }
                                    className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-slate-300 bg-[#FAF9F6]"
                                  >
                                    {isVis ? (
                                      <EyeOff className="h-4 w-4" />
                                    ) : (
                                      <Eye className="h-4 w-4" />
                                    )}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => copyValue(cred.password, `${cred.id}-pw`)}
                                    className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-slate-300 bg-[#FAF9F6]"
                                  >
                                    {copiedKey === `${cred.id}-pw` ? (
                                      <Check className="h-4 w-4 text-[#10B981]" />
                                    ) : (
                                      <Copy className="h-4 w-4" />
                                    )}
                                  </button>
                                </div>
                              </div>
                              <div className="md:col-span-2">
                                <label className={LABEL_CLS}>PIN / Recovery Notes</label>
                                <input
                                  value={cred.pinNotes ?? cred.notes ?? ""}
                                  onChange={(e) => {
                                    const list = [...draft.universityCredentials];
                                    list[idx] = {
                                      ...cred,
                                      pinNotes: e.target.value,
                                      notes: e.target.value,
                                    };
                                    setDraft({ ...draft, universityCredentials: list });
                                  }}
                                  className={INPUT_CLS}
                                />
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* SECTION 7: ACTIVITY LOG */}
                {editorTab === "logs" && (
                  <div className="space-y-4">
                    <div className="rounded-2xl border border-slate-200 bg-[#FAF9F6] p-4 space-y-3">
                      <p className="text-sm font-extrabold text-[#111827]">+ Add Activity Update</p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <label className={LABEL_CLS}>Update Title</label>
                          <input
                            placeholder="e.g. Offer Letter Received"
                            value={newLogTitle}
                            onChange={(e) => setNewLogTitle(e.target.value)}
                            className={INPUT_CLS}
                          />
                        </div>
                        <div>
                          <label className={LABEL_CLS}>Details</label>
                          <input
                            placeholder="Short description for the student..."
                            value={newLogDesc}
                            onChange={(e) => setNewLogDesc(e.target.value)}
                            className={INPUT_CLS}
                          />
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (!newLogTitle.trim()) return;
                          setDraft({
                            ...draft,
                            activityLogs: [
                              {
                                id: `log-${Date.now()}`,
                                title: newLogTitle.trim(),
                                description: newLogDesc.trim() || "Updated by admissions desk.",
                                timestamp: new Date().toLocaleString("en-GB", {
                                  dateStyle: "medium",
                                  timeStyle: "short",
                                }),
                                category: "application",
                              },
                              ...(draft.activityLogs || []),
                            ],
                          });
                          setNewLogTitle("");
                          setNewLogDesc("");
                        }}
                        className="min-h-[44px] rounded-xl bg-[#111827] px-4 py-2 text-sm font-bold text-white"
                      >
                        Add Activity Update
                      </button>
                    </div>

                    <div className="space-y-2">
                      {(draft.activityLogs || []).map((log, idx) => (
                        <div
                          key={log.id}
                          className="rounded-2xl border border-slate-200 bg-white p-3.5 flex items-start justify-between gap-2 text-sm"
                        >
                          <div>
                            <p className="font-bold text-[#111827]">{log.title}</p>
                            <p className="text-xs text-slate-600 mt-0.5">{log.description}</p>
                            <p className="text-[11px] text-slate-400 mt-0.5">{log.timestamp}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setDraft({
                                ...draft,
                                activityLogs: draft.activityLogs.filter((_, i) => i !== idx),
                              })
                            }
                            className="text-xs font-bold text-rose-600"
                          >
                            Delete
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* ==================== CONSULTANTS & STAFF DIRECTORY ==================== */}
      {!isConsultant && subView === "consultants" && (
        <div className="space-y-5">
          <div className="luxury-glass-card rounded-3xl p-4 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base sm:text-lg font-extrabold text-[#111827] flex items-center gap-2">
                  <Lock className="h-5 w-5 text-[#10B981]" />
                  Consultants &amp; Staff Directory
                </h2>
                <p className="text-xs sm:text-sm text-slate-500">
                  Manage counselor accounts, reset passwords, and control access
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateConsultant((v) => !v)}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-2xl bg-[#111827] px-4 py-2 text-sm font-bold text-white"
              >
                <Plus className="h-4 w-4" />
                <span>{showCreateConsultant ? "Close Form" : "Create Consultant"}</span>
              </button>
            </div>

            {showCreateConsultant && (
              <form
                onSubmit={handleCreateConsultant}
                className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-slate-100 pt-4"
              >
                <div>
                  <label className={LABEL_CLS}>Full Name *</label>
                  <input
                    required
                    placeholder="e.g. Ayesha Rahman"
                    value={newConsultant.name}
                    onChange={(e) => setNewConsultant({ ...newConsultant, name: e.target.value })}
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>Login Email *</label>
                  <input
                    required
                    type="email"
                    placeholder="consultant@eurobangla.com"
                    value={newConsultant.email}
                    onChange={(e) =>
                      setNewConsultant({ ...newConsultant, email: e.target.value })
                    }
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>WhatsApp Phone</label>
                  <input
                    placeholder="+88017XXXXXXXX"
                    value={newConsultant.phone}
                    onChange={(e) =>
                      setNewConsultant({ ...newConsultant, phone: e.target.value })
                    }
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>Title / Department</label>
                  <input
                    placeholder="Admissions & Visa"
                    value={newConsultant.department}
                    onChange={(e) =>
                      setNewConsultant({ ...newConsultant, department: e.target.value })
                    }
                    className={INPUT_CLS}
                  />
                </div>
                <div className="md:col-span-2">
                  <label className={LABEL_CLS}>Password (min 8 chars) *</label>
                  <div className="mt-1 flex flex-col sm:flex-row gap-2">
                    <input
                      required
                      value={newConsultant.password}
                      onChange={(e) =>
                        setNewConsultant({ ...newConsultant, password: e.target.value })
                      }
                      className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setNewConsultant({ ...newConsultant, password: generateStrongPassword() })
                      }
                      className="min-h-[44px] shrink-0 rounded-xl border border-slate-300 bg-[#FAF9F6] px-4 py-2 text-sm font-bold text-[#D96B27]"
                    >
                      Generate Strong Password
                    </button>
                  </div>
                </div>
                <div className="md:col-span-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={busy}
                    className="min-h-[44px] w-full sm:w-auto rounded-2xl bg-[#D96B27] px-6 py-2.5 text-sm font-bold text-white"
                  >
                    Create Consultant Account
                  </button>
                </div>
              </form>
            )}

            {editingConsultant && (
              <form
                onSubmit={handleSaveConsultantEdit}
                className="rounded-2xl border border-[#D96B27]/30 bg-[#FAF9F6] p-4 grid grid-cols-1 md:grid-cols-2 gap-3"
              >
                <div>
                  <label className={LABEL_CLS}>Edit Consultant Name</label>
                  <input
                    required
                    value={editingConsultant.name}
                    onChange={(e) =>
                      setEditingConsultant({ ...editingConsultant, name: e.target.value })
                    }
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>Edit Phone</label>
                  <input
                    value={editingConsultant.phone}
                    onChange={(e) =>
                      setEditingConsultant({ ...editingConsultant, phone: e.target.value })
                    }
                    className={INPUT_CLS}
                  />
                </div>
                <div className="md:col-span-2 flex gap-2">
                  <button
                    type="submit"
                    className="min-h-[44px] rounded-xl bg-[#111827] px-4 py-2 text-sm font-bold text-white"
                  >
                    Save Changes
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingConsultant(null)}
                    className="min-h-[44px] rounded-xl border bg-white px-4 py-2 text-sm font-bold"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            <div className="relative">
              <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                value={consultantSearch}
                onChange={(e) => setConsultantSearch(e.target.value)}
                placeholder="Search consultants by name or email..."
                className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white pl-10 pr-4 py-2 text-sm"
              />
            </div>

            <div className="space-y-3">
              {filteredConsultants.map((c: any) => {
                const isActive = c.active !== 0 && c.status !== "Inactive";
                return (
                  <div
                    key={c.id}
                    className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-extrabold text-[#111827]">
                        {c.name} · <span className="text-[#D96B27]">{c.role}</span>
                      </p>
                      <p className="text-xs text-slate-500">
                        {c.email} · {c.phone || "No phone"}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setEditingConsultant({
                            id: c.id,
                            name: c.name,
                            phone: c.phone || "",
                          })
                        }
                        className="min-h-[44px] rounded-xl border px-3 py-2 text-xs font-bold"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleResetPassword(c.id, c.name, "consultant")}
                        className="min-h-[44px] rounded-xl border px-3 py-2 text-xs font-bold"
                      >
                        Reset Pass
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleToggleActive(c.id, "consultant", isActive ? 1 : 0)
                        }
                        className="min-h-[44px] rounded-xl border px-3 py-2 text-xs font-bold"
                      >
                        {isActive ? "Suspend" : "Activate"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteUser(c.id, "consultant")}
                        className="min-h-[44px] rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
      <AdminOutboxStatusCard isConsultant={isConsultant} onNotify={onNotify} />
    </div>
  );
}
