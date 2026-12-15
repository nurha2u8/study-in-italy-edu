// @vitest-environment node
import { afterEach, expect, it, vi } from "vitest";
import { readFile } from "node:fs/promises";
import {
  refreshGoogleAccessToken,
  resolveGoogleDriveConfig,
  uploadFileToDrive,
  RESUMABLE_CHUNK_BYTES,
  SIMPLE_UPLOAD_MAX_BYTES,
} from "./google-drive";
import { handleStudentDocumentsApiRequest } from "./student-documents-api";
import { signSessionToken } from "./portal-api";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
const config = {
  GOOGLE_CLIENT_ID: "synthetic-client",
  GOOGLE_CLIENT_SECRET: "synthetic-client-secret",
  GOOGLE_REFRESH_TOKEN: "synthetic-refresh",
  GOOGLE_DRIVE_ROOT_FOLDER_ID: "synthetic-root",
};

function stringValues(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (value instanceof Error) return [value.message, ...stringValues(value.cause)];
  if (Array.isArray(value)) return value.flatMap(stringValues);
  if (value && typeof value === "object") return Object.values(value).flatMap(stringValues);
  return [];
}

it("keeps OAuth refresh and multipart file bytes exclusively on mocked Google endpoints", async () => {
  const bytes = new TextEncoder().encode("%PDF-1.4 synthetic private content");
  const mocked = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input));
    if (url.hostname === "oauth2.googleapis.com") {
      const form = new URLSearchParams(String(init?.body));
      expect(form.get("refresh_token")).toBe(config.GOOGLE_REFRESH_TOKEN);
      expect(form.get("grant_type")).toBe("refresh_token");
      return Response.json({ access_token: "synthetic-access" });
    }
    expect(url.hostname).toBe("www.googleapis.com");
    expect(url.searchParams.get("uploadType")).toBe("multipart");
    expect(init?.headers).toMatchObject({ Authorization: "Bearer synthetic-access" });
    const body = new TextDecoder().decode(init?.body as Uint8Array);
    expect(body).toContain(new TextDecoder().decode(bytes));
    expect(body).not.toContain(config.GOOGLE_REFRESH_TOKEN);
    expect(body).not.toMatch(/anyoneWithLink|permissions|public/i);
    return Response.json({ id: "synthetic-file" });
  });
  vi.stubGlobal("fetch", mocked);
  const accessToken = await refreshGoogleAccessToken(resolveGoogleDriveConfig(config));
  expect(
    await uploadFileToDrive({
      accessToken,
      folderId: "synthetic-folder",
      filename: "synthetic.pdf",
      mimeType: "application/pdf",
      bytes,
    }),
  ).toEqual({ id: "synthetic-file", sizeBytes: bytes.length });
  expect(mocked).toHaveBeenCalledTimes(2);
});

it("sends large-file chunks only to a mocked Google resumable upload session", async () => {
  const bytes = new Uint8Array(SIMPLE_UPLOAD_MAX_BYTES + 1);
  let offset = 0;
  const mocked = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input));
    expect(url.hostname).toBe("www.googleapis.com");
    if (init?.method === "POST") {
      expect(url.searchParams.get("uploadType")).toBe("resumable");
      expect(JSON.parse(String(init.body))).toEqual({
        name: "synthetic.pdf",
        parents: ["synthetic-folder"],
      });
      return new Response(null, {
        status: 200,
        headers: { Location: "https://www.googleapis.com/upload/synthetic-session" },
      });
    }
    expect(url.pathname).toBe("/upload/synthetic-session");
    expect(init?.method).toBe("PUT");
    const chunk = init?.body as Uint8Array;
    expect(chunk.length).toBeLessThanOrEqual(RESUMABLE_CHUNK_BYTES);
    expect(init?.headers).toMatchObject({
      "Content-Range": `bytes ${offset}-${offset + chunk.length - 1}/${bytes.length}`,
    });
    offset += chunk.length;
    return offset < bytes.length
      ? new Response(null, { status: 308 })
      : Response.json({ id: "synthetic-large-file" });
  });
  vi.stubGlobal("fetch", mocked);
  expect(
    await uploadFileToDrive({
      accessToken: "synthetic-access",
      folderId: "synthetic-folder",
      filename: "synthetic.pdf",
      mimeType: "application/pdf",
      bytes,
    }),
  ).toEqual({ id: "synthetic-large-file", sizeBytes: bytes.length });
  expect(offset).toBe(bytes.length);
});

