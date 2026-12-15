import { getServerEnv } from "./server-env";

export const GOOGLE_DRIVE_FILE_SCOPE = "https://www.googleapis.com/auth/drive.file";
export const GOOGLE_OAUTH_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
export const GOOGLE_OAUTH_TOKEN_URL = "https://oauth2.googleapis.com/token";
export const GOOGLE_DRIVE_FILES_API = "https://www.googleapis.com/drive/v3/files";
export const GOOGLE_DRIVE_UPLOAD_API = "https://www.googleapis.com/upload/drive/v3/files";

export const SIMPLE_UPLOAD_MAX_BYTES = 5 * 1024 * 1024; // 5 MiB
export const RESUMABLE_CHUNK_BYTES = 2 * 1024 * 1024; // 2 MiB (multiple of 256 KiB)

export class GoogleDriveConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GoogleDriveConfigError";
  }
}

export class GoogleDriveAuthError extends Error {
  public readonly status: number;
  constructor(message: string, status = 401) {
    super(message);
    this.name = "GoogleDriveAuthError";
    this.status = status;
  }
}

export class GoogleDriveApiError extends Error {
  public readonly status: number;
  constructor(message: string, status = 502) {
    super(message);
    this.name = "GoogleDriveApiError";
    this.status = status;
  }
}

export interface GoogleDriveConfig {
  clientId: string;
  clientSecret: string;
  refreshToken: string;
  rootFolderId: string;
}

export interface GoogleOAuthClientConfig {
  clientId: string;
  clientSecret: string;
}

function readServerConfigValue(env: Record<string, unknown> | undefined, key: string): string {
  const fromEnv = env && typeof env[key] === "string" ? (env[key] as string) : undefined;
  return (fromEnv ?? getServerEnv(key) ?? "").trim();
}

export function resolveGoogleOAuthClientConfig(
  env?: Record<string, unknown>,
): GoogleOAuthClientConfig {
  if (typeof window !== "undefined") {
    throw new GoogleDriveConfigError("Google OAuth client cannot be used in browser context.");
  }
  const clientId = readServerConfigValue(env, "GOOGLE_CLIENT_ID");
  const clientSecret = readServerConfigValue(env, "GOOGLE_CLIENT_SECRET");
  if (!clientId || !clientSecret) {
    throw new GoogleDriveConfigError("GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are required.");
  }
  return { clientId, clientSecret };
}

export function resolveGoogleDriveConfig(env?: Record<string, unknown>): GoogleDriveConfig {
  const { clientId, clientSecret } = resolveGoogleOAuthClientConfig(env);
  const refreshToken = readServerConfigValue(env, "GOOGLE_REFRESH_TOKEN");
  const rootFolderId = readServerConfigValue(env, "GOOGLE_DRIVE_ROOT_FOLDER_ID");
  if (!refreshToken) {
    throw new GoogleDriveConfigError("GOOGLE_REFRESH_TOKEN is not configured.");
  }
  if (!rootFolderId) {
    throw new GoogleDriveConfigError("GOOGLE_DRIVE_ROOT_FOLDER_ID is not configured.");
  }
  return { clientId, clientSecret, refreshToken, rootFolderId };
}

export function buildGoogleOAuthAuthorizeUrl(params: {
  clientId: string;
  redirectUri: string;
  state: string;
  forceConsent?: boolean;
}): string {
  if (!params.state || params.state.trim().length < 16) {
    throw new GoogleDriveConfigError("OAuth state must be at least 16 characters.");
  }
  const parsedRedirect = new URL(params.redirectUri);
  if (
    parsedRedirect.protocol !== "https:" &&
    parsedRedirect.hostname !== "localhost" &&
    parsedRedirect.hostname !== "127.0.0.1"
  ) {
    throw new GoogleDriveConfigError("OAuth redirectUri must use HTTPS or localhost.");
  }
  const url = new URL(GOOGLE_OAUTH_AUTH_URL);
  url.searchParams.set("client_id", params.clientId);
  url.searchParams.set("redirect_uri", params.redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", GOOGLE_DRIVE_FILE_SCOPE);
  url.searchParams.set("access_type", "offline");
  url.searchParams.set("include_granted_scopes", "true");
  if (params.forceConsent) {
    url.searchParams.set("prompt", "consent");
  }
  url.searchParams.set("state", params.state);
  return url.toString();
}

export async function exchangeGoogleOAuthCode(params: {
  code: string;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}): Promise<{ accessToken: string; hasRefreshToken: boolean; expiresIn: number; scope: string }> {
  const body = new URLSearchParams({
    code: params.code,
    client_id: params.clientId,
    client_secret: params.clientSecret,
    redirect_uri: params.redirectUri,
    grant_type: "authorization_code",
  });

  const res = await fetch(GOOGLE_OAUTH_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok || typeof data["access_token"] !== "string") {
    throw new GoogleDriveAuthError(
      `Google OAuth code exchange failed (${res.status})`,
      res.status >= 400 ? res.status : 401,
    );
  }
  return {
    accessToken: data["access_token"] as string,
    hasRefreshToken: typeof data["refresh_token"] === "string" && (data["refresh_token"] as string).length > 0,
    expiresIn: Number(data["expires_in"] ?? 3600),
    scope: typeof data["scope"] === "string" ? (data["scope"] as string) : GOOGLE_DRIVE_FILE_SCOPE,
  };
}

export async function refreshGoogleAccessToken(config: GoogleDriveConfig): Promise<string> {
  const body = new URLSearchParams({
    client_id: config.clientId,
    client_secret: config.clientSecret,
    refresh_token: config.refreshToken,
    grant_type: "refresh_token",
  });

  const res = await fetch(GOOGLE_OAUTH_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok || typeof data["access_token"] !== "string") {
    const errCode = typeof data["error"] === "string" ? data["error"] : "token_refresh_failed";
    throw new GoogleDriveAuthError(
      `Google OAuth token refresh rejected (${errCode})`,
      res.status === 400 || res.status === 401 ? 401 : 502,
    );
  }
  return data["access_token"] as string;
}

export async function createPrivateStudentFolder(params: {
  accessToken: string;
  rootFolderId: string;
  studentId: string;
}): Promise<string> {
  const res = await fetch(`${GOOGLE_DRIVE_FILES_API}?fields=id`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${params.accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      name: `student-${params.studentId}`,
      mimeType: "application/vnd.google-apps.folder",
      parents: [params.rootFolderId],
    }),
  });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok || typeof data["id"] !== "string") {
    throw new GoogleDriveApiError(`Failed to create student Drive folder (${res.status})`, res.status);
  }
  return data["id"] as string;
}

