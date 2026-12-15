// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { signSessionToken } from "./portal-api";
import { MAX_DOCUMENT_UPLOAD_REQUEST_BYTES, MAX_STUDENT_DOCUMENT_BYTES } from "./student-documents";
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

  it("enforces upload body-size limits, stream caps, Content-Length validation, single-file rule, and malformed multipart rejection", async () => {
    // 1. Request exceeds total-body limit via Content-Length (rejected before reading stream)
    const cookieTotal = await makeStudentCookie("EB-STU-LIMIT-1");
    const overTotalRes = await handleStudentDocumentsApiRequest(
      new Request("https://it.alii.uk/api/portal/documents/upload", {
        method: "POST",
        headers: {
          cookie: cookieTotal,
          "content-type": "multipart/form-data; boundary=----testboundary",
          "content-length": String(MAX_DOCUMENT_UPLOAD_REQUEST_BYTES + 1),
        },
        body: "placeholder",
      }),
      TEST_ENV,
    );
    expect(overTotalRes?.status).toBe(413);

    // 2. Individual file exceeds 10 MiB limit (even when total multipart is <= MAX_DOCUMENT_UPLOAD_REQUEST_BYTES)
    const cookieFile = await makeStudentCookie("EB-STU-LIMIT-2");
    const oversizedPdf = new Uint8Array(MAX_STUDENT_DOCUMENT_BYTES + 1024);
    oversizedPdf.set(PDF_BYTES, 0);
    const overFileRes = await handleStudentDocumentsApiRequest(
      makeUploadRequest({
        cookie: cookieFile,
        filename: "huge.pdf",
        mimeType: "application/pdf",
        bytes: oversizedPdf,
      }),
      TEST_ENV,
    );
    expect(overFileRes?.status).toBe(413);

    // 3. Missing Content-Length with oversized streamed body (must abort mid-stream at 413)
    const cookieStream = await makeStudentCookie("EB-STU-LIMIT-3");
    let chunksPulled = 0;
    const oversizedStream = new ReadableStream<Uint8Array>({
      pull(controller) {
        chunksPulled++;
        if (chunksPulled > 25) {
          controller.close();
          return;
        }
        controller.enqueue(new Uint8Array(512 * 1024)); // 512 KiB chunks -> > 10.25 MiB at chunk 21
      },
    });
    const streamRes = await handleStudentDocumentsApiRequest(
      new Request("https://it.alii.uk/api/portal/documents/upload", {
        method: "POST",
        headers: {
          cookie: cookieStream,
          "content-type": "multipart/form-data; boundary=----streamboundary",
        },
        body: oversizedStream,
        duplex: "half",
      } as RequestInit),
      TEST_ENV,
    );
    expect(streamRes?.status).toBe(413);
    expect(chunksPulled).toBeLessThan(25);

    // 4a. Incorrect non-numeric Content-Length -> 400
    const badLenRes = await handleStudentDocumentsApiRequest(
      new Request("https://it.alii.uk/api/portal/documents/upload", {
        method: "POST",
        headers: {
          cookie: cookieStream,
          "content-type": "multipart/form-data; boundary=----b",
          "content-length": "not-a-number",
        },
        body: "abc",
      }),
      TEST_ENV,
    );
    expect(badLenRes?.status).toBe(400);

    // 4b. Spoofed small Content-Length with oversized streamed body -> 413
    const spoofedStream = new ReadableStream<Uint8Array>({
      start(controller) {
        for (let i = 0; i < 22; i++) {
          controller.enqueue(new Uint8Array(512 * 1024));
        }
        controller.close();
      },
    });
    const spoofedReq = new Request("https://it.alii.uk/api/portal/documents/upload", {
      method: "POST",
      headers: {
        cookie: cookieStream,
        "content-type": "multipart/form-data; boundary=----spoof",
      },
      body: spoofedStream,
      duplex: "half",
    } as RequestInit);
    // Inject spoofed small content-length via headers override wrapper
    const spoofedWithHeader = new Request(spoofedReq, {
      headers: {
        cookie: cookieStream,
        "content-type": "multipart/form-data; boundary=----spoof",
        "content-length": "128",
      },
    });
    const spoofedRes = await handleStudentDocumentsApiRequest(spoofedWithHeader, TEST_ENV);
    expect(spoofedRes?.status).toBe(413);

    // 5. Multiple file parts rejected
    const cookieMulti = await makeStudentCookie("EB-STU-LIMIT-5");
    const multiForm = new FormData();
    multiForm.set("category", "identity");
    multiForm.append("file", new File([PDF_BYTES], "a.pdf", { type: "application/pdf" }));
    multiForm.append("extraFile", new File([PNG_BYTES], "b.png", { type: "image/png" }));
    const multiRes = await handleStudentDocumentsApiRequest(
      new Request("https://it.alii.uk/api/portal/documents/upload", {
        method: "POST",
        headers: { cookie: cookieMulti },
        body: multiForm,
      }),
      TEST_ENV,
    );
    expect(multiRes?.status).toBe(400);

    // 6. Malformed multipart input -> 400
    const malformedRes = await handleStudentDocumentsApiRequest(
      new Request("https://it.alii.uk/api/portal/documents/upload", {
        method: "POST",
        headers: {
          cookie: cookieMulti,
          "content-type": "multipart/form-data; boundary=----brokenboundary",
        },
        body: "not-a-valid-multipart-payload",
      }),
      TEST_ENV,
    );
    expect(malformedRes?.status).toBe(400);
  });

  it("enforces student ownership on GET /api/portal/documents and single-use OAuth state without returning tokens", async () => {
    const cookieA = await makeStudentCookie("EB-STU-OWN-A");
    const crossList = await handleStudentDocumentsApiRequest(
      new Request("https://it.alii.uk/api/portal/documents?studentId=EB-STU-OWN-B", {
        headers: { cookie: cookieA },
      }),
      TEST_ENV,
    );
    expect(crossList?.status).toBe(403);

    const adminCookie = await makeAdminCookie();
    const startRes = await handleStudentDocumentsApiRequest(
      new Request("https://it.alii.uk/api/portal/admin/google-drive/oauth/start", {
        headers: { cookie: adminCookie },
      }),
      {
        ...TEST_ENV,
        GOOGLE_REDIRECT_URI: "https://it.alii.uk/api/portal/admin/google-drive/oauth/callback",
      },
    );
    expect(startRes?.status).toBe(200);
    const setCookie = startRes?.headers.get("Set-Cookie") ?? "";
    const stateMatch = setCookie.match(/eb_gdrive_oauth_state=([^;]+)/);
    expect(stateMatch?.[1]).toBeTruthy();

    globalThis.fetch = vi.fn(async () =>
      new Response(
        JSON.stringify({
          access_token: "ya29.never-return-me",
          refresh_token: "1//never-return-me",
          expires_in: 3600,
          scope: "https://www.googleapis.com/auth/drive.file",
        }),
        { status: 200 },
      ),
    ) as typeof fetch;

    const cbRes = await handleStudentDocumentsApiRequest(
      new Request(
        `https://it.alii.uk/api/portal/admin/google-drive/oauth/callback?state=${stateMatch![1]}&code=auth-code-123`,
        {
          headers: {
            cookie: `${adminCookie}; eb_gdrive_oauth_state=${stateMatch![1]}`,
          },
        },
      ),
      {
        ...TEST_ENV,
        GOOGLE_REDIRECT_URI: "https://it.alii.uk/api/portal/admin/google-drive/oauth/callback",
      },
    );
    expect(cbRes?.status).toBe(200);
    expect(cbRes?.headers.get("Set-Cookie")).toContain("Max-Age=0");
    const cbBody = await cbRes?.json();
    expect(cbBody.hasRefreshToken).toBe(true);
    expect(JSON.stringify(cbBody)).not.toContain("ya29.never-return-me");
    expect(JSON.stringify(cbBody)).not.toContain("1//never-return-me");
  });
});