it("registers metadata only and returns no Drive identifier, credential or bytes after a mocked upload", async () => {
  const env = {
    ...config,
    PORTAL_AUTH_SECRET: "synthetic-test-portal-secret-32-bytes",
    SUPABASE_URL: "https://database.synthetic.invalid",
    SUPABASE_SERVICE_ROLE_KEY: "sb_secret_synthetic_test",
  };
  const student = "T050-SYNTHETIC-ONLY",
    bytes = new TextEncoder().encode("%PDF-1.4\nsynthetic private bytes");
  const session = await signSessionToken(
    {
      id: student,
      name: "Synthetic",
      email: "synthetic@example.invalid",
      role: "student",
      exp: Math.floor(Date.now() / 1000) + 3600,
    },
    env,
  );
  const registrations: Record<string, unknown>[] = [];
  const logs = [
    vi.spyOn(console, "error").mockImplementation(() => {}),
    vi.spyOn(console, "log").mockImplementation(() => {}),
    vi.spyOn(console, "warn").mockImplementation(() => {}),
  ];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input));
      if (url.hostname === "oauth2.googleapis.com")
        return Response.json({ access_token: "synthetic-access" });
      if (url.hostname === "www.googleapis.com") {
        expect(url.pathname).toBe("/upload/drive/v3/files");
        expect(new TextDecoder().decode(init?.body as Uint8Array)).toContain(
          new TextDecoder().decode(bytes),
        );
        return Response.json({ id: "synthetic-private-drive-file" });
      }
      expect(url.hostname).toBe("database.synthetic.invalid");
      const payload = typeof init?.body === "string" ? init.body : "";
      for (const forbidden of [
        config.GOOGLE_REFRESH_TOKEN,
        config.GOOGLE_CLIENT_SECRET,
        "synthetic-access",
        new TextDecoder().decode(bytes),
      ])
        for (const value of stringValues(payload ? JSON.parse(payload) : null))
          expect(value).not.toContain(forbidden);
      if (url.pathname.endsWith("/rpc/register_student_document_with_outbox")) {
        const body = JSON.parse(payload);
        registrations.push(body);
        expect(Object.keys(body).sort()).toEqual([
          "p_document_category",
          "p_drive_file_id",
          "p_file_size_bytes",
          "p_idempotency_key",
          "p_mime_type",
          "p_original_filename",
          "p_sha256_checksum",
          "p_student_id",
        ]);
        expect(body.p_drive_file_id).toBe("synthetic-private-drive-file");
        expect(body.p_idempotency_key).toMatch(/^[0-9a-f]{64}$/);
        return Response.json([
          { document_id: "synthetic-document", outbox_id: "synthetic-outbox", deduplicated: false },
        ]);
      }
      if (url.pathname.endsWith("/student_drive_folders"))
        return Response.json({ drive_folder_id: "synthetic-private-folder" });
      if (url.pathname.endsWith("/student_documents")) return Response.json(null);
      throw new Error("Unexpected mocked destination");
    }),
  );
  const form = new FormData();
  form.set("category", "academic");
  form.set("file", new Blob([bytes], { type: "application/pdf" }), "synthetic.pdf");
  const response = await handleStudentDocumentsApiRequest(
    new Request("https://study.synthetic.invalid/api/portal/documents/upload", {
      method: "POST",
      headers: { cookie: `eb_portal_session=${session}` },
      body: form,
    }),
    env,
  );
  expect(response?.status).toBe(201);
  expect(registrations).toHaveLength(1);
  const publicBody: unknown = await response!.json();
  const privateStrings = stringValues([publicBody, logs.map((log) => log.mock.calls)]);
  for (const secret of [
    "synthetic-private-drive-file",
    "synthetic-private-folder",
    config.GOOGLE_REFRESH_TOKEN,
    config.GOOGLE_CLIENT_SECRET,
    "synthetic-access",
    new TextDecoder().decode(bytes),
  ]) {
    for (const value of privateStrings) expect(value).not.toContain(secret);
  }
  const source = await readFile("src/lib/student-documents-api.ts", "utf8");
  expect(source).not.toMatch(/supabase\.storage|upload.*supabase\.co/i);
  // Notification privacy and actual SQL history are also checked by outbox tests; metadata IDs stay private.
});