export async function deleteDriveFileOrFolder(accessToken: string, fileId: string): Promise<boolean> {
  try {
    const res = await fetch(`${GOOGLE_DRIVE_FILES_API}/${encodeURIComponent(fileId)}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    return res.ok || res.status === 404;
  } catch {
    return false;
  }
}

export async function uploadFileToDrive(params: {
  accessToken: string;
  folderId: string;
  filename: string;
  mimeType: string;
  bytes: Uint8Array;
}): Promise<{ id: string; sizeBytes: number }> {
  const total = params.bytes.byteLength;

  if (total <= SIMPLE_UPLOAD_MAX_BYTES) {
    const boundary = `eb_drive_${crypto.randomUUID().replace(/-/g, "")}`;
    const metaPart = JSON.stringify({
      name: params.filename,
      parents: [params.folderId],
    });
    const prefix = new TextEncoder().encode(
      `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metaPart}\r\n--${boundary}\r\nContent-Type: ${params.mimeType}\r\n\r\n`,
    );
    const suffix = new TextEncoder().encode(`\r\n--${boundary}--`);
    const body = new Uint8Array(prefix.byteLength + total + suffix.byteLength);
    body.set(prefix, 0);
    body.set(params.bytes, prefix.byteLength);
    body.set(suffix, prefix.byteLength + total);

    const res = await fetch(`${GOOGLE_DRIVE_UPLOAD_API}?uploadType=multipart&fields=id,size`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${params.accessToken}`,
        "Content-Type": `multipart/related; boundary=${boundary}`,
      },
      body,
    });
    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok || typeof data["id"] !== "string") {
      throw new GoogleDriveApiError(`Google Drive multipart upload failed (${res.status})`, res.status);
    }
    return { id: data["id"] as string, sizeBytes: total };
  }

  // Resumable upload for files > 5 MiB
  const initRes = await fetch(`${GOOGLE_DRIVE_UPLOAD_API}?uploadType=resumable&fields=id,size`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${params.accessToken}`,
      "Content-Type": "application/json; charset=UTF-8",
      "X-Upload-Content-Type": params.mimeType,
      "X-Upload-Content-Length": String(total),
    },
    body: JSON.stringify({
      name: params.filename,
      parents: [params.folderId],
    }),
  });
  const sessionUri = initRes.headers.get("Location");
  if (!initRes.ok || !sessionUri) {
    throw new GoogleDriveApiError(`Google Drive resumable init failed (${initRes.status})`, initRes.status);
  }

  let offset = 0;
  let uploadedId = "";
  while (offset < total) {
    const end = Math.min(offset + RESUMABLE_CHUNK_BYTES, total);
    const chunk = params.bytes.subarray(offset, end);
    const chunkRes = await fetch(sessionUri, {
      method: "PUT",
      headers: {
        "Content-Type": params.mimeType,
        "Content-Length": String(chunk.byteLength),
        "Content-Range": `bytes ${offset}-${end - 1}/${total}`,
      },
      body: chunk as BodyInit,
    });

    if (chunkRes.status === 308) {
      offset = end;
      continue;
    }
    if (!chunkRes.ok) {
      throw new GoogleDriveApiError(`Google Drive resumable chunk failed (${chunkRes.status})`, chunkRes.status);
    }
    const doneData = (await chunkRes.json().catch(() => ({}))) as Record<string, unknown>;
    if (typeof doneData["id"] !== "string") {
      throw new GoogleDriveApiError("Google Drive resumable upload completed without file id", 502);
    }
    uploadedId = doneData["id"] as string;
    break;
  }

  if (!uploadedId) {
    throw new GoogleDriveApiError("Google Drive resumable upload did not return file id", 502);
  }
  return { id: uploadedId, sizeBytes: total };
}

export async function fetchDriveFileStream(params: {
  accessToken: string;
  fileId: string;
}): Promise<Response> {
  const res = await fetch(
    `${GOOGLE_DRIVE_FILES_API}/${encodeURIComponent(params.fileId)}?alt=media`,
    {
      method: "GET",
      headers: { Authorization: `Bearer ${params.accessToken}` },
    },
  );
  if (!res.ok || !res.body) {
    throw new GoogleDriveApiError(`Google Drive file retrieval failed (${res.status})`, res.status);
  }
  return res;
}
