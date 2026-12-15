import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import type { StudentDocumentItem } from "@/lib/student-store";
import {
  ALLOWED_DOCUMENT_CATEGORIES,
  MAX_STUDENT_DOCUMENT_BYTES,
  type DocumentCategory,
} from "@/lib/student-documents";
import {
  checklistStats,
  formatFileSize,
  isChecklistItemDone,
  type StudentUploadedDocument,
} from "@/lib/student-journey";
import { DOCUMENT_ACCEPT, precheckFile, uploadStudentDocument } from "@/lib/student-document-upload";
import { AlertCircle, CheckCircle2, Clock, ExternalLink, FileText } from "@/components/Icons";
import { Upload } from "lucide-react";

const CATEGORY_LABEL: Record<DocumentCategory, string> = {
  identity: "Identity (passport)",
  academic: "Academic certificates and transcripts",
  language: "Language test",
  visa: "Visa",
  financial: "Financial",
  other: "Other",
};

function toUploadCategory(category: string | undefined): DocumentCategory {
  return (ALLOWED_DOCUMENT_CATEGORIES as readonly string[]).includes(category ?? "")
    ? (category as DocumentCategory)
    : "other";
}

type ReviewMeta = { label: string; cls: string };
const REVIEW_META = {
  pending_review: {
    label: "Waiting for review",
    cls: "border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)]",
  },
  verified: {
    label: "Approved",
    cls: "border-[var(--status-success-border)] bg-[var(--status-success-bg)] text-[var(--status-success-fg)]",
  },
  rejected: {
    label: "New copy needed",
    cls: "border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)]",
  },
} satisfies Record<string, ReviewMeta>;

function reviewMeta(status: string): ReviewMeta {
  return (REVIEW_META as Record<string, ReviewMeta>)[status] ?? REVIEW_META.pending_review;
}

const CHECKLIST_META = {
  Verified: { label: "Verified by staff", cls: REVIEW_META.verified.cls, Icon: CheckCircle2 },
  Submitted: { label: "Submitted", cls: REVIEW_META.pending_review.cls, Icon: Clock },
  Linked: { label: "Link shared", cls: REVIEW_META.pending_review.cls, Icon: Clock },
  Todo: {
    label: "To prepare",
    cls: "border-[var(--border-strong)] bg-[var(--surface)] text-[var(--foreground)]",
    Icon: Clock,
  },
} as const;

const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus-ring)]";
const fieldClass = `min-h-12 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 text-base text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] sm:text-sm ${focusRing}`;
const primaryButton = `inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[var(--primary)] px-5 text-sm font-bold text-white transition-colors hover:bg-[var(--primary-hover)] disabled:opacity-60 ${focusRing}`;
const secondaryButton = `inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-4 text-sm font-semibold text-[var(--foreground)] transition-colors hover:border-[var(--primary-text)] disabled:opacity-60 ${focusRing}`;

/* ------------------------------------------------------------------ */
/* Component                                                            */
/* ------------------------------------------------------------------ */

interface PortalDocumentsSectionProps {
  documents: StudentDocumentItem[];
  onSubmitExternalLink: (docId: string, driveUrl: string, notes: string) => Promise<void>;
  uploads: StudentUploadedDocument[];
  uploadsState: "loading" | "ready" | "unavailable" | "error";
  onUploaded: (doc?: StudentUploadedDocument) => void;
  onSessionExpired: () => void;
}

const FILTERS = ["all", "identity", "academic", "language", "visa"] as const;

