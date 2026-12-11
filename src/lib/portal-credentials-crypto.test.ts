import { describe, expect, it } from "vitest";
import {
  decryptCredentialSecret,
  encryptCredentialSecret,
  encryptCredentialsForStorage,
  isEncryptedCredentialEnvelope,
  resolveCredentialsEncryptionKey,
} from "./portal-credentials-crypto";
import { handlePortalApiRequest, signSessionToken } from "./portal-api";

const SYNTHETIC_KEY_HEX = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
const OTHER_KEY_HEX = "fedcba9876543210fedcba9876543210fedcba9876543210fedcba9876543210";

function createMockD1ForPortal(initialRow?: Record<string, unknown>, shouldFail = false) {
  const rows = new Map<string, Record<string, unknown>>();
  if (initialRow) {
    rows.set(String(initialRow["id"]), initialRow);
  }

  return {
    rows,
    async batch() {
      return [];
    },
    prepare(sql: string) {
      let args: unknown[] = [];
      const stmt = {
        bind(...b: unknown[]) {
          args = b;
          return stmt;
        },
        async first<T = Record<string, unknown>>(): Promise<T | null> {
          if (shouldFail) throw new Error("Simulated D1 read failure");
          if (sql.includes("FROM portal_students WHERE id = ?")) {
            return (rows.get(String(args[0])) as T) ?? null;
          }
          return null;
        },
        async all<T = Record<string, unknown>>() {
          if (shouldFail) throw new Error("Simulated D1 list failure");
          if (sql.includes("FROM portal_students")) {
            return { results: Array.from(rows.values()) as T[] };
          }
          return { results: [] as T[] };
        },
        async run() {
          if (shouldFail) throw new Error("Simulated D1 write failure");
          if (sql.includes("UPDATE portal_students")) {
            const [fullName, phone, updatedAt, data, id] = args;
            const prev = rows.get(String(id));
            if (prev) {
              rows.set(String(id), {
                ...prev,
                full_name: fullName,
                phone,
                updated_at: updatedAt,
                data,
              });
            }
          }
          return { success: true };
        },
      };
      return stmt;
    },
  };
}

