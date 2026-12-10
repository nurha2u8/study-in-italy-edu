import { useCallback, useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Bookmark,
  CalendarClock,
  CheckCircle2,
  Compass,
  ExternalLink,
  FileText,
  GraduationCap,
  LayoutDashboard,
  Loader2,
  LogOut,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import {
  DEFAULT_DOCUMENT_CHECKLIST,
  normalizeStudentRecord,
  StudentStore,
  type PaidStudent,
  type StudentActivityLog,
  type StudentDocumentItem,
  type UniversityApplicationCredential,
} from "@/lib/student-store";
import { bySlug, universities } from "@/data/universities";
import {
  classifyDeadline,
  DEADLINE_CATEGORY_LABEL,
  daysLeft,
  formatDeadlineDate,
  resolveCanonicalUniversitySlug,
  sortCalls,
  type CallRow,
  type DeadlineCategory,
} from "@/lib/deadlines";
import rawFallbackCalls from "@/data/calls.json";
import { PortalApplicationsSection } from "@/components/student-portal/PortalApplicationsSection";
import { PortalDocumentsSection } from "@/components/student-portal/PortalDocumentsSection";
import { PortalProfileSection } from "@/components/student-portal/PortalProfileSection";

const fallbackCalls = rawFallbackCalls as CallRow[];

export const Route = createFileRoute("/student")({
  ssr: false,
  component: StudentPortalPage,
});

type PortalTab =
  | "overview"
  | "applications"
  | "saved"
  | "documents"
  | "deadlines"
  | "profile";

const TABS: Array<{
  id: PortalTab;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "applications", label: "My Applications", icon: GraduationCap },
  { id: "saved", label: "Saved Universities", icon: Bookmark },
  { id: "documents", label: "Documents", icon: FileText },
  { id: "deadlines", label: "Deadlines", icon: CalendarClock },
  { id: "profile", label: "Profile", icon: UserCheck },
];

function statusBadgeTone(category: DeadlineCategory): string {
  switch (category) {
    case "closing_soon":
      return "bg-rose-50 text-rose-800 border-rose-200";
    case "open":
      return "bg-emerald-50 text-emerald-800 border-emerald-200";
    case "opening_soon":
      return "bg-amber-50 text-amber-900 border-amber-200";
    case "tba":
      return "bg-slate-100 text-slate-700 border-slate-200";
    case "closed":
      return "bg-slate-100 text-slate-500 border-slate-200";
  }
}

function makeActivityLog(
  title: string,
  description: string,
  category: StudentActivityLog["category"] = "system"
): StudentActivityLog {
  return {
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }),
    title,
    description,
    category,
  };
}

