import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Compass,
  ExternalLink,
  Loader2,
  LogOut,
  Mail,
  MessageCircle,
  Phone,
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
} from "@/lib/deadlines";
import rawFallbackCalls from "@/data/calls.json";
import { PortalApplicationsSection } from "@/components/student-portal/PortalApplicationsSection";
import { PortalDocumentsSection } from "@/components/student-portal/PortalDocumentsSection";
import { PortalProfileSection } from "@/components/student-portal/PortalProfileSection";
import { PageVideoHero } from "@/components/PageVideoHero";
import { StatusBadge } from "@/components/ui/primitives";
import {
  checklistStats,
  deriveJourney,
  deriveNextActions,
  type StudentUploadedDocument,
} from "@/lib/student-journey";

const fallbackCalls = rawFallbackCalls as CallRow[];

export const Route = createFileRoute("/student")({
  ssr: false,
  component: StudentPortalPage,
});

type PortalTab = "overview" | "applications" | "documents" | "deadlines" | "profile";

const TABS: Array<{ id: PortalTab; label: string }> = [
  { id: "overview", label: "Overview" },
  { id: "applications", label: "Applications" },
  { id: "documents", label: "Documents" },
  { id: "deadlines", label: "Deadlines" },
  { id: "profile", label: "Profile" },
];

function readTabFromHash(): PortalTab {
  if (typeof window === "undefined") return "overview";
  const raw = window.location.hash.replace("#", "");
  // "saved" was a separate tab before T9; it now lives under Applications.
  if (raw === "saved") return "applications";
  return (TABS.some((t) => t.id === raw) ? raw : "overview") as PortalTab;
}

function isSessionExpiredMessage(text: string | undefined | null): boolean {
  return /session expired|unauthori[sz]ed/i.test(text ?? "");
}

const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus-ring)]";
const textLink = `inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-[var(--primary-text)] underline-offset-4 hover:underline ${focusRing}`;
const secondaryButton = `inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-4 text-sm font-semibold text-[var(--foreground)] transition-colors hover:border-[var(--primary-text)] disabled:opacity-60 ${focusRing}`;

