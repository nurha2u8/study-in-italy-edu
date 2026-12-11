import { getServerEnv } from "./server-env";

export const PORTAL_CREDENTIALS_ENCRYPTION_KEY_ENV = "PORTAL_CREDENTIALS_ENCRYPTION_KEY";
const ENVELOPE_VERSION = 1;
const ENVELOPE_ALG = "AES-256-GCM";
const IV_BYTE_LENGTH = 12;

export interface EncryptedCredentialEnvelope {
  v: 1;
  alg: "AES-256-GCM";
  iv: string;
  ct: string;
}

export interface CredentialAadContext {
  studentId: string;
  credId: string;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function base64UrlToBytes(input: string): Uint8Array | null {
  if (!input || typeof input !== "string") return null;
  try {
    const padded = input.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((input.length + 3) % 4);
    const binary = atob(padded);
    const out = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      out[i] = binary.charCodeAt(i);
    }
    return out;
  } catch {
    return null;
  }
}

function decodeRawKeyMaterial(raw: string): Uint8Array | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // 64 hex chars -> 32 bytes
  if (/^[0-9a-fA-F]{64}$/.test(trimmed)) {
    const out = new Uint8Array(32);
    for (let i = 0; i < 32; i++) {
      out[i] = parseInt(trimmed.slice(i * 2, i * 2 + 2), 16);
    }
    return out;
  }

  // Standard base64 or base64url encoding of 32 bytes
  const decoded = base64UrlToBytes(trimmed.replace(/=+$/g, ""));
  if (decoded && decoded.length === 32) {
    return decoded;
  }

  return null;
}

function buildAadBytes(ctx: CredentialAadContext): Uint8Array {
  return new TextEncoder().encode(`eb-portal-cred-v1:${ctx.studentId}:${ctx.credId}`);
}

export function isEncryptedCredentialEnvelope(val: unknown): val is EncryptedCredentialEnvelope {
  if (!val || typeof val !== "object") return false;
  const obj = val as Record<string, unknown>;
  return (
    obj["v"] === ENVELOPE_VERSION &&
    obj["alg"] === ENVELOPE_ALG &&
    typeof obj["iv"] === "string" &&
    obj["iv"].length > 0 &&
    typeof obj["ct"] === "string" &&
    obj["ct"].length > 0
  );
}

/**
 * Resolve and validate the 256-bit AES-GCM key from Worker env or runtime env.
 * Returns null when missing or malformed (never falls back to hardcoded keys).
 */
export async function resolveCredentialsEncryptionKey(
  env?: Record<string, unknown>,
): Promise<CryptoKey | null> {
  const rawFromEnv =
    env && typeof env[PORTAL_CREDENTIALS_ENCRYPTION_KEY_ENV] === "string"
      ? (env[PORTAL_CREDENTIALS_ENCRYPTION_KEY_ENV] as string)
      : undefined;
  const raw = (rawFromEnv ?? getServerEnv(PORTAL_CREDENTIALS_ENCRYPTION_KEY_ENV) ?? "").trim();
  const keyBytes = decodeRawKeyMaterial(raw);
  if (!keyBytes || keyBytes.length !== 32) {
    return null;
  }

  try {
    return await crypto.subtle.importKey(
      "raw",
      keyBytes.buffer as ArrayBuffer,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt", "decrypt"],
    );
  } catch {
    return null;
  }
}

export async function encryptCredentialSecret(
  plaintext: string,
  key: CryptoKey,
  ctx: CredentialAadContext,
): Promise<EncryptedCredentialEnvelope> {
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTE_LENGTH));
  const encoded = new TextEncoder().encode(plaintext);
  const aad = buildAadBytes(ctx);

  const encryptedBuffer = await crypto.subtle.encrypt(
    {
      name: "AES-GCM",
      iv: iv.buffer as ArrayBuffer,
      additionalData: aad.buffer as ArrayBuffer,
      tagLength: 128,
    },
    key,
    encoded.buffer as ArrayBuffer,
  );

  return {
    v: ENVELOPE_VERSION,
    alg: ENVELOPE_ALG,
    iv: bytesToBase64Url(iv),
    ct: bytesToBase64Url(new Uint8Array(encryptedBuffer)),
  };
}

export async function decryptCredentialSecret(
  envelope: unknown,
  key: CryptoKey,
  ctx: CredentialAadContext,
): Promise<string> {
  if (!isEncryptedCredentialEnvelope(envelope)) {
    throw new Error("Invalid encrypted credential envelope.");
  }
  const iv = base64UrlToBytes(envelope.iv);
  const ct = base64UrlToBytes(envelope.ct);
  if (!iv || iv.length !== IV_BYTE_LENGTH || !ct || ct.length < 16) {
    throw new Error("Malformed encrypted credential payload.");
  }

  const aad = buildAadBytes(ctx);
  const decryptedBuffer = await crypto.subtle.decrypt(
    {
      name: "AES-GCM",
      iv: iv.buffer as ArrayBuffer,
      additionalData: aad.buffer as ArrayBuffer,
      tagLength: 128,
    },
    key,
    ct.buffer as ArrayBuffer,
  );

  return new TextDecoder().decode(decryptedBuffer);
}