describe("Task 12B University Credential AES-256-GCM Encryption & Fail-Closed Persistence", () => {
  it("encrypts and decrypts with random IVs and rejects wrong key, tampered ciphertext, wrong AAD, and bad envelopes", async () => {
    const key = await resolveCredentialsEncryptionKey({
      PORTAL_CREDENTIALS_ENCRYPTION_KEY: SYNTHETIC_KEY_HEX,
    });
    const wrongKey = await resolveCredentialsEncryptionKey({
      PORTAL_CREDENTIALS_ENCRYPTION_KEY: OTHER_KEY_HEX,
    });
    expect(key).not.toBeNull();
    expect(wrongKey).not.toBeNull();

    const ctx = { studentId: "EB-SYN-1", credId: "cred-polimi" };
    const env1 = await encryptCredentialSecret("syn-secret-pw", key!, ctx);
    const env2 = await encryptCredentialSecret("syn-secret-pw", key!, ctx);

    expect(isEncryptedCredentialEnvelope(env1)).toBe(true);
    expect(env1.iv).not.toBe(env2.iv);
    expect(env1.ct).not.toBe(env2.ct);

    expect(await decryptCredentialSecret(env1, key!, ctx)).toBe("syn-secret-pw");

    // Wrong key
    await expect(decryptCredentialSecret(env1, wrongKey!, ctx)).rejects.toThrow();

    // Tampered ciphertext
    const tampered = { ...env1, ct: env1.ct.slice(0, -2) + (env1.ct.endsWith("AA") ? "BB" : "AA") };
    await expect(decryptCredentialSecret(tampered, key!, ctx)).rejects.toThrow();

    // Cross-student AAD mismatch
    await expect(
      decryptCredentialSecret(env1, key!, { studentId: "EB-SYN-2", credId: "cred-polimi" }),
    ).rejects.toThrow();

    // Invalid envelope version
    await expect(decryptCredentialSecret({ ...env1, v: 2 }, key!, ctx)).rejects.toThrow();
  });

  it("rejects missing or malformed encryption keys without falling back to plaintext", async () => {
    expect(await resolveCredentialsEncryptionKey({})).toBeNull();
    expect(
      await resolveCredentialsEncryptionKey({ PORTAL_CREDENTIALS_ENCRYPTION_KEY: "too-short" }),
    ).toBeNull();

    const failResult = await encryptCredentialsForStorage(
      [{ id: "cred-1", universitySlug: "polimi", password: "syn-plaintext-never-stored" }],
      "EB-SYN-1",
      [],
      {},
    );
    expect(failResult.ok).toBe(false);
  });

  it("stores encrypted ciphertext in D1 JSON (zero plaintext), decrypts for owner, and masks for admin list", async () => {
    const mockDb = createMockD1ForPortal({
      id: "EB-SYN-100",
      full_name: "Synthetic Student",
      email: "syn100@example.test",
      password_hash: "pbkdf2:100000:00:00",
      phone: "+8801700000100",
      active: 1,
      created_at: "2026-12-11T00:00:00Z",
      updated_at: "2026-12-11T00:00:00Z",
      data: JSON.stringify({
        id: "EB-SYN-100",
        name: "Synthetic Student",
        email: "syn100@example.test",
        universityCredentials: [],
        profile: { notes: "" },
      }),
    });

    const env = {
      DB: mockDb,
      PORTAL_AUTH_SECRET: "test-auth-secret-123",
      PORTAL_CREDENTIALS_ENCRYPTION_KEY: SYNTHETIC_KEY_HEX,
    };
    const studentToken = await signSessionToken(
      {
        id: "EB-SYN-100",
        email: "syn100@example.test",
        name: "Synthetic Student",
        role: "student",
        exp: Math.floor(Date.now() / 1000) + 3600,
      },
      env,
    );

    const updateRes = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/portal/student/update", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: `eb_portal_session=${studentToken}`,
        },
        body: JSON.stringify({
          universityCredentials: [
            {
              id: "cred-polito-1",
              universityName: "Politecnico di Torino",
              universitySlug: "polito",
              subjectName: "Computer Engineering",
              portalLink: "https://apply.polito.it",
              userId: "syn-uid",
              password: "syn-uni-password-999",
              status: "Submitted",
            },
          ],
        }),
      }),
      env,
      {},
    );
    expect(updateRes.status).toBe(200);
    const updateJson = (await updateRes.json()) as { ok: boolean; data: any };
    expect(updateJson.ok).toBe(true);
    expect(updateJson.data.universityCredentials[0].password).toBe("syn-uni-password-999");

    // Inspect raw serialized D1 record: NO plaintext password may exist!
    const rawStored = String(mockDb.rows.get("EB-SYN-100")?.["data"] ?? "");
    expect(rawStored).not.toContain("syn-uni-password-999");
    expect(rawStored).toContain("passwordEncrypted");
    expect(rawStored).toContain("AES-256-GCM");

    // Admin list response masks password
    const adminToken = await signSessionToken(
      {
        id: "staff-admin-1",
        email: "admin@example.test",
        name: "Admin",
        role: "admin",
        exp: Math.floor(Date.now() / 1000) + 3600,
      },
      env,
    );
    const adminListRes = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/portal/admin/students", {
        headers: { Cookie: `eb_portal_session=${adminToken}` },
      }),
      env,
      {},
    );
    expect(adminListRes.status).toBe(200);
    const adminListJson = (await adminListRes.json()) as { students: any[] };
    expect(adminListJson.students[0].universityCredentials[0].password).toBe("");
    expect(adminListJson.students[0].universityCredentials[0].passwordConfigured).toBe(true);
  });

  it("fails closed with 503 when D1 is missing or fails, and allows non-credential updates without encryption key", async () => {
    const envNoDb = {
      __FORCE_MISSING_DB_503: true,
      PORTAL_AUTH_SECRET: "test-auth-secret-123",
    };
    const studentToken = await signSessionToken(
      {
        id: "EB-SYN-100",
        email: "syn100@example.test",
        name: "Synthetic Student",
        role: "student",
        exp: Math.floor(Date.now() / 1000) + 3600,
      },
      envNoDb,
    );

    const meNoDb = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/portal/me", {
        headers: { Cookie: `eb_portal_session=${studentToken}` },
      }),
      envNoDb,
      {},
    );
    expect(meNoDb.status).toBe(503);

    const failingDb = createMockD1ForPortal(undefined, true);
    const meDbFail = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/portal/me", {
        headers: { Cookie: `eb_portal_session=${studentToken}` },
      }),
      { DB: failingDb, PORTAL_AUTH_SECRET: "test-auth-secret-123" },
      {},
    );
    expect(meDbFail.status).toBe(503);

    // Non-credential profile update succeeds without PORTAL_CREDENTIALS_ENCRYPTION_KEY,
    // while credential password write without key returns 503.
    const okDb = createMockD1ForPortal({
      id: "EB-SYN-100",
      full_name: "Synthetic Student",
      email: "syn100@example.test",
      password_hash: "pbkdf2:100000:00:00",
      phone: "+8801700000100",
      active: 1,
      created_at: "2026-12-11T00:00:00Z",
      updated_at: "2026-12-11T00:00:00Z",
      data: JSON.stringify({ id: "EB-SYN-100", universityCredentials: [], profile: { notes: "" } }),
    });
    const envNoEncKey = { DB: okDb, PORTAL_AUTH_SECRET: "test-auth-secret-123" };

    const profileRes = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/portal/student/update", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: `eb_portal_session=${studentToken}`,
        },
        body: JSON.stringify({ profile: { notes: "Updated without enc key" } }),
      }),
      envNoEncKey,
      {},
    );
    expect(profileRes.status).toBe(200);

    const credWriteNoKey = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/portal/student/update", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: `eb_portal_session=${studentToken}`,
        },
        body: JSON.stringify({
          universityCredentials: [
            {
              id: "cred-1",
              universitySlug: "polimi",
              subjectName: "Engineering",
              password: "should-not-save-plaintext",
              status: "Draft",
            },
          ],
        }),
      }),
      envNoEncKey,
      {},
    );
    expect(credWriteNoKey.status).toBe(503);
    expect(String(okDb.rows.get("EB-SYN-100")?.["data"] ?? "")).not.toContain(
      "should-not-save-plaintext",
    );
  });
});
