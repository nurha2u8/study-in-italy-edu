import { MAX_STUDENT_DOCUMENT_BYTES, type DocumentCategory } from "@/lib/student-documents";
import { formatFileSize, type StudentUploadedDocument } from "@/lib/student-journey";

/* ------------------------------------------------------------------ */
/* Upload transport                                                     */
/* ------------------------------------------------------------------ */

export type UploadOutcome =
  | { kind: "uploaded"; document: StudentUploadedDocument | undefined; deduplicated: boolean }
  | { kind: "error"; message: string; sessionExpired?: boolean; unavailable?: boolean };

/**
 * Sends one file to the existing private upload endpoint. The server authenticates the
 * session, validates the bytes, stores the file privately and records metadata only.
 * XMLHttpRequest is used solely to report upload progress.
 */
export function uploadStudentDocument(
  file: File,
  category: DocumentCategory,
  onProgress: (percent: number) => void,
): Promise<UploadOutcome> {
  return new Promise((resolve) => {
    const form = new FormData();
    form.append("category", category);
    form.append("file", file, file.name);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/portal/documents/upload");
    xhr.withCredentials = true;
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onerror = () => resolve({ kind: "error", message: "Network error. Check your connection and try again." });
    xhr.onload = () => {
      let body: { ok?: boolean; error?: string; deduplicated?: boolean; document?: StudentUploadedDocument } = {};
      try {
        body = JSON.parse(xhr.responseText || "{}");
      } catch {
        body = {};
      }
      if ((xhr.status === 200 || xhr.status === 201) && body.ok) {
        resolve({ kind: "uploaded", document: body.document, deduplicated: Boolean(body.deduplicated) });
        return;
      }
      if (xhr.status === 401) {
        resolve({ kind: "error", message: "Your session has expired. Sign in again to upload.", sessionExpired: true });
        return;
      }
      if (xhr.status === 503) {
        resolve({
          kind: "error",
          message: "Secure document storage is not available right now. You can share a link instead.",
          unavailable: true,
        });
        return;
      }
      if (xhr.status === 429) {
        resolve({ kind: "error", message: body.error || "Too many uploads. Please wait before trying again." });
        return;
      }
      resolve({ kind: "error", message: body.error || "The upload did not complete. Please try again." });
    };
    xhr.send(form);
  });
}

const EXTENSIONS = [".pdf", ".jpg", ".jpeg", ".png"];
export const DOCUMENT_ACCEPT = EXTENSIONS.join(",");

/** Client pre-check only; the server repeats size, type and content validation. */
export function precheckFile(file: File): string | null {
  const name = file.name.toLowerCase();
  if (!EXTENSIONS.some((ext) => name.endsWith(ext))) return "Choose a PDF, JPG or PNG file.";
  if (file.size === 0) return "That file is empty.";
  if (file.size > MAX_STUDENT_DOCUMENT_BYTES) {
    return `That file is ${formatFileSize(file.size)}; the limit is ${formatFileSize(MAX_STUDENT_DOCUMENT_BYTES)}.`;
  }
  return null;
}