/**
 * Encrypt non-empty university credential passwords before persisting to D1.
 * Strips plaintext `password` from stored JSON. Fails closed if key is missing
 * when writing a new non-empty credential password.
 */
export async function encryptCredentialsForStorage(
  creds: Array<Record<string, unknown>>,
  studentId: string,
  existingCreds: Array<Record<string, unknown>>,
  env?: Record<string, unknown>,
): Promise<{ ok: true; credentials: Array<Record<string, unknown>> } | { ok: false; error: string }> {
  const existingById = new Map(
    existingCreds.map((c) => [String(c["id"] ?? ""), c]),
  );

  let cachedKey: CryptoKey | null | undefined;
  const getKey = async () => {
    if (cachedKey === undefined) {
      cachedKey = await resolveCredentialsEncryptionKey(env);
    }
    return cachedKey;
  };

  const out: Array<Record<string, unknown>> = [];
  for (const item of creds) {
    const credId = String(item["id"] ?? "");
    const rawPassword = typeof item["password"] === "string" ? item["password"] : "";
    const prev = existingById.get(credId);

    const clean: Record<string, unknown> = { ...item };
    delete clean["password"];

    if (rawPassword.length > 0) {
      const key = await getKey();
      if (!key) {
        return {
          ok: false,
          error: "Credential encryption is unavailable. Cannot store university credentials securely.",
        };
      }
      clean["passwordEncrypted"] = await encryptCredentialSecret(rawPassword, key, {
        studentId,
        credId,
      });
      clean["passwordConfigured"] = true;
    } else if (isEncryptedCredentialEnvelope(item["passwordEncrypted"])) {
      clean["passwordEncrypted"] = item["passwordEncrypted"];
      clean["passwordConfigured"] = true;
    } else if (prev && isEncryptedCredentialEnvelope(prev["passwordEncrypted"])) {
      clean["passwordEncrypted"] = prev["passwordEncrypted"];
      clean["passwordConfigured"] = true;
    } else if (prev && typeof prev["password"] === "string" && prev["password"].length > 0) {
      // Preserve legacy record if key is unavailable only when not writing a new password;
      // if key IS available, opportunistically encrypt it on save.
      const key = await getKey();
      if (key) {
        clean["passwordEncrypted"] = await encryptCredentialSecret(prev["password"], key, {
          studentId,
          credId,
        });
        clean["passwordConfigured"] = true;
      } else {
        clean["passwordConfigured"] = true;
      }
    } else {
      delete clean["passwordEncrypted"];
      clean["passwordConfigured"] = false;
    }

    out.push(clean);
  }

  return { ok: true, credentials: out };
}

/**
 * Decrypt credentials ONLY for an authorized owning student response.
 * Never exposes `passwordEncrypted` envelope to UI callers.
 */
export async function decryptCredentialsForOwner(
  creds: unknown,
  studentId: string,
  env?: Record<string, unknown>,
): Promise<Array<Record<string, unknown>>> {
  if (!Array.isArray(creds)) return [];
  let cachedKey: CryptoKey | null | undefined;
  const getKey = async () => {
    if (cachedKey === undefined) {
      cachedKey = await resolveCredentialsEncryptionKey(env);
    }
    return cachedKey;
  };

  const out: Array<Record<string, unknown>> = [];
  for (const raw of creds) {
    if (!raw || typeof raw !== "object") continue;
    const item = { ...(raw as Record<string, unknown>) };
    const credId = String(item["id"] ?? "");

    if (isEncryptedCredentialEnvelope(item["passwordEncrypted"])) {
      const key = await getKey();
      if (key) {
        try {
          item["password"] = await decryptCredentialSecret(item["passwordEncrypted"], key, {
            studentId,
            credId,
          });
        } catch {
          item["password"] = "";
        }
      } else {
        item["password"] = "";
      }
      item["passwordConfigured"] = true;
    } else {
      const pw = typeof item["password"] === "string" ? item["password"] : "";
      item["password"] = pw;
      item["passwordConfigured"] = pw.length > 0;
    }
    delete item["passwordEncrypted"];
    out.push(item);
  }

  return out;
}

/**
 * Mask university credential passwords for list/overview responses.
 */
export function maskCredentialsForList(creds: unknown): Array<Record<string, unknown>> {
  if (!Array.isArray(creds)) return [];
  return creds
    .filter((c): c is Record<string, unknown> => Boolean(c && typeof c === "object"))
    .map((raw) => {
      const item = { ...raw };
      const hasSecret =
        isEncryptedCredentialEnvelope(item["passwordEncrypted"]) ||
        (typeof item["password"] === "string" && item["password"].length > 0);
      item["password"] = "";
      item["passwordConfigured"] = hasSecret;
      delete item["passwordEncrypted"];
      return item;
    });
}
