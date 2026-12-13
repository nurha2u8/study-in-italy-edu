import { useState, useMemo } from "react";
import { Link } from "@tanstack/react-router";
import { universities, bySlug } from "@/data/universities";
import { getUniversityImage } from "@/data/university-images";
import { getLiveUniversityFee, type CallRow } from "@/lib/deadlines";
import type {
  PaidStudent,
  UniversityApplicationCredential,
} from "@/lib/student-store";
import { APPLICATION_STATUS_GUIDANCE } from "@/lib/student-journey";
import {
  Building2,
  Plus,
  Trash2,
  ExternalLink,
  ArrowRight,
  MapPin,
} from "@/components/Icons";

const APPLICATION_STATUSES: UniversityApplicationCredential["status"][] = [
  "Draft",
  "Pending",
  "Submitted",
  "Under Evaluation",
  "Pre-enrolled",
  "Admitted",
  "Offer Received",
  "Waitlisted",
  "Rejected",
  "Visa In-Progress",
  "Visa Approved",
];

function getStatusPillClass(status: UniversityApplicationCredential["status"]): string {
  switch (status) {
    case "Admitted":
    case "Offer Received":
    case "Visa Approved":
    case "Pre-enrolled":
      return "border-[var(--status-success-border)] bg-[var(--status-success-bg)] text-[var(--status-success-fg)]";
    case "Submitted":
    case "Under Evaluation":
    case "Visa In-Progress":
      return "border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)]";
    case "Rejected":
      return "border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)]";
    default:
      return "border-[var(--border-subtle)] bg-[var(--background)] text-[var(--muted-foreground)]";
  }
}

interface PortalApplicationsSectionProps {
  student: PaidStudent;
  liveCalls: CallRow[];
  mode: "applications" | "saved";
  onAddChoice: (slug: string, subjectName: string) => Promise<void>;
  onRemoveSaved: (slug: string, subjectName: string) => Promise<void>;
  onUpdateApplication: (
    credId: string,
    patch: Partial<UniversityApplicationCredential>
  ) => Promise<void>;
  onRemoveApplication: (credId: string) => Promise<void>;
}