function Panel({ title, action, children, className = "" }: { title: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-5 sm:p-6 ${className}`}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-lg font-bold text-[var(--foreground)]">{title}</h2>
        {action}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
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
  const [activeTab, setActiveTab] = useState<PortalTab>(readTabFromHash);
  const [liveCalls, setLiveCalls] = useState<CallRow[]>(fallbackCalls);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [uploads, setUploads] = useState<StudentUploadedDocument[]>([]);
  const [uploadsState, setUploadsState] = useState<"loading" | "ready" | "unavailable" | "error">("loading");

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
          if (isSessionExpiredMessage(res.error)) setSessionExpired(true);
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


  // ---- Private uploads list (own documents only; no Drive IDs are returned) ----
  const loadUploads = useCallback(async () => {
    try {
      const res = await fetch("/api/portal/documents", { credentials: "include" });
      if (res.status === 401) {
        setSessionExpired(true);
        setUploadsState("error");
        return;
      }
      if (res.status === 503) {
        setUploadsState("unavailable");
        return;
      }
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; documents?: StudentUploadedDocument[] };
      if (!res.ok || !data.ok) {
        setUploadsState("error");
        return;
      }
      setUploads(Array.isArray(data.documents) ? data.documents : []);
      setUploadsState("ready");
    } catch {
      setUploadsState("error");
    }
  }, []);

  useEffect(() => {
    if (student) void loadUploads();
    // Load once per signed-in student.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [student?.id]);

  const selectTab = (tab: PortalTab) => {
    setActiveTab(tab);
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", tab === "overview" ? window.location.pathname : `#${tab}`);
    }
  };

  const checklist = useMemo(() => checklistStats(documents), [documents]);
  const rejectedUploads = useMemo(() => uploads.filter((u) => u.review_status === "rejected"), [uploads]);
  const journey = useMemo(() => (student ? deriveJourney(student, documents) : []), [student, documents]);
  const nextActions = useMemo(
    () => (student ? deriveNextActions(student, documents, rejectedUploads.length) : []),
    [student, documents, rejectedUploads.length],
  );

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-6 py-24" role="status">
        <div className="flex items-center gap-3 text-sm text-[var(--muted-foreground)]">
          <Loader2 aria-hidden="true" className="h-5 w-5 text-[var(--primary-text)] motion-safe:animate-spin" />
          <span>Loading your student workspace…</span>
        </div>
      </div>
    );
  }

  if (authError || !student) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-6 py-24">
        <div className="w-full max-w-md space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-6">
          <p className="flex items-center gap-2 font-semibold text-[var(--status-danger-fg)]">
            <AlertCircle aria-hidden="true" className="h-5 w-5" />
            Session unavailable
          </p>
          <p className="text-sm text-[var(--muted-foreground)]">
            {authError || "Please sign in to access your Student Portal."}
          </p>
          <Link to="/login" className={secondaryButton}>
            Go to sign in <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </Link>
        </div>
      </div>
    );
  }

  const firstName = student.name.split(/\s+/)[0] || student.name;
  const apps = student.universityCredentials;
  const hasAdviser = Boolean(student.assignedConsultantName || student.assignedConsultantEmail || student.assignedConsultantPhone);
  const reviewedUploads = uploads.filter((u) => u.review_status !== "pending_review").slice(0, 3);

  return (
    <div className="pb-12">
      <PageVideoHero
        routePath="/student"
        headingAs="h1"
        compact
        titleOverride={`Welcome, ${firstName}`}
        subtitleOverride={`${student.degreeLevel === "Bachelor" ? "Bachelor's" : "Master's"} applicant${student.targetYear ? ` · intake ${student.targetYear}` : ""}`}
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <dl className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <div>
              <dt className="text-xs text-[var(--muted-foreground)]">Student ID</dt>
              <dd className="font-semibold tabular-nums text-[var(--foreground)]">{student.id}</dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--muted-foreground)]">Stage set by your adviser</dt>
              <dd className="font-semibold text-[var(--foreground)]" data-testid="staff-stage">
                {student.currentStage || "Onboarding"}
              </dd>
            </div>
          </dl>
          <div className="flex flex-wrap gap-2">
            <Link to="/universities" className={secondaryButton}>
              <Compass aria-hidden="true" className="h-4 w-4" />
              Universities
            </Link>
            <button type="button" onClick={handleLogout} disabled={loggingOut} className={secondaryButton}>
              <LogOut aria-hidden="true" className="h-4 w-4" />
              {loggingOut ? "Signing out…" : "Sign out"}
            </button>
          </div>
        </div>
      </PageVideoHero>

      {/* Section navigation: one pill row, sticky under the site header */}
      <nav
        aria-label="Student portal sections"
        className="sticky top-[61px] z-30 border-b border-[var(--border-subtle)] bg-[var(--background)]/95 backdrop-blur-md lg:top-[4.25rem]"
      >
        <ul className="mx-auto flex max-w-7xl gap-1.5 overflow-x-auto px-4 py-2.5 [scrollbar-width:none] sm:px-6 lg:px-8">
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            const count =
              tab.id === "applications" ? apps.length : tab.id === "documents" ? checklist.remaining : 0;
            return (
              <li key={tab.id} className="shrink-0">
                <button
                  type="button"
                  onClick={() => selectTab(tab.id)}
                  aria-current={active ? "page" : undefined}
                  className={`inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-sm font-semibold transition-colors ${focusRing} ${
                    active
                      ? "bg-[var(--foreground)] text-[var(--background)]"
                      : "text-[var(--foreground)] hover:bg-[var(--surface-subtle)]"
                  }`}
                >
                  {tab.label}
                  {count > 0 && (
                    <span
                      className={`rounded-full px-1.5 text-xs tabular-nums ${active ? "bg-white/20" : "bg-[var(--surface-subtle)]"}`}
                      aria-label={tab.id === "documents" ? `${count} to prepare` : `${count} tracked`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="mx-auto max-w-7xl space-y-6 px-4 pt-6 sm:px-6 lg:px-8 lg:pt-8">
        {sessionExpired && (
          <div role="alert" className="flex flex-col gap-3 rounded-2xl border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] p-4 text-sm text-[var(--status-danger-fg)] sm:flex-row sm:items-center sm:justify-between" data-testid="session-expired">
            <p className="flex items-start gap-2">
              <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
              Your session has expired, so changes cannot be saved. Sign in again to continue.
            </p>
            <Link to="/login" className={secondaryButton}>
              Sign in again
            </Link>
          </div>
        )}

        {feedback && !(feedback.type === "error" && sessionExpired && isSessionExpiredMessage(feedback.text)) && (
          <div
            role={feedback.type === "error" ? "alert" : "status"}
            className={`flex items-start justify-between gap-3 rounded-2xl border p-4 text-sm ${
              feedback.type === "success"
                ? "border-[var(--status-success-border)] bg-[var(--status-success-bg)] text-[var(--status-success-fg)]"
                : "border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)]"
            }`}
          >
            <p className="flex items-start gap-2">
              {feedback.type === "success" ? (
                <CheckCircle2 aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
              ) : (
                <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
              )}
              <span>{feedback.text}</span>
            </p>
            <button type="button" onClick={() => setFeedback(null)} className={`shrink-0 text-sm font-semibold underline ${focusRing}`}>
              Dismiss
            </button>
          </div>
        )}

        {saving && (
          <p className="flex items-center gap-2 text-sm text-[var(--muted-foreground)]" role="status">
            <Loader2 aria-hidden="true" className="h-4 w-4 text-[var(--primary-text)] motion-safe:animate-spin" />
            Saving your changes…
          </p>
        )}

        {/* OVERVIEW */}
        {activeTab === "overview" && (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-8">
              <section aria-labelledby="next-step-title" className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-5 sm:p-6">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--primary-text)]">Your next step</p>
                {nextActions.length === 0 ? (
                  <>
                    <h2 id="next-step-title" className="mt-2 font-display text-2xl font-extrabold text-[var(--foreground)]">
                      You&apos;re up to date.
                    </h2>
                    <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                      Your applications and checklist have nothing waiting on you. Check your deadlines and messages from your adviser.
                    </p>
                  </>
                ) : (
                  <>
                    <h2 id="next-step-title" className="mt-2 font-display text-2xl font-extrabold leading-tight text-[var(--foreground)]" data-testid="next-step">
                      {nextActions[0]!.source === "adviser" ? nextActions[0]!.detail : nextActions[0]!.title}
                    </h2>
                    {nextActions[0]!.source === "adviser" ? (
                      <p className="mt-1 text-sm font-semibold text-[var(--muted-foreground)]">Message from your adviser</p>
                    ) : (
                      <p className="mt-1 text-sm text-[var(--muted-foreground)]">{nextActions[0]!.detail}</p>
                    )}
                    {nextActions[0]!.tab && (
                      <button type="button" onClick={() => selectTab(nextActions[0]!.tab!)} className={`${textLink} mt-2`}>
                        Go to {nextActions[0]!.tab} <ArrowRight aria-hidden="true" className="h-4 w-4" />
                      </button>
                    )}
                    {nextActions.length > 1 && (
                      <ul className="mt-4 divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)]">
                        {nextActions.slice(1, 4).map((a) => (
                          <li key={a.id}>
                            <button
                              type="button"
                              onClick={() => a.tab && selectTab(a.tab)}
                              className={`flex min-h-12 w-full items-center justify-between gap-3 py-3 text-left ${focusRing}`}
                            >
                              <span>
                                <span className="block text-sm font-semibold text-[var(--foreground)]">{a.title}</span>
                                <span className="block text-xs text-[var(--muted-foreground)]">{a.detail}</span>
                              </span>
                              <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--primary-text)]" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </>
                )}
              </section>

              <section aria-labelledby="journey-title" className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-5 sm:p-6">
                <h2 id="journey-title" className="font-display text-lg font-bold text-[var(--foreground)]">
                  Where you stand
                </h2>
                <p className="mt-1 text-sm text-[var(--muted-foreground)]">Worked out from your applications and document checklist.</p>
                <ol className="mt-5 grid gap-x-4 sm:grid-cols-2 lg:grid-cols-3" data-testid="journey">
                  {journey.map((step, i) => (
                    <li key={step.id} className="flex gap-3 border-t border-[var(--border-subtle)] py-3">
                      <span
                        aria-hidden="true"
                        className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                          step.state === "done"
                            ? "bg-[var(--status-success-fg)] text-white"
                            : step.state === "current"
                              ? "border-2 border-[var(--primary)] text-[var(--primary-text)]"
                              : "border border-[var(--border-strong)] text-[var(--muted-foreground)]"
                        }`}
                      >
                        {step.state === "done" ? <Check className="h-4 w-4" /> : i + 1}
                      </span>
                      <span>
                        <span className="block text-sm font-semibold text-[var(--foreground)]">
                          {step.label}
                          <span className="sr-only">
                            {step.state === "done" ? " (done)" : step.state === "current" ? " (current step)" : " (not started)"}
                          </span>
                        </span>
                        <span className="block text-xs text-[var(--muted-foreground)]">{step.detail}</span>
                      </span>
                    </li>
                  ))}
                </ol>
              </section>

              <Panel
                title={apps.length > 0 ? "Deadlines for your universities" : "Upcoming deadlines"}
                action={
                  <button type="button" onClick={() => selectTab("deadlines")} className={textLink}>
                    All deadlines
                  </button>
                }
              >
                {relevantDeadlines.length === 0 ? (
                  <p className="text-sm text-[var(--muted-foreground)]">No open or upcoming rounds right now.</p>
                ) : (
                  <ul className="divide-y divide-[var(--border-subtle)]">
                    {relevantDeadlines.slice(0, 3).map((call) => {
                      const cat = classifyDeadline(call);
                      const rem = daysLeft(call.close_date);
                      return (
                        <li key={call.id} className="flex flex-col gap-1.5 py-3 sm:flex-row sm:items-center sm:justify-between">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[var(--foreground)]">{call.university_name || call.university_slug}</p>
                            <p className="truncate text-xs text-[var(--muted-foreground)]">
                              {call.call_name}
                              {call.close_date ? ` · closes ${formatDeadlineDate(call.close_date)}` : ""}
                            </p>
                          </div>
                          <StatusBadge tone={cat} className="self-start sm:self-auto">
                            {DEADLINE_CATEGORY_LABEL[cat]}
                            {cat === "closing_soon" && rem !== null && rem >= 0 ? ` · ${rem}d` : ""}
                          </StatusBadge>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </Panel>
            </div>

            <div className="space-y-6 lg:col-span-4">
              {hasAdviser && (
                <Panel title="Your adviser">
                  <p className="text-base font-semibold text-[var(--foreground)]">{student.assignedConsultantName || "Euro-Bangla adviser"}</p>
                  <ul className="mt-2 space-y-1">
                    {student.assignedConsultantEmail && (
                      <li>
                        <a href={`mailto:${student.assignedConsultantEmail}`} className={`${textLink} font-semibold`}>
                          <Mail aria-hidden="true" className="h-4 w-4" />
                          {student.assignedConsultantEmail}
                        </a>
                      </li>
                    )}
                    {student.assignedConsultantPhone && (
                      <li>
                        <a href={`tel:${student.assignedConsultantPhone}`} className={`${textLink} font-semibold`}>
                          <Phone aria-hidden="true" className="h-4 w-4" />
                          {student.assignedConsultantPhone}
                        </a>
                      </li>
                    )}
                  </ul>
                </Panel>
              )}

              <Panel title="Updates">
                {reviewedUploads.length === 0 && student.activityLogs.length === 0 ? (
                  <p className="text-sm text-[var(--muted-foreground)]">
                    Nothing yet. Staff reviews of your documents and milestones your adviser records appear here.
                  </p>
                ) : (
                  <ol className="space-y-3" data-testid="updates">
                    {reviewedUploads.map((u) => (
                      <li key={u.id} className="border-l-2 border-[var(--border-strong)] pl-3">
                        <p className="text-sm font-semibold text-[var(--foreground)]">
                          {u.review_status === "verified" ? "Document approved" : "New copy requested"}
                        </p>
                        <p className="break-words text-xs text-[var(--muted-foreground)]">
                          {u.original_filename}
                          {u.review_note ? ` — ${u.review_note}` : ""}
                        </p>
                      </li>
                    ))}
                    {student.activityLogs.slice(0, 5).map((item) => (
                      <li key={item.id} className="border-l-2 border-[var(--border-subtle)] pl-3">
                        <p className="text-sm font-semibold text-[var(--foreground)]">{item.title}</p>
                        <p className="text-xs text-[var(--muted-foreground)]">{item.description}</p>
                        <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">{item.timestamp}</p>
                      </li>
                    ))}
                  </ol>
                )}
              </Panel>

              <Panel title="Need help?">
                <p className="text-sm text-[var(--muted-foreground)]">Guides for visa, CIMEA and arrival, or a conversation with the helpline.</p>
                <div className="mt-2 flex flex-col">
                  <Link to="/guides" className={textLink}>
                    Student guides <ArrowRight aria-hidden="true" className="h-4 w-4" />
                  </Link>
                  <Link to="/consultation" className={textLink}>
                    <MessageCircle aria-hidden="true" className="h-4 w-4" /> Contact the helpline
                  </Link>
                </div>
              </Panel>
            </div>
          </div>
        )}

        {/* APPLICATIONS (tracker + shortlist) */}
        {activeTab === "applications" && (
          <div className="space-y-12">
            <PortalApplicationsSection
              student={student}
              liveCalls={liveCalls}
              mode="applications"
              onAddChoice={handleAddChoice}
              onRemoveSaved={handleRemoveSaved}
              onUpdateApplication={handleUpdateApplication}
              onRemoveApplication={handleRemoveApplication}
            />
            <PortalApplicationsSection
              student={student}
              liveCalls={liveCalls}
              mode="saved"
              onAddChoice={handleAddChoice}
              onRemoveSaved={handleRemoveSaved}
              onUpdateApplication={handleUpdateApplication}
              onRemoveApplication={handleRemoveApplication}
            />
          </div>
        )}

        {/* DOCUMENTS */}
        {activeTab === "documents" && (
          <PortalDocumentsSection
            documents={documents}
            onSubmitExternalLink={handleSubmitExternalLink}
            uploads={uploads}
            uploadsState={uploadsState}
            onUploaded={() => void loadUploads()}
            onSessionExpired={() => setSessionExpired(true)}
          />
        )}

        {/* DEADLINES */}
        {activeTab === "deadlines" && (
          <section aria-labelledby="deadlines-heading" className="space-y-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 id="deadlines-heading" className="font-display text-2xl font-extrabold tracking-[-0.02em] text-[var(--foreground)] sm:text-3xl">
                  Deadlines
                </h2>
                <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                  {trackedSlugs.size > 0
                    ? "Open and upcoming rounds for the universities you track."
                    : "Open and upcoming rounds from the deadline tracker."}
                </p>
              </div>
              <Link to="/deadlines" className={textLink}>
                All deadlines <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
            </div>
            {relevantDeadlines.length === 0 ? (
              <p className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-6 text-sm text-[var(--muted-foreground)]">
                No open or upcoming rounds right now.
              </p>
            ) : (
              <ul className="grid gap-4 md:grid-cols-2">
                {relevantDeadlines.map((call) => {
                  const cat = classifyDeadline(call);
                  const rem = daysLeft(call.close_date);
                  const matchedUni = bySlug(resolveCanonicalUniversitySlug(call.university_slug));
                  return (
                    <li key={call.id}>
                      <article className="flex h-full flex-col rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-5">
                        <div className="flex items-start justify-between gap-3">
                          <h3 className="font-display text-base font-bold text-[var(--foreground)]">{call.university_name || call.university_slug}</h3>
                          <StatusBadge tone={cat} className="shrink-0">
                            {DEADLINE_CATEGORY_LABEL[cat]}
                            {cat === "closing_soon" && rem !== null && rem >= 0 ? ` · ${rem}d` : ""}
                          </StatusBadge>
                        </div>
                        <p className="mt-1 text-sm text-[var(--muted-foreground)]">{call.call_name}</p>
                        <p className="mt-2 flex flex-wrap gap-x-4 text-xs text-[var(--muted-foreground)]">
                          {call.open_date && <span>Opens {formatDeadlineDate(call.open_date)}</span>}
                          {call.close_date && <span>Closes {formatDeadlineDate(call.close_date)}</span>}
                        </p>
                        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
                          {matchedUni ? (
                            <Link to="/universities/$slug" params={{ slug: matchedUni.slug }} className={textLink}>
                              University page
                            </Link>
                          ) : (
                            <span className="text-xs text-[var(--muted-foreground)]">External university call</span>
                          )}
                          {call.portal_url && (
                            <a href={call.portal_url} target="_blank" rel="noreferrer" className={textLink}>
                              Official portal <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
                              <span className="sr-only">(opens in a new tab)</span>
                            </a>
                          )}
                        </div>
                      </article>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        )}

        {/* PROFILE */}
        {activeTab === "profile" && (
          <PortalProfileSection student={student} onSaveProfile={handleSaveProfile} onChangePassword={handleChangePassword} />
        )}
      </div>
    </div>
  );
}