export function PortalDocumentsSection({
  documents,
  onSubmitExternalLink,
  uploads,
  uploadsState,
  onUploaded,
  onSessionExpired,
}: PortalDocumentsSectionProps) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("all");
  const [draftLinks, setDraftLinks] = useState<Record<string, string>>({});
  const [draftNotes, setDraftNotes] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  const [category, setCategory] = useState<DocumentCategory>("identity");
  const [forItem, setForItem] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [storageDown, setStorageDown] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const uploadRef = useRef<HTMLDivElement | null>(null);
  const fileId = useId();
  const categoryId = useId();

  const stats = useMemo(() => checklistStats(documents), [documents]);
  const filtered = useMemo(
    () => (filter === "all" ? documents : documents.filter((d) => d.category === filter)),
    [documents, filter],
  );
  const uploadsByCategory = useMemo(() => {
    const map = new Map<string, StudentUploadedDocument[]>();
    for (const u of uploads) {
      const list = map.get(u.document_category) ?? [];
      list.push(u);
      map.set(u.document_category, list);
    }
    return map;
  }, [uploads]);

  const uploadEnabled = uploadsState === "ready" && !storageDown;
  const uploading = progress !== null;

  useEffect(() => {
    if (uploadsState === "unavailable") setStorageDown(true);
  }, [uploadsState]);

  const startUploadFor = useCallback((doc: StudentDocumentItem) => {
    setCategory(toUploadCategory(doc.category));
    setForItem(doc.title);
    setMessage(null);
    const reduce = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    uploadRef.current?.scrollIntoView?.({ behavior: reduce ? "auto" : "smooth", block: "start" });
    window.setTimeout(() => fileInputRef.current?.focus(), 250);
  }, []);

  const handleFile = (next: File | null) => {
    setMessage(null);
    if (!next) {
      setFile(null);
      return;
    }
    const problem = precheckFile(next);
    if (problem) {
      setFile(null);
      setMessage({ type: "error", text: problem });
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    setFile(next);
  };

  const handleUpload = async () => {
    if (!file) {
      setMessage({ type: "error", text: "Choose a file first." });
      return;
    }
    setMessage(null);
    setProgress(0);
    const result = await uploadStudentDocument(file, category, setProgress);
    setProgress(null);
    if (result.kind === "uploaded") {
      setMessage({
        type: "success",
        text: result.deduplicated
          ? "This exact file was already uploaded in this category, so nothing changed."
          : `${file.name} uploaded privately. Staff will review it.`,
      });
      setFile(null);
      setForItem(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      onUploaded(result.document);
      return;
    }
    setMessage({ type: "error", text: result.message });
    if (result.unavailable) setStorageDown(true);
    if (result.sessionExpired) onSessionExpired();
  };

  return (
    <section aria-labelledby="docs-heading" className="space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 id="docs-heading" className="font-display text-2xl font-extrabold tracking-[-0.02em] text-[var(--foreground)] sm:text-3xl">
            Documents
          </h2>
          <p className="mt-1 text-sm text-[var(--muted-foreground)]">
            {stats.done} of {stats.total} checklist items done · {stats.verified} verified by staff
          </p>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)] sm:w-56" aria-hidden="true">
          <div className="h-full rounded-full bg-[var(--primary)]" style={{ width: `${stats.total ? (stats.done / stats.total) * 100 : 0}%` }} />
        </div>
      </div>

      {/* Secure upload */}
      <div ref={uploadRef} className="scroll-mt-32 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary-text)]">
            <Upload aria-hidden="true" className="h-5 w-5" />
          </span>
          <div>
            <h3 className="font-display text-lg font-bold text-[var(--foreground)]">Upload a document</h3>
            <p className="mt-0.5 text-sm leading-relaxed text-[var(--muted-foreground)]">
              Files go to private storage that only Euro-Bangla staff can open. PDF, JPG or PNG, up to{" "}
              {formatFileSize(MAX_STUDENT_DOCUMENT_BYTES)}, one file at a time.
            </p>
          </div>
        </div>

        {uploadsState === "loading" ? (
          <p className="mt-5 text-sm text-[var(--muted-foreground)]">Checking document storage…</p>
        ) : !uploadEnabled ? (
          <div className="mt-5 flex gap-3 rounded-xl border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] p-4 text-sm text-[var(--foreground)]" data-testid="upload-unavailable">
            <AlertCircle aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-[var(--status-warning-fg)]" />
            <p>
              Secure uploads are not available right now. You can still share a link for each item below; staff mark
              items <em>Verified</em> only after reviewing them.
            </p>
          </div>
        ) : (
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={categoryId} className="mb-1.5 block text-sm font-semibold text-[var(--foreground)]">
                Document type
              </label>
              <select
                id={categoryId}
                value={category}
                onChange={(e) => setCategory(e.target.value as DocumentCategory)}
                disabled={uploading}
                className={fieldClass}
              >
                {ALLOWED_DOCUMENT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {CATEGORY_LABEL[c]}
                  </option>
                ))}
              </select>
              {forItem && <p className="mt-1.5 text-xs text-[var(--muted-foreground)]">For: {forItem}</p>}
            </div>
            <div>
              <label htmlFor={fileId} className="mb-1.5 block text-sm font-semibold text-[var(--foreground)]">
                File
              </label>
              <input
                ref={fileInputRef}
                id={fileId}
                type="file"
                accept={DOCUMENT_ACCEPT}
                disabled={uploading}
                onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
                className={`${fieldClass} py-2.5 file:mr-3 file:rounded-full file:border-0 file:bg-[var(--surface-subtle)] file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-[var(--foreground)]`}
              />
              {file && (
                <p className="mt-1.5 text-xs text-[var(--muted-foreground)]">
                  {file.name} · {formatFileSize(file.size)}
                </p>
              )}
            </div>
            <div className="sm:col-span-2">
              {uploading ? (
                <div aria-live="polite">
                  <div className="flex justify-between text-sm font-semibold text-[var(--foreground)]">
                    <span>Uploading…</span>
                    <span className="tabular-nums">{progress}%</span>
                  </div>
                  <div
                    role="progressbar"
                    aria-label="Upload progress"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={progress ?? 0}
                    className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--surface-subtle)]"
                  >
                    <div className="h-full rounded-full bg-[var(--primary)] transition-[width] motion-reduce:transition-none" style={{ width: `${progress}%` }} />
                  </div>
                </div>
              ) : (
                <button type="button" onClick={handleUpload} disabled={!file} className={`${primaryButton} w-full sm:w-auto`}>
                  <Upload aria-hidden="true" className="h-4 w-4" />
                  Upload privately
                </button>
              )}
            </div>
          </div>
        )}

        {message && (
          <p
            role={message.type === "error" ? "alert" : "status"}
            className={`mt-4 flex items-start gap-2 rounded-xl border p-3 text-sm ${
              message.type === "error"
                ? "border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)]"
                : "border-[var(--status-success-border)] bg-[var(--status-success-bg)] text-[var(--status-success-fg)]"
            }`}
          >
            {message.type === "error" ? (
              <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
            ) : (
              <CheckCircle2 aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
            )}
            {message.text}
          </p>
        )}
      </div>

      {/* Uploaded files */}
      {uploadsState === "ready" && (
        <div>
          <h3 className="font-display text-lg font-bold text-[var(--foreground)]">Your uploaded files</h3>
          {uploads.length === 0 ? (
            <p className="mt-2 text-sm text-[var(--muted-foreground)]">Nothing uploaded yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-[var(--border-subtle)] rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)]" data-testid="uploaded-files">
              {uploads.map((u) => {
                const meta = reviewMeta(u.review_status);
                return (
                  <li key={u.id} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex min-w-0 items-start gap-3">
                      <FileText aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-[var(--muted-foreground)]" />
                      <div className="min-w-0">
                        <p className="break-words text-sm font-semibold text-[var(--foreground)]">{u.original_filename}</p>
                        <p className="text-xs text-[var(--muted-foreground)]">
                          {CATEGORY_LABEL[toUploadCategory(u.document_category)]} · {formatFileSize(u.file_size_bytes)}
                          {u.uploaded_at ? ` · ${new Date(u.uploaded_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}` : ""}
                        </p>
                        {u.review_note && (
                          <p className="mt-1 text-sm text-[var(--foreground)]">
                            <span className="font-semibold">Staff note:</span> {u.review_note}
                          </p>
                        )}
                      </div>
                    </div>
                    <span className={`inline-flex shrink-0 items-center self-start rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.cls}`}>
                      {meta.label}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
      {uploadsState === "error" && (
        <p className="text-sm text-[var(--muted-foreground)]">Your uploaded files could not be loaded. Refresh the page to try again.</p>
      )}

      {/* Checklist */}
      <div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <h3 className="font-display text-lg font-bold text-[var(--foreground)]">Checklist</h3>
          <div role="group" aria-label="Filter checklist" className="flex flex-wrap gap-2">
            {FILTERS.map((f) => (
              <button
                key={f}
                type="button"
                aria-pressed={filter === f}
                onClick={() => setFilter(f)}
                className={`inline-flex min-h-10 items-center rounded-full border px-3.5 text-xs font-semibold capitalize transition-colors ${focusRing} ${
                  filter === f
                    ? "border-[var(--foreground)] bg-[var(--foreground)] text-[var(--background)]"
                    : "border-[var(--border-strong)] bg-[var(--surface)] text-[var(--foreground)] hover:border-[var(--primary-text)]"
                }`}
              >
                {f === "all" ? `All ${documents.length}` : f}
              </button>
            ))}
          </div>
        </div>

        <ul className="mt-4 space-y-3">
          {filtered.map((doc) => {
            const state = doc.status === "Verified" ? "Verified" : doc.status === "Submitted" ? "Submitted" : doc.driveUrl ? "Linked" : "Todo";
            const meta = CHECKLIST_META[state];
            const StatusIcon = meta.Icon;
            const inCategory = uploadsByCategory.get(toUploadCategory(doc.category))?.length ?? 0;
            const linkVal = draftLinks[doc.id] ?? doc.driveUrl ?? "";
            const notesVal = draftNotes[doc.id] ?? doc.notes ?? "";
            return (
              <li key={doc.id} className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-4 sm:p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[var(--muted-foreground)]">
                      {doc.category} · {doc.requiredFor}
                    </p>
                    <h4 className="mt-1 text-base font-bold text-[var(--foreground)]">{doc.title}</h4>
                    <p className="mt-0.5 text-sm leading-relaxed text-[var(--muted-foreground)]">{doc.description}</p>
                    {inCategory > 0 && !isChecklistItemDone(doc) && (
                      <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                        {inCategory} file{inCategory === 1 ? "" : "s"} uploaded in this category; staff will update this item after review.
                      </p>
                    )}
                  </div>
                  <span className={`inline-flex shrink-0 items-center gap-1.5 self-start rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.cls}`}>
                    <StatusIcon aria-hidden="true" className="h-3.5 w-3.5" />
                    {meta.label}
                  </span>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
                  {uploadEnabled && doc.status !== "Verified" && (
                    <button type="button" onClick={() => startUploadFor(doc)} className={secondaryButton}>
                      <Upload aria-hidden="true" className="h-4 w-4" />
                      Upload for this item
                    </button>
                  )}
                  {doc.driveUrl && (
                    <a href={doc.driveUrl} target="_blank" rel="noopener noreferrer" className={`inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-[var(--primary-text)] underline-offset-4 hover:underline ${focusRing}`}>
                      Open your shared link <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
                      <span className="sr-only">(opens in a new tab)</span>
                    </a>
                  )}
                </div>

                <details className="group mt-3 rounded-xl bg-[var(--surface-subtle)] [&_summary::-webkit-details-marker]:hidden">
                  <summary className={`flex min-h-11 cursor-pointer list-none items-center px-4 text-sm font-semibold text-[var(--foreground)] ${focusRing}`}>
                    {doc.driveUrl ? "Edit shared link or note" : "Share a link instead"}
                  </summary>
                  <div className="grid gap-3 px-4 pb-4 sm:grid-cols-12">
                    <div className="sm:col-span-5">
                      <label htmlFor={`doc-link-${doc.id}`} className="mb-1 block text-xs font-semibold text-[var(--foreground)]">
                        Cloud share link
                      </label>
                      <input
                        id={`doc-link-${doc.id}`}
                        type="url"
                        inputMode="url"
                        value={linkVal}
                        onChange={(e) => setDraftLinks((prev) => ({ ...prev, [doc.id]: e.target.value }))}
                        placeholder="https://drive.google.com/…"
                        className={fieldClass}
                      />
                    </div>
                    <div className="sm:col-span-5">
                      <label htmlFor={`doc-notes-${doc.id}`} className="mb-1 block text-xs font-semibold text-[var(--foreground)]">
                        Note for your adviser
                      </label>
                      <input
                        id={`doc-notes-${doc.id}`}
                        type="text"
                        value={notesVal}
                        onChange={(e) => setDraftNotes((prev) => ({ ...prev, [doc.id]: e.target.value }))}
                        placeholder="Optional"
                        className={fieldClass}
                      />
                    </div>
                    <div className="flex items-end sm:col-span-2">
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
                        className={`${secondaryButton} min-h-12 w-full`}
                      >
                        {savingId === doc.id ? "Saving…" : "Save"}
                      </button>
                    </div>
                    <p className="text-xs text-[var(--muted-foreground)] sm:col-span-12">
                      A link is not stored as an uploaded file. Make sure the link&apos;s sharing settings let your adviser open it.
                    </p>
                  </div>
                </details>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