export function PortalApplicationsSection({
  student,
  liveCalls,
  mode,
  onAddChoice,
  onRemoveSaved,
  onUpdateApplication,
  onRemoveApplication,
}: PortalApplicationsSectionProps) {
  const [selectedSlug, setSelectedSlug] = useState("");
  const [degreeLevel, setDegreeLevel] = useState<"Bachelor" | "Master">(
    student.degreeLevel === "Bachelor" ? "Bachelor" : "Master"
  );
  const [selectedSubject, setSelectedSubject] = useState("");
  const [customSubject, setCustomSubject] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [editingCredId, setEditingCredId] = useState<string | null>(null);
  const [editDeadline, setEditDeadline] = useState("");
  const [editNotes, setEditNotes] = useState("");

  const sortedUniversities = useMemo(
    () => [...universities].sort((a, b) => a.name.localeCompare(b.name)),
    []
  );

  const activeUni = useMemo(
    () => (selectedSlug ? bySlug(selectedSlug) ?? null : null),
    [selectedSlug]
  );

  const availableSubjects = useMemo(() => {
    if (!activeUni) return [];
    return degreeLevel === "Bachelor" ? activeUni.bachelors || [] : activeUni.masters || [];
  }, [activeUni, degreeLevel]);

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeUni) return;
    const subjectName = (
      selectedSubject === "__custom__" ? customSubject : selectedSubject
    ).trim();
    if (!subjectName) return;
    setSubmitting(true);
    try {
      await onAddChoice(activeUni.slug, subjectName);
      setSelectedSubject("");
      setCustomSubject("");
    } finally {
      setSubmitting(false);
    }
  };

  if (mode === "saved") {
    const saved = student.selectedUniversities || [];
    return (
      <section aria-labelledby="saved-unis-heading" className="space-y-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2
              id="saved-unis-heading"
              className="font-display text-2xl font-extrabold tracking-[-0.02em] text-[var(--foreground)] sm:text-3xl"
            >
              Your shortlist
            </h2>
            <p className="mt-1 text-sm text-[var(--muted-foreground)]">
              Shortlisted Italian public universities synced to your student record.
            </p>
          </div>
          <Link
            to="/universities"
            className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-[var(--primary-text)] hover:underline"
          >
            Browse all {universities.length} universities
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {saved.length === 0 ? (
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-8 text-center">
            <Building2 className="mx-auto h-8 w-8 text-[var(--muted-foreground)]" />
            <h3 className="mt-3 font-display text-xl font-medium text-[var(--foreground)]">
              No saved universities yet
            </h3>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-[var(--muted-foreground)]">
              Explore the university directory or add a target university from My Applications to
              build your shortlist.
            </p>
            <Link
              to="/universities"
              className="mt-5 inline-flex min-h-12 items-center gap-2 rounded-full bg-[var(--primary)] px-5 py-2.5 text-sm font-bold text-white hover:bg-[var(--primary-hover)]"
            >
              Explore Universities
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {saved.map((item) => {
              const uni = bySlug(item.slug);
              const fee = getLiveUniversityFee(item.slug, uni?.fee ?? "", liveCalls);
              const imgMeta = getUniversityImage(item.slug);
              return (
                <article
                  key={`${item.slug}-${item.subjectName}`}
                  className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] flex flex-col justify-between"
                >
                  <div>
                    <div className="aspect-[16/9] w-full overflow-hidden bg-[var(--background)]">
                      <img
                        src={imgMeta.campusImage}
                        alt={imgMeta.alt || uni?.name || item.universityName}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="p-5">
                      <div className="text-xs font-medium uppercase tracking-wider text-[var(--primary-text)]">
                        {item.subjectName}
                      </div>
                      <h3 className="mt-1 font-display text-xl font-bold text-[var(--foreground)]">
                        {uni?.name ?? item.universityName}
                      </h3>
                      {uni && (
                        <div className="mt-2 flex items-center gap-1.5 text-xs text-[var(--muted-foreground)]">
                          <MapPin className="h-3.5 w-3.5 text-[var(--primary-text)]" />
                          {uni.city}, {uni.region}
                        </div>
                      )}
                      {fee?.label && (
                        <div className="mt-2 text-xs text-[var(--muted-foreground)]">
                          Recorded application fee: <strong className="text-[var(--foreground)]">{fee.label}</strong>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center justify-between border-t border-[var(--border-subtle)] px-5 py-3.5">
                    <Link
                      to="/universities/$slug"
                      params={{ slug: item.slug }}
                      className="inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold text-[var(--primary-text)] hover:underline"
                    >
                      View University Dossier
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => onRemoveSaved(item.slug, item.subjectName)}
                      className="inline-flex min-h-11 items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-[var(--muted-foreground)] hover:bg-[var(--status-danger-bg)] hover:text-[var(--status-danger-fg)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    );
  }

  const creds = student.universityCredentials || [];

  return (
    <section aria-labelledby="apps-tracker-heading" className="space-y-8">
      <div>
        <h2
          id="apps-tracker-heading"
          className="font-display text-2xl font-extrabold tracking-[-0.02em] text-[var(--foreground)] sm:text-3xl"
        >
          Your applications
        </h2>
        <p className="mt-1 text-sm text-[var(--muted-foreground)]">
          Add target universities and programmes, update application statuses, and keep notes synced
          to your portal record.
        </p>
      </div>

      {/* Add Application Form */}
      <form
        onSubmit={handleAddSubmit}
        className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-5 space-y-4"
      >
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--primary-text)]">
          <Plus className="h-4 w-4" />
          Add University Application
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label
              htmlFor="portal-add-uni"
              className="block text-xs font-medium text-[var(--foreground)]"
            >
              Italian Public University
            </label>
            <select
              id="portal-add-uni"
              value={selectedSlug}
              onChange={(e) => {
                setSelectedSlug(e.target.value);
                setSelectedSubject("");
              }}
              required
              className="mt-1.5 min-h-12 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-base sm:text-sm text-[var(--foreground)]"
            >
              <option value="">Select university…</option>
              {sortedUniversities.map((u) => (
                <option key={u.slug} value={u.slug}>
                  {u.name} ({u.city})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="portal-add-level"
              className="block text-xs font-medium text-[var(--foreground)]"
            >
              Degree Level
            </label>
            <select
              id="portal-add-level"
              value={degreeLevel}
              onChange={(e) => {
                setDegreeLevel(e.target.value as "Bachelor" | "Master");
                setSelectedSubject("");
              }}
              className="mt-1.5 min-h-12 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-base sm:text-sm text-[var(--foreground)]"
            >
              <option value="Bachelor">Bachelor&apos;s</option>
              <option value="Master">Master&apos;s</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="portal-add-subject"
              className="block text-xs font-medium text-[var(--foreground)]"
            >
              Programme / Subject
            </label>
            <select
              id="portal-add-subject"
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              disabled={!activeUni}
              required
              className="mt-1.5 min-h-12 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-base sm:text-sm text-[var(--foreground)] disabled:opacity-60"
            >
              <option value="">
                {activeUni ? "Select programme…" : "Select university first"}
              </option>
              {availableSubjects.map((subj) => (
                <option key={subj} value={subj}>
                  {subj}
                </option>
              ))}
              <option value="__custom__">Other / Custom Programme…</option>
            </select>
          </div>
        </div>

        {selectedSubject === "__custom__" && (
          <div>
            <label
              htmlFor="portal-custom-subject"
              className="block text-xs font-medium text-[var(--foreground)]"
            >
              Custom Programme Name
            </label>
            <input
              id="portal-custom-subject"
              type="text"
              value={customSubject}
              onChange={(e) => setCustomSubject(e.target.value)}
              placeholder="e.g. MSc Data Science & Engineering"
              required
              className="mt-1.5 min-h-12 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2 text-base sm:text-sm text-[var(--foreground)]"
            />
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting || !activeUni}
            className="inline-flex min-h-12 items-center gap-2 rounded-full bg-[var(--primary)] px-5 py-2.5 text-sm font-bold text-white hover:bg-[var(--primary-hover)] disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus-ring)]"
          >
            <Plus className="h-4 w-4" />
            {submitting ? "Saving…" : "Add Application"}
          </button>
        </div>
      </form>

      {/* Application Task Stack */}
      {creds.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-8 text-center">
          <p className="font-display text-xl font-medium text-[var(--foreground)]">
            No applications tracked yet
          </p>
          <p className="mt-1.5 text-sm text-[var(--muted-foreground)]">
            Use the form above to add your first target university and programme.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {creds.map((cred) => {
            const uni = bySlug(cred.universitySlug);
            const isEditing = editingCredId === cred.id;

            return (
              <article
                key={cred.id}
                className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-5 space-y-4"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${getStatusPillClass(
                          cred.status
                        )}`}
                      >
                        {cred.status}
                      </span>
                      {uni && (
                        <span className="text-xs text-[var(--muted-foreground)]">
                          {uni.city}, {uni.region}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2 font-display text-xl font-bold text-[var(--foreground)]">
                      {uni ? (
                        <Link
                          to="/universities/$slug"
                          params={{ slug: uni.slug }}
                          className="hover:text-[var(--primary-text)] hover:underline"
                        >
                          {uni.name}
                        </Link>
                      ) : (
                        cred.universityName
                      )}
                    </h3>
                    <p className="mt-0.5 text-sm font-medium text-[var(--muted-foreground)]">
                      {cred.subjectName}
                    </p>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--foreground)]">
                      <span className="font-semibold">Next: </span>
                      {APPLICATION_STATUS_GUIDANCE[cred.status] ?? "Keep this application up to date."}
                    </p>
                    {cred.userId && (
                      <p className="mt-1 text-xs text-[var(--muted-foreground)]">University portal login is on file with your adviser.</p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <label htmlFor={`status-${cred.id}`} className="text-xs font-semibold text-[var(--muted-foreground)]">
                      Status<span className="sr-only"> for {cred.subjectName}</span>
                    </label>
                    <select
                      id={`status-${cred.id}`}
                      value={cred.status}
                      onChange={(e) =>
                        onUpdateApplication(cred.id, {
                          status: e.target.value as UniversityApplicationCredential["status"],
                        })
                      }
                      className="min-h-11 rounded-xl border border-[var(--border-subtle)] bg-[var(--background)] px-3 py-1.5 text-base font-medium text-[var(--foreground)] sm:text-sm"
                    >
                      {APPLICATION_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {(cred.deadline || cred.notes) && !isEditing && (
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--background)] p-3.5 text-xs space-y-1 text-[var(--muted-foreground)]">
                    {cred.deadline && (
                      <div>
                        <span className="font-medium text-[var(--foreground)]">Deadline: </span>
                        {cred.deadline}
                      </div>
                    )}
                    {cred.notes && (
                      <div>
                        <span className="font-medium text-[var(--foreground)]">Notes: </span>
                        {cred.notes}
                      </div>
                    )}
                  </div>
                )}

                {isEditing && (
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--background)] p-4 space-y-3">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor={`edit-deadline-${cred.id}`}
                          className="block text-xs font-medium text-[var(--foreground)]"
                        >
                          Target Deadline Note
                        </label>
                        <input
                          id={`edit-deadline-${cred.id}`}
                          type="text"
                          value={editDeadline}
                          onChange={(e) => setEditDeadline(e.target.value)}
                          placeholder="e.g. 15 Mar 2027"
                          className="mt-1 min-h-11 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)] px-3 py-1.5 text-base text-[var(--foreground)] sm:text-sm"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor={`edit-notes-${cred.id}`}
                          className="block text-xs font-medium text-[var(--foreground)]"
                        >
                          Application Notes
                        </label>
                        <input
                          id={`edit-notes-${cred.id}`}
                          type="text"
                          value={editNotes}
                          onChange={(e) => setEditNotes(e.target.value)}
                          placeholder="Portal notes or round details"
                          className="mt-1 min-h-11 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)] px-3 py-1.5 text-base text-[var(--foreground)] sm:text-sm"
                        />
                      </div>
                    </div>
                    <div className="flex gap-2 justify-end">
                      <button
                        type="button"
                        onClick={() => setEditingCredId(null)}
                        className="min-h-11 rounded-lg border border-[var(--border-subtle)] px-3 py-1 text-xs font-medium text-[var(--muted-foreground)]"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await onUpdateApplication(cred.id, {
                            deadline: editDeadline,
                            notes: editNotes,
                          });
                          setEditingCredId(null);
                        }}
                        className="min-h-11 rounded-lg bg-[var(--primary)] px-3 py-1 text-xs font-medium text-white"
                      >
                        Save Notes
                      </button>
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3 text-xs">
                  <div className="flex items-center gap-3">
                    {cred.portalLink && (
                      <a
                        href={cred.portalLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-[var(--primary-text)] hover:underline"
                      >
                        Official Portal
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCredId(cred.id);
                        setEditDeadline(cred.deadline ?? "");
                        setEditNotes(cred.notes ?? "");
                      }}
                      className="font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:underline"
                    >
                      Edit Notes
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveApplication(cred.id)}
                    className="inline-flex min-h-11 items-center gap-1 rounded-lg px-2.5 py-1 font-medium text-[var(--muted-foreground)] hover:bg-[var(--status-danger-bg)] hover:text-[var(--status-danger-fg)]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
