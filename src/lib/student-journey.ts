import type { PaidStudent, StudentDocumentItem, UniversityApplicationCredential } from "@/lib/student-store";

/**
 * Presentation-only helpers for the student portal overview.
 * Everything here is derived from fields the portal already stores; nothing is
 * written back, and staff-owned fields (currentStage, checklist status) are never changed.
 */

type AppStatus = UniversityApplicationCredential["status"];

const SUBMITTED_OR_LATER: ReadonlySet<AppStatus> = new Set<AppStatus>([
  "Submitted",
  "Under Evaluation",
  "Pre-enrolled",
  "Admitted",
  "Offer Received",
  "Waitlisted",
  "Rejected",
  "Visa In-Progress",
  "Visa Approved",
]);

const OFFER_OR_LATER: ReadonlySet<AppStatus> = new Set<AppStatus>([
  "Pre-enrolled",
  "Admitted",
  "Offer Received",
  "Visa In-Progress",
  "Visa Approved",
]);

const VISA: ReadonlySet<AppStatus> = new Set<AppStatus>(["Visa In-Progress", "Visa Approved"]);

export function isChecklistItemDone(doc: StudentDocumentItem): boolean {
  return doc.status === "Verified" || doc.status === "Submitted" || Boolean(doc.driveUrl);
}

export interface ChecklistStats {
  total: number;
  done: number;
  verified: number;
  remaining: number;
}

export function checklistStats(documents: readonly StudentDocumentItem[]): ChecklistStats {
  const total = documents.length;
  const done = documents.filter(isChecklistItemDone).length;
  const verified = documents.filter((d) => d.status === "Verified").length;
  return { total, done, verified, remaining: Math.max(0, total - done) };
}

export type JourneyState = "done" | "current" | "upcoming";

export interface JourneyStep {
  id: "account" | "universities" | "documents" | "submitted" | "offer" | "visa";
  label: string;
  detail: string;
  state: JourneyState;
}

export function deriveJourney(
  student: Pick<PaidStudent, "universityCredentials">,
  documents: readonly StudentDocumentItem[],
): JourneyStep[] {
  const apps = student.universityCredentials ?? [];
  const docs = checklistStats(documents);
  const submitted = apps.filter((a) => SUBMITTED_OR_LATER.has(a.status)).length;
  const offers = apps.filter((a) => OFFER_OR_LATER.has(a.status)).length;
  const visa = apps.find((a) => VISA.has(a.status));

  const reached: Array<Omit<JourneyStep, "state"> & { done: boolean }> = [
    { id: "account", label: "Account ready", detail: "Your portal is set up.", done: true },
    {
      id: "universities",
      label: "Universities chosen",
      detail: apps.length > 0 ? `${apps.length} application${apps.length === 1 ? "" : "s"} tracked` : "Add your first university",
      done: apps.length > 0,
    },
    {
      id: "documents",
      label: "Documents ready",
      detail: docs.total > 0 ? `${docs.done} of ${docs.total} checklist items` : "No checklist yet",
      done: docs.total > 0 && docs.remaining === 0,
    },
    {
      id: "submitted",
      label: "Applications submitted",
      detail: submitted > 0 ? `${submitted} submitted` : "None submitted yet",
      done: submitted > 0,
    },
    {
      id: "offer",
      label: "Offer or admission",
      detail: offers > 0 ? `${offers} offer${offers === 1 ? "" : "s"} or admission${offers === 1 ? "" : "s"}` : "Waiting for results",
      done: offers > 0,
    },
    {
      id: "visa",
      label: "Visa",
      detail: visa ? visa.status : "After an offer",
      done: Boolean(visa && visa.status === "Visa Approved"),
    },
  ];

  const firstOpen = reached.findIndex((s) => !s.done);
  return reached.map(({ done, ...step }, i) => ({
    ...step,
    state: done ? "done" : i === firstOpen ? "current" : "upcoming",
  }));
}

export interface NextAction {
  id: string;
  title: string;
  detail: string;
  tab?: "applications" | "documents" | "profile" | "deadlines";
  source: "adviser" | "derived";
}

export function deriveNextActions(
  student: Pick<PaidStudent, "universityCredentials" | "nextStepMessage">,
  documents: readonly StudentDocumentItem[],
  rejectedUploads = 0,
): NextAction[] {
  const actions: NextAction[] = [];
  const apps = student.universityCredentials ?? [];
  const docs = checklistStats(documents);

  if (student.nextStepMessage?.trim()) {
    actions.push({
      id: "adviser",
      title: "From your adviser",
      detail: student.nextStepMessage.trim(),
      source: "adviser",
    });
  }
  if (rejectedUploads > 0) {
    actions.push({
      id: "reupload",
      title: `Replace ${rejectedUploads} document${rejectedUploads === 1 ? "" : "s"}`,
      detail: "Staff asked for a new copy. Read their note, then upload again.",
      tab: "documents",
      source: "derived",
    });
  }
  if (apps.length === 0) {
    actions.push({
      id: "add-app",
      title: "Add your first university",
      detail: "Choose a university and programme to start tracking your application.",
      tab: "applications",
      source: "derived",
    });
  }
  if (docs.remaining > 0) {
    actions.push({
      id: "docs",
      title: `Prepare ${docs.remaining} more document${docs.remaining === 1 ? "" : "s"}`,
      detail: `${docs.done} of ${docs.total} checklist items are done.`,
      tab: "documents",
      source: "derived",
    });
  }
  const drafts = apps.filter((a) => a.status === "Draft" || a.status === "Pending").length;
  if (drafts > 0) {
    actions.push({
      id: "drafts",
      title: `Finish ${drafts} draft application${drafts === 1 ? "" : "s"}`,
      detail: "Submit on the university portal, then mark it as Submitted here.",
      tab: "applications",
      source: "derived",
    });
  }
  return actions;
}

/** Short, factual guidance for each application status (no outcome promises). */
export const APPLICATION_STATUS_GUIDANCE: Record<AppStatus, string> = {
  Draft: "Complete the form on the university portal, then mark it Submitted.",
  Pending: "Finish any missing step on the portal, then mark it Submitted.",
  Submitted: "Wait for the evaluation; check the portal and your email regularly.",
  "Under Evaluation": "The university is reviewing it. Watch for interview or document requests.",
  "Pre-enrolled": "Pre-enrolment is recorded; continue with the visa steps.",
  Admitted: "Accept the offer on the portal if you want this place.",
  "Offer Received": "Read the offer and its deadline, then accept or decline on the portal.",
  Waitlisted: "Keep other applications going while you wait.",
  Rejected: "Focus on your other applications or the next intake round.",
  "Visa In-Progress": "Follow your visa appointment and document checklist.",
  "Visa Approved": "Plan your travel, accommodation and arrival steps.",
};

export type UploadReviewStatus = "pending_review" | "verified" | "rejected";

export interface StudentUploadedDocument {
  id: string;
  document_category: string;
  original_filename: string;
  mime_type: string;
  file_size_bytes: number;
  upload_status: string;
  review_status: UploadReviewStatus | string;
  review_note?: string | null;
  uploaded_at?: string | null;
  reviewed_at?: string | null;
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 KB";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
