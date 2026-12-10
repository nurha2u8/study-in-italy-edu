import { useState, useMemo } from "react";
import type { StudentDocumentItem } from "@/lib/student-store";
import { AlertCircle, CheckCircle2, Clock, ExternalLink, Send } from "@/components/Icons";

interface PortalDocumentsSectionProps {
  documents: StudentDocumentItem[];
  onSubmitExternalLink: (docId: string, driveUrl: string, notes: string) => Promise<void>;
}

const CATEGORIES = ["all", "identity", "academic", "language", "visa"] as const;

export function PortalDocumentsSection({
  documents,
  onSubmitExternalLink,
}: PortalDocumentsSectionProps) {
  const [categoryFilter, setCategoryFilter] = useState<(typeof CATEGORIES)[number]>("all");
  const [draftLinks, setDraftLinks] = useState<Record<string, string>>({});
  const [draftNotes, setDraftNotes] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  const filteredDocs = useMemo(
    () =>
      categoryFilter === "all"
        ? documents
        : documents.filter((d) => d.category === categoryFilter),
    [documents, categoryFilter]
  );

  return (
    <section aria-labelledby="docs-workspace-heading" className="space-y-6">
      <div>
        <h2
          id="docs-workspace-heading"
          className="font-serif text-2xl font-semibold text-[var(--ink-primary)]"
        >
          Document Preparation Workspace
        </h2>
        <p className="mt-1 text-sm text-[var(--ink-secondary)]">
          Track required documents for Italian admission and visa preparation.
        </p>
      </div>

      {/* Honest File Storage Limitation Notice */}
      <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-900">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
        <div>
          <strong>Secure In-Platform File Storage Not Yet Configured:</strong> Direct PDF/image
          uploads are disabled. You can attach an external Google Drive or cloud share link below
          for counselor reference—external links are <strong>not</strong> stored as uploaded files
          by this platform and are marked <em>Verified</em> only after authorized staff review.
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`min-h-[36px] rounded-full border px-3.5 py-1 text-xs font-medium capitalize transition ${
              categoryFilter === cat
                ? "border-[var(--ink-primary)] bg-[var(--ink-primary)] text-[var(--bg-canvas)]"
                : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            }`}
          >
            {cat === "all" ? `All (${documents.length})` : cat}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        {filteredDocs.map((doc) => {
          const linkVal = draftLinks[doc.id] ?? doc.driveUrl ?? "";
          const notesVal = draftNotes[doc.id] ?? doc.notes ?? "";
          const badge =
            doc.status === "Verified"
              ? {
                  label: "Staff Verified",
                  cls: "border-emerald-200 bg-emerald-50 text-emerald-800",
                  Icon: CheckCircle2,
                }
              : doc.driveUrl || doc.status === "Submitted"
                ? {
                    label: doc.status === "Submitted" ? "Submitted" : "External Link Provided",
                    cls: "border-amber-200 bg-amber-50 text-amber-900",
                    Icon: Clock,
                  }
                : {
                    label: "Pending",
                    cls: "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)]",
                    Icon: Clock,
                  };

          const StatusIcon = badge.Icon;

          return (
            <article
              key={doc.id}
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--ink-muted)]">
                    {doc.category} · {doc.requiredFor}
                  </div>
                  <h3 className="mt-1 font-serif text-lg font-semibold text-[var(--ink-primary)]">
                    {doc.title}
                  </h3>
                  <p className="mt-1 text-xs text-[var(--ink-secondary)]">{doc.description}</p>
                </div>

                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${badge.cls}`}
                >
                  <StatusIcon className="h-3.5 w-3.5" />
                  {badge.label}
                </span>
              </div>

              {doc.driveUrl && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-xs">
                  <span className="font-medium text-[var(--ink-secondary)]">
                    External link provided by student
                    {doc.submittedAt ? ` · ${doc.submittedAt}` : ""}
                  </span>
                  <a
                    href={doc.driveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[var(--primary)] hover:underline"
                  >
                    Open External Link
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              )}

              <div className="grid gap-2.5 sm:grid-cols-12">
                <div className="sm:col-span-5">
                  <label htmlFor={`doc-link-${doc.id}`} className="sr-only">
                    External cloud share link for {doc.title}
                  </label>
                  <input
                    id={`doc-link-${doc.id}`}
                    type="url"
                    value={linkVal}
                    onChange={(e) =>
                      setDraftLinks((prev) => ({ ...prev, [doc.id]: e.target.value }))
                    }
                    placeholder="Paste Google Drive / cloud share URL…"
                    className="min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs text-[var(--ink-primary)]"
                  />
                </div>
                <div className="sm:col-span-5">
                  <label htmlFor={`doc-notes-${doc.id}`} className="sr-only">
                    Notes for {doc.title}
                  </label>
                  <input
                    id={`doc-notes-${doc.id}`}
                    type="text"
                    value={notesVal}
                    onChange={(e) =>
                      setDraftNotes((prev) => ({ ...prev, [doc.id]: e.target.value }))
                    }
                    placeholder="Preparation notes for counselor…"
                    className="min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs text-[var(--ink-primary)]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <button
                    type="button"
                    disabled={savingId === doc.id}
                    onClick={async () => {
                      setSavingId(doc.id);
                      try {
                        await onSubmitExternalLink(doc.id, linkVal, notesVal);
                      } finally {
                        setSavingId(null);
                      }
                    }}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--primary)] px-3 py-2 text-xs font-medium text-white hover:opacity-95 disabled:opacity-60"
                  >
                    <Send className="h-3.5 w-3.5" />
                    {savingId === doc.id ? "Saving…" : "Save Link"}
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
