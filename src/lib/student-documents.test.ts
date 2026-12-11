// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { signSessionToken } from "./portal-api";
import { handleStudentDocumentsApiRequest } from "./student-documents-api";

const TEST_ENV = {
  PORTAL_AUTH_SECRET: "test-portal-auth-secret-32-bytes-minimum",
  SUPABASE_URL: "https://example.supabase.co",
  SUPABASE_SERVICE_ROLE_KEY: "sb_secret_synthetic_key_for_test",
  GOOGLE_CLIENT_ID: "synthetic-client-id.apps.googleusercontent.com",
  GOOGLE_CLIENT_SECRET: "synthetic-client-secret",
  GOOGLE_REFRESH_TOKEN: "1//synthetic-refresh-token",
  GOOGLE_DRIVE_ROOT_FOLDER_ID: "root-folder-123",
};

const PDF_BYTES = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a]); // %PDF-1.4
const JPEG_BYTES = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46]);
const PNG_BYTES = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);

async function makeStudentCookie(studentId: string): Promise<string> {
  const token = await signSessionToken(
    {
      id: studentId,
      name: `Student ${studentId}`,
      email: `${studentId.toLowerCase()}@example.test`,
      role: "student",
      exp: Math.floor(Date.now() / 1000) + 3600,
    },
    TEST_ENV,
  );
  return `eb_portal_session=${token}`;
}

async function makeAdminCookie(): Promise<string> {
  const token = await signSessionToken(
    {
      id: "staff-admin-1",
      name: "Admin Staff",
      email: "admin@example.test",
      role: "admin",
      exp: Math.floor(Date.now() / 1000) + 3600,
    },
    TEST_ENV,
  );
  return `eb_portal_session=${token}`;
}

function makeUploadRequest(params: {
  cookie?: string;
  filename: string;
  mimeType: string;
  bytes: Uint8Array;
  category?: string;
  studentIdField?: string;
}): Request {
  const fd = new FormData();
  fd.set("category", params.category ?? "identity");
  if (params.studentIdField) {
    fd.set("studentId", params.studentIdField);
  }
  const blob = new Blob([params.bytes as BlobPart], { type: params.mimeType });
  fd.set("file", blob, params.filename);

  const headers = new Headers();
  if (params.cookie) headers.set("cookie", params.cookie);
  return new Request("https://it.alii.uk/api/portal/documents/upload", {
    method: "POST",
    headers,
    body: fd,
  });
}

