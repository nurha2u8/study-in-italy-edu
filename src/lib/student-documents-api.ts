import {
  buildGoogleOAuthAuthorizeUrl,
  createPrivateStudentFolder,
  deleteDriveFileOrFolder,
  exchangeGoogleOAuthCode,
  fetchDriveFileStream,
  GoogleDriveApiError,
  GoogleDriveAuthError,
  GoogleDriveConfigError,
  refreshGoogleAccessToken,
  resolveGoogleDriveConfig,
  resolveGoogleOAuthClientConfig,
  uploadFileToDrive,
} from "./google-drive";
import { parseSessionCookie, verifySessionToken } from "./portal-api";
import { checkRateLimit, SECURITY_TIERS } from "./rate-limiter";
import { readLimitedBody, RequestBodyError } from "./request-security";
import { getServerEnv } from "./server-env";
import {
  DocumentValidationError,
  isAllowedDocumentCategory,
  MAX_DOCUMENT_UPLOAD_REQUEST_BYTES,
  sanitizeDocumentFilename,
  validateUploadedDocumentFile,
} from "./student-documents";
import { createSupabaseServerClient, SupabaseConfigError } from "./supabase-server";

const OAUTH_STATE_COOKIE = "eb_gdrive_oauth_state";

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

function parseCookieValue(request: Request, name: string): string | null {
  const cookieHeader = request.headers.get("cookie") ?? "";
  for (const part of cookieHeader.split(";")) {
    const [k, ...rest] = part.trim().split("=");
    if (k === name) {
      return decodeURIComponent(rest.join("="));
    }
  }
  return null;
}

async function resolveOrCreateStudentDriveFolder(params: {
  supabase: ReturnType<typeof createSupabaseServerClient>;
  accessToken: string;
  rootFolderId: string;
  studentId: string;
}): Promise<string> {
  const { data: existing, error: selectErr } = await params.supabase
    .from("student_drive_folders")
    .select("drive_folder_id")
    .eq("student_id", params.studentId)
    .maybeSingle();

  if (selectErr) {
    throw new Error(`Folder lookup failed: ${selectErr.message}`);
  }
  if (existing?.drive_folder_id) {
    return existing.drive_folder_id;
  }

  const candidateFolderId = await createPrivateStudentFolder({
    accessToken: params.accessToken,
    rootFolderId: params.rootFolderId,
    studentId: params.studentId,
  });

  const { data: rpcRows, error: rpcErr } = await params.supabase.rpc(
    "upsert_student_drive_folder",
    {
      p_student_id: params.studentId,
      p_drive_folder_id: candidateFolderId,
    },
  );

  if (rpcErr || !rpcRows || rpcRows.length === 0) {
    await deleteDriveFileOrFolder(params.accessToken, candidateFolderId);
    throw new Error(`Folder mapping RPC failed: ${rpcErr?.message ?? "empty result"}`);
  }

  const row = rpcRows[0]!;
  if (!row.created && row.drive_folder_id !== candidateFolderId) {
    // Lost concurrent folder-creation race; remove redundant Drive folder
    await deleteDriveFileOrFolder(params.accessToken, candidateFolderId);
  }
  return row.drive_folder_id;
}