function StudentPortalPage() {
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [student, setStudent] = useState<PaidStudent | null>(null);
  const [activeTab, setActiveTab] = useState<PortalTab>("overview");
  const [liveCalls, setLiveCalls] = useState<CallRow[]>(fallbackCalls);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  // Authenticate via server-validated session cookie on mount
  useEffect(() => {
    let active = true;
    async function bootSession() {
      try {
        const res = await fetch("/api/portal/me", { credentials: "include" });
        if (!active) return;
        if (!res.ok) {
          window.location.replace("/login");
          return;
        }
        const data = (await res.json()) as {
          ok?: boolean;
          role?: string;
          data?: PaidStudent;
        };
        if (!data?.ok || data.role !== "student" || !data.data) {
          window.location.replace("/login");
          return;
        }
        setStudent(normalizeStudentRecord(data.data));
        setLoading(false);
      } catch {
        if (!active) return;
        setAuthError(
          "Could not verify your student session. Please sign in again."
        );
        setLoading(false);
      }
    }
    bootSession();
    return () => {
      active = false;
    };
  }, []);

  // Load live deadlines
  useEffect(() => {
    let active = true;
    fetch("/api/deadlines")
      .then((r) => (r.ok ? r.json() : null))
      .then((payload: { calls?: CallRow[] } | null) => {
        if (active && payload?.calls && Array.isArray(payload.calls)) {
          setLiveCalls(payload.calls);
        }
      })
      .catch(() => {
        // Keep bundled fallbackCalls if /api/deadlines is unreachable
      });
    return () => {
      active = false;
    };
  }, []);

  const persistStudentUpdate = useCallback(
    async (
      updater: (current: PaidStudent) => PaidStudent,
      successMessage: string
    ): Promise<boolean> => {
      if (!student) return false;
      const previous = student;
      const next = normalizeStudentRecord(updater(previous));
      setStudent(next);
      setSaving(true);
      setFeedback(null);

      try {
        const res = await StudentStore.saveStudentSelf(next);
        if (!res.ok || !res.student) {
          setStudent(previous);
          setFeedback({
            type: "error",
            text:
              res.error ||
              "Could not save your changes. Previous state has been restored.",
          });
          return false;
        }
        setStudent(normalizeStudentRecord(res.student));
        setFeedback({ type: "success", text: successMessage });
        return true;
      } catch (err) {
        setStudent(previous);
        const message =
          err instanceof Error && err.message
            ? err.message
            : "Could not save your changes. Previous state has been restored.";
        setFeedback({ type: "error", text: message });
        return false;
      } finally {
        setSaving(false);
      }
    },
    [student]
  );

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch("/api/portal/logout", {
        method: "POST",
        credentials: "include",
      });
    } finally {
      window.location.replace("/login");
    }
  };

  const handleAddChoice = useCallback(
    async (slug: string, subjectName: string) => {
      const uni = bySlug(slug);
      if (!uni) {
        setFeedback({
          type: "error",
          text: "Selected university was not found in the directory.",
        });
        return;
      }
      const trimmedSubject = subjectName.trim();
      if (!trimmedSubject) {
        setFeedback({
          type: "error",
          text: "Please enter a programme name before adding.",
        });
        return;
      }

      await persistStudentUpdate((curr) => {
        const alreadySaved = curr.selectedUniversities.some(
          (s) =>
            s.slug === slug &&
            s.subjectName.toLowerCase() === trimmedSubject.toLowerCase()
        );
        const nextSaved = alreadySaved
          ? curr.selectedUniversities
          : [
              ...curr.selectedUniversities,
              {
                slug,
                universityName: uni.name,
                subjectName: trimmedSubject,
              },
            ];

        const nextCreds: UniversityApplicationCredential[] = [
          ...curr.universityCredentials,
          {
            id: `app-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            universityName: uni.name,
            universitySlug: slug,
            subjectName: trimmedSubject,
            portalLink: uni.website || "",
            userId: "",
            password: "",
            status: "Draft",
            deadline: "",
            notes: "",
            updatedAt: new Date().toISOString(),
          },
        ];

        const log = makeActivityLog(
          `Added ${uni.name}`,
          `Tracking "${trimmedSubject}" in My Applications.`,
          "application"
        );

        return {
          ...curr,
          selectedUniversities: nextSaved,
          universityCredentials: nextCreds,
          activityLogs: [log, ...curr.activityLogs].slice(0, 30),
        };
      }, `Added ${uni.name} (${trimmedSubject}) to your applications.`);
    },
    [persistStudentUpdate]
  );

  const handleRemoveSaved = useCallback(
    async (slug: string, subjectName: string) => {
      await persistStudentUpdate(
        (curr) => ({
          ...curr,
          selectedUniversities: curr.selectedUniversities.filter(
            (item) => !(item.slug === slug && item.subjectName === subjectName)
          ),
        }),
        "Removed saved university."
      );
    },
    [persistStudentUpdate]
  );

  const handleUpdateApplication = useCallback(
    async (
      credId: string,
      patch: Partial<UniversityApplicationCredential>
    ) => {
      await persistStudentUpdate(
        (curr) => ({
          ...curr,
          universityCredentials: curr.universityCredentials.map((c) =>
            c.id === credId
              ? { ...c, ...patch, updatedAt: new Date().toISOString() }
              : c
          ),
        }),
        "Application progress updated."
      );
    },
    [persistStudentUpdate]
  );

  const handleRemoveApplication = useCallback(
    async (credId: string) => {
      await persistStudentUpdate(
        (curr) => ({
          ...curr,
          universityCredentials: curr.universityCredentials.filter(
            (c) => c.id !== credId
          ),
        }),
        "Removed application entry."
      );
    },
    [persistStudentUpdate]
  );

  const handleSubmitExternalLink = useCallback(
    async (docId: string, driveUrl: string, notes: string) => {
      const trimmedUrl = driveUrl.trim();
      await persistStudentUpdate((curr) => {
        const baseDocs =
          curr.documentsChecklist && curr.documentsChecklist.length > 0
            ? curr.documentsChecklist
            : DEFAULT_DOCUMENT_CHECKLIST;
        const nextDocs: StudentDocumentItem[] = baseDocs.map((doc) =>
          doc.id === docId
            ? {
                ...doc,
                driveUrl: trimmedUrl || undefined,
                notes: notes.trim() || undefined,
                submittedAt: trimmedUrl
                  ? new Date().toLocaleDateString("en-GB", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })
                  : undefined,
                // Honest status: external URL never automatically becomes Verified or Submitted
                status: doc.status === "Verified" ? "Verified" : "Pending",
              }
            : doc
        );
        return {
          ...curr,
          documentsChecklist: nextDocs,
        };
      }, trimmedUrl ? "External document link saved." : "Document note updated.");
    },
    [persistStudentUpdate]
  );

  const handleSaveProfile = useCallback(
    async (patch: {
      name: string;
      phone: string;
      degreeLevel: "Bachelor" | "Master";
      targetYear: string;
      notes: string;
    }) => {
      await persistStudentUpdate(
        (curr) => ({
          ...curr,
          name: patch.name.trim() || curr.name,
          phone: patch.phone.trim(),
          degreeLevel: patch.degreeLevel,
          targetYear: patch.targetYear,
          profile: {
            ...curr.profile,
            notes: patch.notes,
          },
        }),
        "Profile details saved."
      );
    },
    [persistStudentUpdate]
  );

  const handleChangePassword = useCallback(
    async (currentPassword: string, newPassword: string): Promise<boolean> => {
      setFeedback(null);
      try {
        const res = await fetch("/api/portal/student/change-password", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ currentPassword, newPassword }),
        });
        const data = (await res.json()) as { ok?: boolean; error?: string };
        if (!res.ok || !data.ok) {
          setFeedback({
            type: "error",
            text: data.error || "Could not update password.",
          });
          return false;
        }
        setFeedback({
          type: "success",
          text: "Password updated for your account.",
        });
        return true;
      } catch {
        setFeedback({
          type: "error",
          text: "Network error while updating password.",
        });
        return false;
      }
    },
    []
  );

  // Derived student workspace metrics (strictly from persisted records)
  const documents = useMemo(
    () =>
      student &&
      student.documentsChecklist &&
      student.documentsChecklist.length > 0
        ? student.documentsChecklist
        : DEFAULT_DOCUMENT_CHECKLIST,
    [student]
  );

  const docStats = useMemo(() => {
    const total = documents.length;
    const verified = documents.filter((d) => d.status === "Verified").length;
    const linked = documents.filter(
      (d) => d.status === "Submitted" || Boolean(d.driveUrl)
    ).length;
    const completed = documents.filter(
      (d) =>
        d.status === "Verified" ||
        d.status === "Submitted" ||
        Boolean(d.driveUrl)
    ).length;
    const remaining = Math.max(0, total - completed);
    return { total, verified, linked, completed, remaining };
  }, [documents]);

  const trackedSlugs = useMemo(() => {
    const set = new Set<string>();
    if (!student) return set;
    for (const s of student.selectedUniversities) {
      if (s.slug) set.add(s.slug);
    }
    for (const c of student.universityCredentials) {
      if (c.universitySlug) set.add(c.universitySlug);
      else {
        const match = universities.find(
          (u) => u.name.toLowerCase() === c.universityName.toLowerCase()
        );
        if (match) set.add(match.slug);
      }
    }
    return set;
  }, [student]);

  const relevantDeadlines = useMemo(() => {
    const sorted = sortCalls(liveCalls);
    const active = sorted.filter((c) => classifyDeadline(c) !== "closed");
    if (trackedSlugs.size === 0) {
      return active.slice(0, 6);
    }
    const matched = active.filter((c) =>
      trackedSlugs.has(resolveCanonicalUniversitySlug(c.university_slug))
    );
    return (matched.length > 0 ? matched : active).slice(0, 8);
  }, [liveCalls, trackedSlugs]);

  const nextActionText = useMemo(() => {
    if (!student) return "";
    if (student.universityCredentials.length === 0) {
      return "Add your first target university in My Applications";
    }
    if (docStats.remaining > 0) {
      return `${docStats.remaining} checklist item${docStats.remaining === 1 ? "" : "s"} remaining in Documents`;
    }
    return "All checklist items have links or verification recorded";
  }, [student, docStats.remaining]);

  if (loading) {
    return (
      <main className="min-h-screen bg-[#FAF9F6] flex items-center justify-center px-6 py-24">
        <div className="flex items-center gap-3 text-slate-600 text-sm">
          <Loader2 className="h-5 w-5 animate-spin text-[#D96B27]" />
          <span>Loading your student workspace…</span>
        </div>
      </main>
    );
  }

  if (authError || !student) {
    return (
      <main className="min-h-screen bg-[#FAF9F6] flex items-center justify-center px-6 py-24">
        <div className="max-w-md w-full rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex items-center gap-2 text-rose-800 font-semibold">
            <AlertCircle className="h-5 w-5" />
            <span>Session unavailable</span>
          </div>
          <p className="text-sm text-slate-600">
            {authError || "Please sign in to access your Student Portal."}
          </p>
          <Link
            to="/login"
            className="inline-flex items-center gap-2 rounded-lg bg-[#D96B27] px-4 py-2 text-sm font-medium text-white hover:bg-[#c05c1e]"
          >
            Go to Sign In
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#FAF9F6] text-[#111827]">
      {/* A. Welcome Header */}
      <header className="border-b border-slate-200/80 bg-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2.5 text-xs font-medium text-slate-600">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-[#FAF9F6] px-3 py-1 text-slate-700">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#D96B27]" />
                  {student.id}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-emerald-800">
                  Stage: {student.currentStage || "Onboarding"}
                </span>
                {student.targetYear && (
                  <span className="text-slate-500">
                    Intake {student.targetYear}
                  </span>
                )}
              </div>
              <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-[#111827]">
                Welcome, {student.name}
              </h1>
              <p className="text-sm text-slate-600 max-w-2xl">
                Next step:{" "}
                <span className="font-medium text-[#111827]">
                  {nextActionText}
                </span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                to="/universities"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
              >
                <Compass className="h-4 w-4 text-[#D96B27]" />
                Browse Universities
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-[#FAF9F6] px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors disabled:opacity-60"
              >
                <LogOut className="h-4 w-4" />
                {loggingOut ? "Signing out…" : "Sign Out"}
              </button>
            </div>
          </div>

          {/* C. Clear Portal Navigation */}
          <nav
            aria-label="Student portal sections"
            className="mt-8 -mb-px flex items-center gap-1 overflow-x-auto border-t border-slate-100 pt-3"
          >
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  aria-current={isActive ? "page" : undefined}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? "bg-[#D96B27] text-white"
                      : "text-slate-600 hover:bg-slate-100 hover:text-[#111827]"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {tab.label}
                  {tab.id === "applications" &&
                    student.universityCredentials.length > 0 && (
                      <span
                        className={`ml-0.5 rounded-full px-1.5 py-0.5 text-[11px] font-semibold ${
                          isActive
                            ? "bg-white/20 text-white"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {student.universityCredentials.length}
                      </span>
                    )}
                  {tab.id === "saved" && student.selectedUniversities.length > 0 && (
                    <span
                      className={`ml-0.5 rounded-full px-1.5 py-0.5 text-[11px] font-semibold ${
                        isActive
                          ? "bg-white/20 text-white"
                          : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {student.selectedUniversities.length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Workspace Body */}
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {feedback && (
          <div
            role="status"
            className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
              feedback.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                : "border-rose-200 bg-rose-50 text-rose-900"
            }`}
          >
            <div className="flex items-center gap-2">
              {feedback.type === "success" ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0" />
              )}
              <span>{feedback.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-xs font-medium underline opacity-80 hover:opacity-100"
            >
              Dismiss
            </button>
          </div>
        )}

        {saving && (
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#D96B27]" />
            <span>Saving changes to your portal record…</span>
          </div>
        )}

        {/* OVERVIEW TAB */}
        {activeTab === "overview" && (
          <div className="space-y-8">
            {/* B. Spire-Inspired Progress Overview */}
            <section aria-labelledby="progress-overview-heading">
              <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2 mb-4">
                <div>
                  <h2
                    id="progress-overview-heading"
                    className="font-serif text-xl font-semibold text-[#111827]"
                  >
                    Progress Overview
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Calculated directly from your saved shortlist, tracked applications, and {docStats.total}-item document checklist.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <button
                  type="button"
                  onClick={() => setActiveTab("saved")}
                  className="text-left rounded-xl border border-slate-200 bg-white p-5 hover:border-[#D96B27]/50 transition-colors"
                >
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                    Saved Universities
                  </p>
                  <p className="mt-2 font-serif text-3xl font-semibold text-[#111827]">
                    {student.selectedUniversities.length}
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    Shortlisted programmes
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab("applications")}
                  className="text-left rounded-xl border border-slate-200 bg-white p-5 hover:border-[#D96B27]/50 transition-colors"
                >
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                    Applications Tracked
                  </p>
                  <p className="mt-2 font-serif text-3xl font-semibold text-[#111827]">
                    {student.universityCredentials.length}
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    Active university entries
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab("documents")}
                  className="text-left rounded-xl border border-slate-200 bg-white p-5 hover:border-[#D96B27]/50 transition-colors"
                >
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                    Checklist Completed
                  </p>
                  <p className="mt-2 font-serif text-3xl font-semibold text-[#111827]">
                    {docStats.completed}{" "}
                    <span className="text-base font-normal text-slate-400">
                      / {docStats.total}
                    </span>
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    {docStats.verified} verified · {docStats.linked} link saved
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab("documents")}
                  className="text-left rounded-xl border border-slate-200 bg-white p-5 hover:border-[#D96B27]/50 transition-colors"
                >
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                    Remaining Items
                  </p>
                  <p className="mt-2 font-serif text-3xl font-semibold text-[#111827]">
                    {docStats.remaining}
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    Pending preparation
                  </p>
                </button>
              </div>
            </section>

            {/* D. Upcoming Deadlines + Recent Activity */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <section className="lg:col-span-2 rounded-xl border border-slate-200 bg-white p-6 space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h2 className="font-serif text-lg font-semibold text-[#111827]">
                      {trackedSlugs.size > 0
                        ? "Deadlines for Your Universities"
                        : "Upcoming Application Deadlines"}
                    </h2>
                    <p className="text-xs text-slate-500">
                      Synchronized from the platform deadlines feed.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab("deadlines")}
                    className="text-xs font-medium text-[#D96B27] hover:underline"
                  >
                    View all
                  </button>
                </div>

                {relevantDeadlines.length === 0 ? (
                  <p className="text-sm text-slate-600 py-4">
                    No active deadlines match your current filter. Browse the{" "}
                    <Link
                      to="/deadlines"
                      className="text-[#D96B27] font-medium hover:underline"
                    >
                      full Deadlines Tracker
                    </Link>
                    .
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {relevantDeadlines.slice(0, 5).map((call) => {
                      const cat = classifyDeadline(call);
                      const remainingDays = daysLeft(call.close_date);
                      return (
                        <div
                          key={call.id}
                          className="py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-[#111827] truncate">
                              {call.university_name || call.university_slug}
                            </p>
                            <p className="text-xs text-slate-600 truncate">
                              {call.call_name}
                              {call.close_date
                                ? ` · Closes ${formatDeadlineDate(call.close_date)}`
                                : ""}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span
                              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusBadgeTone(cat)}`}
                            >
                              {DEADLINE_CATEGORY_LABEL[cat]}
                              {cat === "closing_soon" &&
                              remainingDays !== null &&
                              remainingDays >= 0
                                ? ` (${remainingDays}d)`
                                : ""}
                            </span>
                            {call.portal_url && (
                              <a
                                href={call.portal_url}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-[#D96B27]"
                              >
                                Portal
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Recent Activity (honest persisted logs only) */}
              <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-[#D96B27]" />
                  <h2 className="font-serif text-lg font-semibold text-[#111827]">
                    Recent Activity
                  </h2>
                </div>

                {student.activityLogs.length === 0 ? (
                  <p className="text-sm text-slate-600">
                    No activity recorded yet. Updates appear here when you add
                    applications or your advisor logs a milestone.
                  </p>
                ) : (
                  <ol className="space-y-3">
                    {student.activityLogs.slice(0, 6).map((item) => (
                      <li
                        key={item.id}
                        className="border-l-2 border-slate-200 pl-3 py-0.5"
                      >
                        <p className="text-sm font-medium text-[#111827]">
                          {item.title}
                        </p>
                        <p className="text-xs text-slate-600">
                          {item.description}
                        </p>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          {item.timestamp}
                        </p>
                      </li>
                    ))}
                  </ol>
                )}

                {student.nextStepMessage && (
                  <div className="rounded-lg border border-slate-200 bg-[#FAF9F6] p-3.5 text-xs text-slate-700 space-y-1">
                    <p className="font-semibold text-[#111827]">
                      Advisor Note
                    </p>
                    <p>{student.nextStepMessage}</p>
                  </div>
                )}
              </section>
            </div>

            {/* Helpful Resources */}
            <section className="rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="font-serif text-lg font-semibold text-[#111827] mb-3">
                Planning Resources
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                {[
                  {
                    to: "/universities" as const,
                    label: "University Directory",
                    desc: `${universities.length} Italian institutions`,
                  },
                  {
                    to: "/deadlines" as const,
                    label: "Deadline Tracker",
                    desc: "All active calls & rounds",
                  },
                  {
                    to: "/scholarships" as const,
                    label: "DSU & Scholarships",
                    desc: "Regional agency directory",
                  },
                  {
                    to: "/cents-seat-tracker" as const,
                    label: "CEnT-S Seat Tracker",
                    desc: "CISIA live session monitor",
                  },
                  {
                    to: "/guides" as const,
                    label: "Student Guides",
                    desc: "Visa, CIMEA & arrival steps",
                  },
                ].map((link) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    className="group rounded-lg border border-slate-200 bg-[#FAF9F6] p-3.5 hover:border-[#D96B27]/60 transition-colors"
                  >
                    <p className="text-sm font-medium text-[#111827] group-hover:text-[#D96B27] flex items-center justify-between">
                      {link.label}
                      <ArrowRight className="h-3.5 w-3.5 opacity-60 group-hover:translate-x-0.5 transition-transform" />
                    </p>
                    <p className="text-xs text-slate-500 mt-1">{link.desc}</p>
                  </Link>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* MY APPLICATIONS TAB */}
        {activeTab === "applications" && (
          <PortalApplicationsSection
            student={student}
            liveCalls={liveCalls}
            mode="applications"
            onAddChoice={handleAddChoice}
            onRemoveSaved={handleRemoveSaved}
            onUpdateApplication={handleUpdateApplication}
            onRemoveApplication={handleRemoveApplication}
          />
        )}

        {/* SAVED UNIVERSITIES TAB */}
        {activeTab === "saved" && (
          <PortalApplicationsSection
            student={student}
            liveCalls={liveCalls}
            mode="saved"
            onAddChoice={handleAddChoice}
            onRemoveSaved={handleRemoveSaved}
            onUpdateApplication={handleUpdateApplication}
            onRemoveApplication={handleRemoveApplication}
          />
        )}

        {/* DOCUMENTS TAB */}
        {activeTab === "documents" && (
          <PortalDocumentsSection
            documents={documents}
            onSubmitExternalLink={handleSubmitExternalLink}
          />
        )}

        {/* DEADLINES TAB */}
        {activeTab === "deadlines" && (
          <section className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h2 className="font-serif text-2xl font-semibold text-[#111827]">
                  Application Deadlines
                </h2>
                <p className="text-sm text-slate-600">
                  {trackedSlugs.size > 0
                    ? "Showing open and upcoming rounds matching your saved and tracked universities."
                    : "Showing active rounds from the platform deadline tracker."}
                </p>
              </div>
              <Link
                to="/deadlines"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-[#111827] hover:border-[#D96B27]/50"
              >
                Open Full Deadlines Page
                <ArrowRight className="h-4 w-4 text-[#D96B27]" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {relevantDeadlines.map((call) => {
                const cat = classifyDeadline(call);
                const rem = daysLeft(call.close_date);
                const canonicalSlug = resolveCanonicalUniversitySlug(
                  call.university_slug
                );
                const matchedUni = bySlug(canonicalSlug);
                return (
                  <article
                    key={call.id}
                    className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="font-serif text-lg font-semibold text-[#111827]">
                          {call.university_name || call.university_slug}
                        </h3>
                        <span
                          className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusBadgeTone(cat)}`}
                        >
                          {DEADLINE_CATEGORY_LABEL[cat]}
                          {cat === "closing_soon" && rem !== null && rem >= 0
                            ? ` · ${rem}d`
                            : ""}
                        </span>
                      </div>
                      <p className="text-sm text-slate-600">{call.call_name}</p>
                      <div className="text-xs text-slate-500 flex flex-wrap gap-x-4 gap-y-1">
                        {call.open_date && (
                          <span>Opens: {formatDeadlineDate(call.open_date)}</span>
                        )}
                        {call.close_date && (
                          <span>
                            Closes: {formatDeadlineDate(call.close_date)}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs font-medium">
                      {matchedUni ? (
                        <Link
                          to="/universities/$slug"
                          params={{ slug: matchedUni.slug }}
                          className="text-[#D96B27] hover:underline"
                        >
                          University Dossier
                        </Link>
                      ) : (
                        <span className="text-slate-400">
                          External university call
                        </span>
                      )}
                      {call.portal_url && (
                        <a
                          href={call.portal_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-slate-700 hover:text-[#D96B27]"
                        >
                          Official Portal
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* PROFILE TAB */}
        {activeTab === "profile" && (
          <PortalProfileSection
            student={student}
            onSaveProfile={handleSaveProfile}
            onChangePassword={handleChangePassword}
          />
        )}
      </div>
    </main>
  );
}