describe("Task 12F.2 Student Documents & Personal Google Drive Upload", () => {
  const origFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = origFetch;
    vi.restoreAllMocks();
  });

  it("rejects unauthenticated upload and cross-student upload/list attempts", async () => {
    const unauth = await handleStudentDocumentsApiRequest(
      makeUploadRequest({ filename: "passport.pdf", mimeType: "application/pdf", bytes: PDF_BYTES }),
      TEST_ENV,
    );
    expect(unauth?.status).toBe(401);

    const cookieA = await makeStudentCookie("EB-STU-A");
    const crossUpload = await handleStudentDocumentsApiRequest(
      makeUploadRequest({
        cookie: cookieA,
        filename: "passport.pdf",
        mimeType: "application/pdf",
        bytes: PDF_BYTES,
        studentIdField: "EB-STU-B",
      }),
      TEST_ENV,
    );
    expect(crossUpload?.status).toBe(403);

    const crossList = await handleStudentDocumentsApiRequest(
      new Request("https://it.alii.uk/api/portal/documents?studentId=EB-STU-B", {
        headers: { cookie: cookieA },
      }),
      TEST_ENV,
    );
    expect(crossList?.status).toBe(403);
  });

  it("rejects invalid extensions, MIME mismatches, magic-byte spoofing, empty, and oversized files", async () => {
    const cookieA = await makeStudentCookie("EB-STU-A");

    // SVG rejected
    const svgRes = await handleStudentDocumentsApiRequest(
      makeUploadRequest({
        cookie: cookieA,
        filename: "evil.svg",
        mimeType: "image/svg+xml",
        bytes: new TextEncoder().encode("<svg></svg>"),
      }),
      TEST_ENV,
    );
    expect(svgRes?.status).toBe(415);

    // Extension/MIME mismatch rejected
    const mimeMismatch = await handleStudentDocumentsApiRequest(
      makeUploadRequest({
        cookie: cookieA,
        filename: "doc.pdf",
        mimeType: "image/png",
        bytes: PDF_BYTES,
      }),
      TEST_ENV,
    );
    expect(mimeMismatch?.status).toBe(415);

    // Magic-byte spoofing (.pdf with PNG bytes) rejected
    const magicMismatch = await handleStudentDocumentsApiRequest(
      makeUploadRequest({
        cookie: cookieA,
        filename: "fake.pdf",
        mimeType: "application/pdf",
        bytes: PNG_BYTES,
      }),
      TEST_ENV,
    );
    expect(magicMismatch?.status).toBe(415);

    // Empty file rejected
    const emptyRes = await handleStudentDocumentsApiRequest(
      makeUploadRequest({
        cookie: cookieA,
        filename: "empty.pdf",
        mimeType: "application/pdf",
        bytes: new Uint8Array(0),
      }),
      TEST_ENV,
    );
    expect(emptyRes?.status).toBe(400);

    // Oversized (>10 MiB) rejected
    const oversized = new Uint8Array(10 * 1024 * 1024 + 5);
    oversized.set(PDF_BYTES, 0);
    const bigRes = await handleStudentDocumentsApiRequest(
      makeUploadRequest({
        cookie: cookieA,
        filename: "huge.pdf",
        mimeType: "application/pdf",
        bytes: oversized,
      }),
      TEST_ENV,
    );
    expect(bigRes?.status).toBe(413);
  });

  it("fails closed when OAuth configuration is missing or refresh token is revoked", async () => {
    const cookieA = await makeStudentCookie("EB-STU-OAUTH");
    const { GOOGLE_REFRESH_TOKEN: _omit, ...missingOauthEnv } = TEST_ENV;

    const missingRes = await handleStudentDocumentsApiRequest(
      makeUploadRequest({
        cookie: cookieA,
        filename: "passport.pdf",
        mimeType: "application/pdf",
        bytes: PDF_BYTES,
      }),
      missingOauthEnv,
    );
    expect(missingRes?.status).toBe(503);

    globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/rest/v1/student_documents")) {
        return new Response("null", { status: 200, headers: { "Content-Type": "application/json" } });
      }
      if (url.includes("oauth2.googleapis.com/token")) {
        return new Response(JSON.stringify({ error: "invalid_grant" }), { status: 400 });
      }
      return new Response("{}", { status: 500 });
    }) as typeof fetch;

    const revokedRes = await handleStudentDocumentsApiRequest(
      makeUploadRequest({
        cookie: cookieA,
        filename: "passport.pdf",
        mimeType: "application/pdf",
        bytes: PDF_BYTES,
      }),
      TEST_ENV,
    );
    expect(revokedRes?.status).toBe(503);
    const revokedJson = await revokedRes?.json();
    expect(JSON.stringify(revokedJson)).not.toContain("synthetic-refresh-token");
  });

  it("uploads PDF/JPEG/PNG to private Drive folder, registers via RPC, and enforces no Drive ID in response", async () => {
    const cookieA = await makeStudentCookie("EB-STU-UPLOAD");
    const fetchCalls: Array<{ url: string; method: string; body?: string | undefined }> = [];

    globalThis.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = init?.method ?? "GET";
      fetchCalls.push({
        url,
        method,
        body: typeof init?.body === "string" ? init.body : undefined,
      });

      if (url.includes("/rest/v1/student_documents") && method === "GET" && url.includes("sha256_checksum")) {
        return new Response("null", { status: 200, headers: { "Content-Type": "application/json" } });
      }
      if (url.includes("oauth2.googleapis.com/token")) {
        return new Response(JSON.stringify({ access_token: "ya29.mock-access" }), { status: 200 });
      }
      if (url.includes("/rest/v1/student_drive_folders")) {
        return new Response("null", { status: 200, headers: { "Content-Type": "application/json" } });
      }
      if (url.includes("www.googleapis.com/drive/v3/files")) {
        return new Response(JSON.stringify({ id: "drv-folder-A" }), { status: 200 });
      }
      if (url.includes("/rest/v1/rpc/upsert_student_drive_folder")) {
        // Simulate concurrent race lost -> should delete candidate folder
        return new Response(
          JSON.stringify([{ drive_folder_id: "drv-folder-WINNER", created: false }]),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      if (url.includes("www.googleapis.com/upload/drive/v3/files")) {
        return new Response(JSON.stringify({ id: "drv-file-999", size: "9" }), { status: 200 });
      }
      if (url.includes("/rest/v1/rpc/register_student_document_with_outbox")) {
        return new Response(
          JSON.stringify([{ document_id: "doc-uuid-1", outbox_id: "out-uuid-1", deduplicated: false }]),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      if (url.includes("/rest/v1/student_documents") && method === "GET") {
        return new Response(
          JSON.stringify({
            id: "doc-uuid-1",
            document_category: "identity",
            original_filename: "passport.jpg",
            mime_type: "image/jpeg",
            file_size_bytes: JPEG_BYTES.byteLength,
            upload_status: "uploaded",
            review_status: "pending_review",
            uploaded_at: "2026-12-11T16:00:00Z",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      return new Response("{}", { status: 404 });
    }) as typeof fetch;

    const res = await handleStudentDocumentsApiRequest(
      makeUploadRequest({
        cookie: cookieA,
        filename: "../../passport.jpg",
        mimeType: "image/jpeg",
        bytes: JPEG_BYTES,
      }),
      TEST_ENV,
    );
    expect(res?.status).toBe(201);
    const body = await res?.json();
    expect(body.ok).toBe(true);
    expect(body.document.original_filename).toBe("passport.jpg");
    expect(JSON.stringify(body)).not.toContain("drv-file-999");
    expect(JSON.stringify(body)).not.toContain("drv-folder");

    // Verify redundant folder was deleted on race loss
    expect(
      fetchCalls.some((c) => c.method === "DELETE" && c.url.includes("drv-folder-A")),
    ).toBe(true);

    // Verify RPC payload stores Drive ID metadata only (no Drive URL or file bytes)
    const rpcCall = fetchCalls.find((c) =>
      c.url.includes("/rest/v1/rpc/register_student_document_with_outbox"),
    );
    expect(rpcCall?.body).toBeDefined();
    expect(rpcCall?.body).not.toContain("https://drive.google.com");
    expect(rpcCall?.body).not.toContain("googleapis.com");
  });

  it("compensates by deleting Drive file if Supabase registration fails, and enforces rate limit", async () => {
    const cookieA = await makeStudentCookie(`EB-STU-RATE-${Date.now()}`);
    const deletedIds: string[] = [];

    globalThis.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = init?.method ?? "GET";
      if (url.includes("/rest/v1/student_documents")) {
        return new Response("null", { status: 200, headers: { "Content-Type": "application/json" } });
      }
      if (url.includes("oauth2.googleapis.com/token")) {
        return new Response(JSON.stringify({ access_token: "ya29.mock-access" }), { status: 200 });
      }
      if (url.includes("/rest/v1/student_drive_folders")) {
        return new Response(JSON.stringify({ drive_folder_id: "drv-folder-1" }), { status: 200 });
      }
      if (url.includes("www.googleapis.com/upload/drive/v3/files")) {
        return new Response(JSON.stringify({ id: "drv-orphan-123" }), { status: 200 });
      }
      if (url.includes("/rest/v1/rpc/register_student_document_with_outbox")) {
        return new Response(JSON.stringify({ message: "DB error" }), { status: 500 });
      }
      if (method === "DELETE" && url.includes("www.googleapis.com/drive/v3/files/")) {
        deletedIds.push(url);
        return new Response("", { status: 204 });
      }
      return new Response("{}", { status: 500 });
    }) as typeof fetch;

    const failRes = await handleStudentDocumentsApiRequest(
      makeUploadRequest({
        cookie: cookieA,
        filename: "scan.png",
        mimeType: "image/png",
        bytes: PNG_BYTES,
      }),
      TEST_ENV,
    );
    expect(failRes?.status).toBe(500);
    expect(deletedIds.some((u) => u.includes("drv-orphan-123"))).toBe(true);

    // Exhaust FORM_SUBMISSION rate limit
    let rateLimited: Response | null = null;
    for (let i = 0; i < 15; i++) {
      const candidate = await handleStudentDocumentsApiRequest(
        makeUploadRequest({ cookie: cookieA, filename: "scan.png", mimeType: "image/png", bytes: PNG_BYTES }),
        TEST_ENV,
      );
      if (candidate?.status === 429) {
        rateLimited = candidate;
        break;
      }
    }
    expect(rateLimited?.status).toBe(429);
  });

  it("allows only admin/staff to stream documents through the Worker proxy with no-store headers", async () => {
    const studentCookie = await makeStudentCookie("EB-STU-A");
    const adminCookie = await makeAdminCookie();

    const studentDenied = await handleStudentDocumentsApiRequest(
      new Request("https://it.alii.uk/api/portal/admin/students/EB-STU-A/documents/doc-1/content", {
        headers: { cookie: studentCookie },
      }),
      TEST_ENV,
    );
    expect(studentDenied?.status).toBe(403);

    globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/rest/v1/student_documents")) {
        return new Response(
          JSON.stringify({
            id: "doc-1",
            student_id: "EB-STU-A",
            drive_file_id: "drv-private-1",
            original_filename: "passport.pdf",
            mime_type: "application/pdf",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      if (url.includes("oauth2.googleapis.com/token")) {
        return new Response(JSON.stringify({ access_token: "ya29.mock-access" }), { status: 200 });
      }
      if (url.includes("www.googleapis.com/drive/v3/files/drv-private-1?alt=media")) {
        return new Response(PDF_BYTES, { status: 200 });
      }
      return new Response("{}", { status: 404 });
    }) as typeof fetch;

    const adminRes = await handleStudentDocumentsApiRequest(
      new Request("https://it.alii.uk/api/portal/admin/students/EB-STU-A/documents/doc-1/content", {
        headers: { cookie: adminCookie },
      }),
      TEST_ENV,
    );
    expect(adminRes?.status).toBe(200);
    expect(adminRes?.headers.get("Cache-Control")).toBe("private, no-store");
    expect(adminRes?.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(adminRes?.headers.get("Content-Type")).toBe("application/pdf");
  });
});