export async function handleStudentDocumentsApiRequest(
  request: Request,
  env?: Record<string, unknown>,
): Promise<Response | null> {
  const url = new URL(request.url);
  const path = url.pathname;

  // 1. POST /api/portal/documents/upload (Authenticated student upload)
  if (path === "/api/portal/documents/upload" && request.method === "POST") {
    const rawCookie = parseSessionCookie(request);
    const session = rawCookie ? await verifySessionToken(rawCookie, env) : null;
    if (!session) {
      return json({ ok: false, error: "Unauthorized" }, 401);
    }
    if (session.role !== "student") {
      return json({ ok: false, error: "Only students may upload student documents here." }, 403);
    }

    const limit = checkRateLimit(`doc-upload:${session.id}`, SECURITY_TIERS.FORM_SUBMISSION);
    if (!limit.allowed) {
      return json(
        { ok: false, error: "Too many uploads. Please wait before trying again." },
        429,
      );
    }

    const contentType = request.headers.get("content-type") ?? "";
    if (!contentType.toLowerCase().includes("multipart/form-data")) {
      return json({ ok: false, error: "Content-Type must be multipart/form-data." }, 400);
    }

    let limitedBody: ArrayBuffer;
    try {
      limitedBody = await readLimitedBody(request, MAX_DOCUMENT_UPLOAD_REQUEST_BYTES, 20_000);
    } catch (err) {
      if (err instanceof RequestBodyError) {
        return json({ ok: false, error: err.message }, err.status);
      }
      return json({ ok: false, error: "Invalid request body." }, 400);
    }

    let formData: FormData;
    try {
      const boundedHeaders = new Headers({ "content-type": contentType });
      const boundedRequest = new Request(request.url, {
        method: "POST",
        headers: boundedHeaders,
        body: limitedBody,
      });
      formData = await boundedRequest.formData();
    } catch {
      return json({ ok: false, error: "Invalid multipart form-data request." }, 400);
    }

    const untrustedStudentId = formData.get("studentId");
    if (typeof untrustedStudentId === "string" && untrustedStudentId.trim() && untrustedStudentId.trim() !== session.id) {
      return json({ ok: false, error: "Forbidden: cannot upload documents for another student." }, 403);
    }

    const rawCategory = String(formData.get("category") ?? "").trim().toLowerCase();
    if (!isAllowedDocumentCategory(rawCategory)) {
      return json({ ok: false, error: "Invalid document category." }, 400);
    }

    let filePartCount = 0;
    for (const [, entry] of formData.entries()) {
      if (typeof entry !== "string" && typeof entry.arrayBuffer === "function") {
        filePartCount++;
      }
    }
    if (filePartCount > 1) {
      return json({ ok: false, error: "Only one file may be uploaded per request." }, 400);
    }

    const fileEntry = formData.get("file");
    if (!fileEntry || typeof fileEntry === "string" || typeof fileEntry.arrayBuffer !== "function") {
      return json({ ok: false, error: "Missing file field in multipart request." }, 400);
    }

    let validated;
    try {
      const buf = new Uint8Array(await fileEntry.arrayBuffer());
      validated = await validateUploadedDocumentFile({
        filename: fileEntry.name || "document",
        declaredMimeType: fileEntry.type || "",
        bytes: buf,
      });
    } catch (err) {
      if (err instanceof DocumentValidationError) {
        return json({ ok: false, error: err.message }, err.status);
      }
      return json({ ok: false, error: "Invalid document upload." }, 400);
    }

    let supabase: ReturnType<typeof createSupabaseServerClient>;
    let driveConfig: ReturnType<typeof resolveGoogleDriveConfig>;
    try {
      supabase = createSupabaseServerClient(env);
      driveConfig = resolveGoogleDriveConfig(env);
    } catch (err) {
      if (err instanceof SupabaseConfigError || err instanceof GoogleDriveConfigError) {
        return json({ ok: false, error: "Document storage service is not configured." }, 503);
      }
      return json({ ok: false, error: "Service unavailable." }, 503);
    }

    // Check idempotent duplicate before touching Google Drive
    const { data: existingDoc } = await supabase
      .from("student_documents")
      .select("id, document_category, original_filename, mime_type, file_size_bytes, upload_status, review_status, uploaded_at")
      .eq("student_id", session.id)
      .eq("document_category", rawCategory)
      .eq("sha256_checksum", validated.sha256Hex)
      .is("deleted_at", null)
      .maybeSingle();

    if (existingDoc) {
      return json({ ok: true, deduplicated: true, document: existingDoc }, 200);
    }

    let accessToken: string;
    try {
      accessToken = await refreshGoogleAccessToken(driveConfig);
    } catch (err) {
      if (err instanceof GoogleDriveAuthError) {
        return json({ ok: false, error: "Google Drive authorization failed." }, 503);
      }
      return json({ ok: false, error: "Google Drive unavailable." }, 503);
    }

    let uploadedDriveId = "";
    try {
      const folderId = await resolveOrCreateStudentDriveFolder({
        supabase,
        accessToken,
        rootFolderId: driveConfig.rootFolderId,
        studentId: session.id,
      });

      const uploaded = await uploadFileToDrive({
        accessToken,
        folderId,
        filename: validated.sanitizedFilename,
        mimeType: validated.mimeType,
        bytes: validated.bytes,
      });
      uploadedDriveId = uploaded.id;

      const registrationIdentity = new TextEncoder().encode(JSON.stringify([session.id, rawCategory, validated.sha256Hex]));
      const registrationDigest = await crypto.subtle.digest("SHA-256", registrationIdentity);
      const idempotencyKey = Array.from(new Uint8Array(registrationDigest), (byte) => byte.toString(16).padStart(2, "0")).join("");
      const { data: rpcResult, error: rpcError } = await supabase.rpc(
        "register_student_document_with_outbox",
        {
          p_student_id: session.id,
          p_document_category: rawCategory,
          p_drive_file_id: uploadedDriveId,
          p_original_filename: validated.sanitizedFilename,
          p_mime_type: validated.mimeType,
          p_file_size_bytes: validated.sizeBytes,
          p_sha256_checksum: validated.sha256Hex,
          p_idempotency_key: idempotencyKey,
        },
      );

      if (rpcError || !rpcResult || rpcResult.length === 0) {
        throw new Error(rpcError?.message ?? "Document registration RPC failed");
      }

      const reg = rpcResult[0]!;
      if (reg.deduplicated) {
        await deleteDriveFileOrFolder(accessToken, uploadedDriveId);
      }

      const { data: savedDoc } = await supabase
        .from("student_documents")
        .select("id, document_category, original_filename, mime_type, file_size_bytes, upload_status, review_status, uploaded_at")
        .eq("id", reg.document_id)
        .eq("student_id", session.id)
        .single();

      return json(
        {
          ok: true,
          deduplicated: reg.deduplicated,
          document: savedDoc ?? {
            id: reg.document_id,
            document_category: rawCategory,
            original_filename: validated.sanitizedFilename,
            mime_type: validated.mimeType,
            file_size_bytes: validated.sizeBytes,
            upload_status: "uploaded",
            review_status: "pending_review",
          },
        },
        reg.deduplicated ? 200 : 201,
      );
    } catch (err) {
      if (uploadedDriveId) {
        const deleted = await deleteDriveFileOrFolder(accessToken, uploadedDriveId);
        console.error(
          `[student-documents] Registration failed after Drive upload for ${session.id}; compensation delete=${deleted}`,
        );
      }
      if (err instanceof GoogleDriveApiError) {
        return json({ ok: false, error: "Document upload to storage failed." }, 502);
      }
      return json({ ok: false, error: "Failed to register uploaded document." }, 500);
    }
  }

  // 2. GET /api/portal/documents (Authenticated student's own documents only)
  if (path === "/api/portal/documents" && request.method === "GET") {
    const rawCookie = parseSessionCookie(request);
    const session = rawCookie ? await verifySessionToken(rawCookie, env) : null;
    if (!session) {
      return json({ ok: false, error: "Unauthorized" }, 401);
    }
    if (session.role !== "student") {
      return json({ ok: false, error: "Forbidden" }, 403);
    }

    const requestedStudentId = url.searchParams.get("studentId")?.trim();
    if (requestedStudentId && requestedStudentId !== session.id) {
      return json({ ok: false, error: "Forbidden: cannot view another student's documents." }, 403);
    }

    let supabase: ReturnType<typeof createSupabaseServerClient>;
    try {
      supabase = createSupabaseServerClient(env);
    } catch {
      return json({ ok: false, error: "Document storage service is not configured." }, 503);
    }

    const { data, error } = await supabase
      .from("student_documents")
      .select("id, document_category, original_filename, mime_type, file_size_bytes, upload_status, review_status, review_note, uploaded_at, reviewed_at")
      .eq("student_id", session.id)
      .is("deleted_at", null)
      .order("uploaded_at", { ascending: false });

    if (error) {
      return json({ ok: false, error: "Failed to load documents." }, 500);
    }
    return json({ ok: true, documents: data ?? [] }, 200);
  }

  // 3. GET /api/portal/admin/students/:id/documents (Staff/Admin list)
  const adminListMatch = path.match(/^\/api\/portal\/admin\/students\/([^/]+)\/documents$/);
  if (adminListMatch && request.method === "GET") {
    const rawCookie = parseSessionCookie(request);
    const session = rawCookie ? await verifySessionToken(rawCookie, env) : null;
    if (!session) return json({ ok: false, error: "Unauthorized" }, 401);
    if (session.role === "student") return json({ ok: false, error: "Forbidden" }, 403);

    const targetStudentId = decodeURIComponent(adminListMatch[1]!);
    let supabase: ReturnType<typeof createSupabaseServerClient>;
    try {
      supabase = createSupabaseServerClient(env);
    } catch {
      return json({ ok: false, error: "Document storage service is not configured." }, 503);
    }

    const { data, error } = await supabase
      .from("student_documents")
      .select("id, student_id, document_category, original_filename, mime_type, file_size_bytes, upload_status, review_status, review_note, uploaded_at, reviewed_at")
      .eq("student_id", targetStudentId)
      .is("deleted_at", null)
      .order("uploaded_at", { ascending: false });

    if (error) {
      return json({ ok: false, error: "Failed to load student documents." }, 500);
    }
    const docs = (data ?? []).map((doc) => ({
      ...doc,
      proxyUrl: `/api/portal/admin/students/${encodeURIComponent(targetStudentId)}/documents/${encodeURIComponent(doc.id)}/content`,
    }));
    return json({ ok: true, documents: docs }, 200);
  }

  // 4. GET /api/portal/admin/students/:id/documents/:docId/content (Staff/Admin proxy stream)
  const adminContentMatch = path.match(
    /^\/api\/portal\/admin\/students\/([^/]+)\/documents\/([^/]+)\/content$/,
  );
  if (adminContentMatch && request.method === "GET") {
    const rawCookie = parseSessionCookie(request);
    const session = rawCookie ? await verifySessionToken(rawCookie, env) : null;
    if (!session) return json({ ok: false, error: "Unauthorized" }, 401);
    if (session.role === "student") return json({ ok: false, error: "Forbidden" }, 403);

    const targetStudentId = decodeURIComponent(adminContentMatch[1]!);
    const docId = decodeURIComponent(adminContentMatch[2]!);

    let supabase: ReturnType<typeof createSupabaseServerClient>;
    let driveConfig: ReturnType<typeof resolveGoogleDriveConfig>;
    try {
      supabase = createSupabaseServerClient(env);
      driveConfig = resolveGoogleDriveConfig(env);
    } catch {
      return json({ ok: false, error: "Document storage service is not configured." }, 503);
    }

    const { data: doc, error } = await supabase
      .from("student_documents")
      .select("id, student_id, drive_file_id, original_filename, mime_type")
      .eq("id", docId)
      .eq("student_id", targetStudentId)
      .is("deleted_at", null)
      .maybeSingle();

    if (error) return json({ ok: false, error: "Failed to query document metadata." }, 500);
    if (!doc) return json({ ok: false, error: "Document not found." }, 404);

    try {
      const accessToken = await refreshGoogleAccessToken(driveConfig);
      const upstream = await fetchDriveFileStream({
        accessToken,
        fileId: doc.drive_file_id,
      });

      return new Response(upstream.body, {
        status: 200,
        headers: {
          "Content-Type": doc.mime_type,
          "Content-Disposition": `inline; filename="${sanitizeDocumentFilename(doc.original_filename)}"`,
          "Cache-Control": "private, no-store",
          "X-Content-Type-Options": "nosniff",
        },
      });
    } catch (err) {
      if (err instanceof GoogleDriveAuthError) {
        return json({ ok: false, error: "Google Drive authorization failed." }, 503);
      }
      return json({ ok: false, error: "Failed to retrieve document from storage." }, 502);
    }
  }

  // 5. Admin-only Google OAuth bootstrap endpoints (never stores refresh token in Supabase)
  if (path === "/api/portal/admin/google-drive/oauth/start" && request.method === "GET") {
    const rawCookie = parseSessionCookie(request);
    const session = rawCookie ? await verifySessionToken(rawCookie, env) : null;
    if (!session) return json({ ok: false, error: "Unauthorized" }, 401);
    if (session.role !== "admin") return json({ ok: false, error: "Forbidden" }, 403);

    try {
      const { clientId } = resolveGoogleOAuthClientConfig(env);
      const state = crypto.randomUUID().replace(/-/g, "") + crypto.randomUUID().replace(/-/g, "");
      const redirectUri = `${url.origin}/api/portal/admin/google-drive/oauth/callback`;
      const configuredRedirect =
        (env && typeof env["GOOGLE_REDIRECT_URI"] === "string"
          ? (env["GOOGLE_REDIRECT_URI"] as string)
          : getServerEnv("GOOGLE_REDIRECT_URI"))?.trim() ?? "";
      if (configuredRedirect && configuredRedirect !== redirectUri) {
        return json({ ok: false, error: "OAuth redirect URI mismatch." }, 400);
      }
      const forceConsent = url.searchParams.get("consent") === "1";
      const authUrl = buildGoogleOAuthAuthorizeUrl({
        clientId,
        redirectUri,
        state,
        forceConsent,
      });
      const isHttps = url.protocol === "https:";
      return new Response(JSON.stringify({ ok: true, authUrl }), {
        status: 200,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store",
          "Set-Cookie": `${OAUTH_STATE_COOKIE}=${encodeURIComponent(state)}; HttpOnly; Path=/api/portal/admin/google-drive/oauth; SameSite=Lax; Max-Age=600${isHttps ? "; Secure" : ""}`,
        },
      });
    } catch {
      return json({ ok: false, error: "Google OAuth client is not configured." }, 503);
    }
  }

  if (path === "/api/portal/admin/google-drive/oauth/callback" && request.method === "GET") {
    const rawCookie = parseSessionCookie(request);
    const session = rawCookie ? await verifySessionToken(rawCookie, env) : null;
    if (!session) return json({ ok: false, error: "Unauthorized" }, 401);
    if (session.role !== "admin") return json({ ok: false, error: "Forbidden" }, 403);

    const isHttps = url.protocol === "https:";
    const clearStateCookie = `${OAUTH_STATE_COOKIE}=; HttpOnly; Path=/api/portal/admin/google-drive/oauth; SameSite=Lax; Max-Age=0${isHttps ? "; Secure" : ""}`;
    const jsonClearState = (data: unknown, status: number) =>
      new Response(JSON.stringify(data), {
        status,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store",
          "Set-Cookie": clearStateCookie,
        },
      });

    const stateParam = url.searchParams.get("state") ?? "";
    const codeParam = url.searchParams.get("code") ?? "";
    const stateCookie = parseCookieValue(request, OAUTH_STATE_COOKIE) ?? "";
    if (!stateParam || !stateCookie || stateParam !== stateCookie || !codeParam) {
      return jsonClearState({ ok: false, error: "Invalid or expired OAuth state." }, 400);
    }

    try {
      const { clientId, clientSecret } = resolveGoogleOAuthClientConfig(env);
      const redirectUri = `${url.origin}/api/portal/admin/google-drive/oauth/callback`;
      const configuredRedirect =
        (env && typeof env["GOOGLE_REDIRECT_URI"] === "string"
          ? (env["GOOGLE_REDIRECT_URI"] as string)
          : getServerEnv("GOOGLE_REDIRECT_URI"))?.trim() ?? "";
      if (configuredRedirect && configuredRedirect !== redirectUri) {
        return jsonClearState({ ok: false, error: "OAuth redirect URI mismatch." }, 400);
      }
      const exchanged = await exchangeGoogleOAuthCode({
        code: codeParam,
        clientId,
        clientSecret,
        redirectUri,
      });
      return jsonClearState(
        {
          ok: true,
          scope: exchanged.scope,
          hasRefreshToken: exchanged.hasRefreshToken,
          note: "Provision GOOGLE_REFRESH_TOKEN via Cloudflare Worker Secrets or local .dev.vars; tokens are never persisted to Supabase or returned to the browser.",
        },
        200,
      );
    } catch {
      return jsonClearState({ ok: false, error: "Google OAuth code exchange failed." }, 502);
    }
  }

  return null;
}
