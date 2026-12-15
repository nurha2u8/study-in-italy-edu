export const MAX_STUDENT_DOCUMENT_BYTES = 10 * 1024 * 1024; // 10 MiB
export const MAX_MULTIPART_OVERHEAD_BYTES = 256 * 1024; // 256 KiB for boundaries and metadata fields
export const MAX_DOCUMENT_UPLOAD_REQUEST_BYTES =
  MAX_STUDENT_DOCUMENT_BYTES + MAX_MULTIPART_OVERHEAD_BYTES;

export const ALLOWED_DOCUMENT_CATEGORIES = [
  "academic",
  "identity",
  "language",
  "visa",
  "financial",
  "other",
] as const;

export type DocumentCategory = (typeof ALLOWED_DOCUMENT_CATEGORIES)[number];

export type AllowedDocumentMime = "application/pdf" | "image/jpeg" | "image/png";

const EXT_TO_MIME: Record<string, AllowedDocumentMime> = {
  ".pdf": "application/pdf",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
};

export interface ValidatedDocumentFile {
  sanitizedFilename: string;
  mimeType: AllowedDocumentMime;
  bytes: Uint8Array;
  sha256Hex: string;
  sizeBytes: number;
}

export class DocumentValidationError extends Error {
  public readonly status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.name = "DocumentValidationError";
    this.status = status;
  }
}

export function isAllowedDocumentCategory(val: string): val is DocumentCategory {
  return (ALLOWED_DOCUMENT_CATEGORIES as readonly string[]).includes(val);
}

export function sanitizeDocumentFilename(rawName: string): string {
  const base = rawName.split(/[/\\]/).pop() ?? "document";
  const cleaned = base
    .replace(/[^a-zA-Z0-9._-]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return (cleaned || "document").slice(0, 120);
}

export function detectMagicByteMime(bytes: Uint8Array): AllowedDocumentMime | null {
  if (bytes.byteLength >= 5) {
    // %PDF-
    if (
      bytes[0] === 0x25 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x44 &&
      bytes[3] === 0x46 &&
      bytes[4] === 0x2d
    ) {
      return "application/pdf";
    }
  }
  if (bytes.byteLength >= 3) {
    // JPEG FF D8 FF
    if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
      return "image/jpeg";
    }
  }
  if (bytes.byteLength >= 8) {
    // PNG 89 50 4E 47 0D 0A 1A 0A
    if (
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47 &&
      bytes[4] === 0x0d &&
      bytes[5] === 0x0a &&
      bytes[6] === 0x1a &&
      bytes[7] === 0x0a
    ) {
      return "image/png";
    }
  }
  return null;
}

export async function validateUploadedDocumentFile(params: {
  filename: string;
  declaredMimeType: string;
  bytes: Uint8Array;
}): Promise<ValidatedDocumentFile> {
  const sizeBytes = params.bytes.byteLength;
  if (sizeBytes === 0) {
    throw new DocumentValidationError("Uploaded file cannot be empty.", 400);
  }
  if (sizeBytes > MAX_STUDENT_DOCUMENT_BYTES) {
    throw new DocumentValidationError("File exceeds maximum allowed size of 10 MiB.", 413);
  }

  const sanitizedFilename = sanitizeDocumentFilename(params.filename);
  const dotIdx = sanitizedFilename.lastIndexOf(".");
  const ext = dotIdx >= 0 ? sanitizedFilename.slice(dotIdx).toLowerCase() : "";
  const expectedFromExt = EXT_TO_MIME[ext];
  if (!expectedFromExt) {
    throw new DocumentValidationError("Only PDF, JPG/JPEG, and PNG files are allowed.", 415);
  }

  const normalizedDeclared = params.declaredMimeType.trim().toLowerCase();
  if (normalizedDeclared && normalizedDeclared !== expectedFromExt) {
    // Allow image/pjpeg or empty? No, enforce exact MIME match to prevent spoofing
    throw new DocumentValidationError("Declared MIME type does not match file extension.", 415);
  }

  const detectedMime = detectMagicByteMime(params.bytes);
  if (!detectedMime || detectedMime !== expectedFromExt) {
    throw new DocumentValidationError("File content signature does not match declared file type.", 415);
  }

  const digest = await crypto.subtle.digest("SHA-256", params.bytes as BufferSource);
  const sha256Hex = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");

  return {
    sanitizedFilename,
    mimeType: detectedMime,
    bytes: params.bytes,
    sha256Hex,
    sizeBytes,
  };
}
