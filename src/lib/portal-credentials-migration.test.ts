import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { describe, expect, it, vi } from "vitest";
import {
  decryptCredentialSecret,
  decryptCredentialsForOwner,
  encryptCredentialSecret,
  resolveCredentialsEncryptionKey,
} from "./portal-credentials-crypto";
import {
  migrateStudentCredentialsRows,
  type MigrationDbAdapter,
  type StudentRowForMigration,
} from "./portal-credentials-migration";

const SYNTHETIC_KEY_HEX = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
const OTHER_KEY_HEX = "fedcba9876543210fedcba9876543210fedcba9876543210fedcba9876543210";

function createInMemoryMigrationAdapter(initialRows: StudentRowForMigration[]) {
  const rows = initialRows.map((r) => ({ ...r }));
  const updateSpy = vi.fn(async (id: string, dataJson: string, updatedAt: string) => {
    const idx = rows.findIndex((r) => r.id === id);
    if (idx >= 0) {
      rows[idx] = { id, data: dataJson, updated_at: updatedAt };
    }
  });

  const adapter: MigrationDbAdapter = {
    async listStudentRows() {
      return rows.map((r) => ({ ...r }));
    },
    updateStudentData: updateSpy,
  };

  return { adapter, rows, updateSpy };
}

describe("Task 12C Legacy Credential Migration Engine", () => {
  it("performs zero writes in dry-run, encrypts legacy plaintext in apply, and is idempotent on repeat", async () => {
    const key = (await resolveCredentialsEncryptionKey({
      PORTAL_CREDENTIALS_ENCRYPTION_KEY: SYNTHETIC_KEY_HEX,
    }))!;
    const preEncrypted = await encryptCredentialSecret("syn-already-enc", key, {
      studentId: "EB-SYN-2",
      credId: "cred-existing",
    });

    const { adapter, rows, updateSpy } = createInMemoryMigrationAdapter([
      {
        id: "EB-SYN-1",
        updated_at: "2026-12-01T00:00:00Z",
        data: JSON.stringify({
          id: "EB-SYN-1",
          profile: { notes: "Keep intact" },
          universityCredentials: [
            { id: "cred-1", universitySlug: "polimi", password: "syn-legacy-pw-1" },
            { id: "cred-2", universitySlug: "polito", password: "syn-legacy-pw-2" },
            { id: "cred-empty", universitySlug: "bologna", password: "" },
          ],
        }),
      },
      {
        id: "EB-SYN-2",
        updated_at: "2026-12-01T00:00:00Z",
        data: JSON.stringify({
          id: "EB-SYN-2",
          universityCredentials: [
            {
              id: "cred-existing",
              universitySlug: "sapienza",
              passwordEncrypted: preEncrypted,
              passwordConfigured: true,
            },
          ],
        }),
      },
      {
        id: "EB-SYN-3",
        updated_at: "2026-12-01T00:00:00Z",
        data: JSON.stringify({ id: "EB-SYN-3", profile: { notes: "No credentials" } }),
      },
    ]);

    const env = { PORTAL_CREDENTIALS_ENCRYPTION_KEY: SYNTHETIC_KEY_HEX };

    // 1. Dry-run performs zero writes
    const dryReport = await migrateStudentCredentialsRows(adapter, {
      apply: false,
      backupVerified: false,
      env,
    });
    expect(dryReport.mode).toBe("dry-run");
    expect(dryReport.overallSuccess).toBe(true);
    expect(dryReport.countsByState.LEGACY_PLAINTEXT).toBe(2);
    expect(dryReport.countsByState.ALREADY_ENCRYPTED).toBe(1);
    expect(dryReport.countsByState.EMPTY_OR_MISSING).toBe(1);
    expect(updateSpy).not.toHaveBeenCalled();

    // 2. Apply requires backupVerified=true
    await expect(
      migrateStudentCredentialsRows(adapter, { apply: true, backupVerified: false, env }),
    ).rejects.toThrow(/backup/i);

    // 3. Apply encrypts only legacy plaintext records
    const applyReport = await migrateStudentCredentialsRows(adapter, {
      apply: true,
      backupVerified: true,
      env,
    });
    expect(applyReport.mode).toBe("apply");
    expect(applyReport.overallSuccess).toBe(true);
    expect(applyReport.studentsModified).toBe(1);
    expect(applyReport.migratedCount).toBe(2);
    expect(updateSpy).toHaveBeenCalledTimes(1);

    // Report never leaks plaintext passwords
    const reportJson = JSON.stringify(applyReport);
    expect(reportJson).not.toContain("syn-legacy-pw-1");
    expect(reportJson).not.toContain("syn-legacy-pw-2");

    // Verify stored JSON for EB-SYN-1 has zero plaintext and preserves profile
    const syn1Stored = JSON.parse(rows[0]!.data);
    expect(syn1Stored.profile.notes).toBe("Keep intact");
    expect(syn1Stored.universityCredentials[0].password).toBeUndefined();
    expect(
      await decryptCredentialSecret(syn1Stored.universityCredentials[0].passwordEncrypted, key, {
        studentId: "EB-SYN-1",
        credId: "cred-1",
      }),
    ).toBe("syn-legacy-pw-1");

    // Existing encrypted credential on EB-SYN-2 was untouched
    const syn2Stored = JSON.parse(rows[1]!.data);
    expect(syn2Stored.universityCredentials[0].passwordEncrypted.iv).toBe(preEncrypted.iv);

    // 4. Idempotency: second run modifies 0 rows
    const secondReport = await migrateStudentCredentialsRows(adapter, {
      apply: true,
      backupVerified: true,
      env,
    });
    expect(secondReport.studentsModified).toBe(0);
    expect(secondReport.migratedCount).toBe(0);
    expect(secondReport.countsByState.LEGACY_PLAINTEXT).toBe(0);
    expect(secondReport.countsByState.ALREADY_ENCRYPTED).toBe(3);
    expect(updateSpy).toHaveBeenCalledTimes(1);
  });

  it("classifies malformed JSON, missing IDs, unsupported envelopes, and wrong-key decryption without modifying bad rows", async () => {
    const key = (await resolveCredentialsEncryptionKey({
      PORTAL_CREDENTIALS_ENCRYPTION_KEY: SYNTHETIC_KEY_HEX,
    }))!;
    const encryptedWithRightKey = await encryptCredentialSecret("syn-secret", key, {
      studentId: "EB-BAD-4",
      credId: "cred-ok",
    });

    const { adapter, rows, updateSpy } = createInMemoryMigrationAdapter([
      { id: "", updated_at: "2026-12-01T00:00:00Z", data: "{}" },
      { id: "EB-BAD-1", updated_at: "2026-12-01T00:00:00Z", data: "{not-valid-json" },
      {
        id: "EB-BAD-2",
        updated_at: "2026-12-01T00:00:00Z",
        data: JSON.stringify({
          universityCredentials: [
            { universitySlug: "polimi", password: "syn-no-cred-id" },
            { id: "cred-v99", passwordEncrypted: { v: 99, alg: "AES-256-GCM", iv: "a", ct: "b" } },
          ],
        }),
      },
      {
        id: "EB-BAD-4",
        updated_at: "2026-12-01T00:00:00Z",
        data: JSON.stringify({
          universityCredentials: [
            { id: "cred-ok", passwordEncrypted: encryptedWithRightKey },
          ],
        }),
      },
    ]);

    const report = await migrateStudentCredentialsRows(adapter, {
      apply: false,
      backupVerified: false,
      env: { PORTAL_CREDENTIALS_ENCRYPTION_KEY: OTHER_KEY_HEX },
    });

    expect(report.overallSuccess).toBe(false);
    expect(report.studentsScanned).toBe(4);
    expect(report.rowLevelFailures).toBe(2);
    expect(report.credentialEntriesScanned).toBe(3);
    expect(report.countsByState.MISSING_STUDENT_ID).toBe(1);
    expect(report.countsByState.INVALID_RECORD).toBe(1);
    expect(report.countsByState.MISSING_CREDENTIAL_ID).toBe(1);
    expect(report.countsByState.UNSUPPORTED_ENVELOPE_VERSION).toBe(1);
    expect(report.countsByState.DECRYPTION_FAILED).toBe(1);
    const totalClassified = Object.values(report.countsByState).reduce((a, b) => a + b, 0);
    expect(totalClassified).toBe(report.credentialEntriesScanned + report.rowLevelFailures);
    expect(updateSpy).not.toHaveBeenCalled();
    expect(rows[1]!.data).toBe("{not-valid-json");
  });

  it("rejects remote, production, and CLI-key flags and missing schema in the migration script", () => {
    const scriptPath = path.resolve(
      import.meta.dirname,
      "..",
      "..",
      "scripts",
      "migrate-portal-credentials.mjs",
    );

    expect(() =>
      execFileSync(process.execPath, [scriptPath, "--remote", "--dry-run"], { stdio: "pipe" }),
    ).toThrow();
    expect(() =>
      execFileSync(process.execPath, [scriptPath, "--local", "--key", "abc"], { stdio: "pipe" }),
    ).toThrow();

    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "eb-mig-schema-"));
    const badDbPath = path.join(tmpDir, "missing-schema.sqlite");
    const badDb = new DatabaseSync(badDbPath);
    badDb.exec("CREATE TABLE other_table (id TEXT PRIMARY KEY);");
    badDb.close();

    try {
      expect(() =>
        execFileSync(
          process.execPath,
          [scriptPath, "--local", "--db", badDbPath, "--dry-run"],
          { stdio: "pipe", env: { ...process.env, NODE_ENV: "test" } },
        ),
      ).toThrow();
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it("produces CLI-migrated ciphertext readable by Task 12B application crypto helpers", async () => {
    const scriptPath = path.resolve(
      import.meta.dirname,
      "..",
      "..",
      "scripts",
      "migrate-portal-credentials.mjs",
    );
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "eb-mig-compat-"));
    const backupDir = fs.mkdtempSync(path.join(os.tmpdir(), "eb-mig-bak-"));
    const dbPath = path.join(tmpDir, "compat.sqlite");

    const db = new DatabaseSync(dbPath);
    db.exec(`
      CREATE TABLE portal_students (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL,
        password_hash TEXT NOT NULL,
        data TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
    `);
    db.prepare(
      "INSERT INTO portal_students (id, email, password_hash, data, updated_at) VALUES (?, ?, ?, ?, ?)",
    ).run(
      "EB-COMPAT-1",
      "compat@example.test",
      "hash-placeholder",
      JSON.stringify({
        id: "EB-COMPAT-1",
        universityCredentials: [
          { id: "cred-compat-1", universitySlug: "polimi", password: "syn-compat-secret" },
        ],
      }),
      "2026-12-01T00:00:00Z",
    );
    db.close();

    try {
      const stdout = execFileSync(
        process.execPath,
        [scriptPath, "--local", "--db", dbPath, "--apply", "--backup-dir", backupDir],
        {
          encoding: "utf8",
          env: {
            ...process.env,
            NODE_ENV: "test",
            PORTAL_CREDENTIALS_ENCRYPTION_KEY: SYNTHETIC_KEY_HEX,
          },
        },
      );
      const cliResult = JSON.parse(stdout);
      expect(cliResult.migratedCount).toBe(1);
      expect(cliResult.credentialEntriesScanned).toBe(1);
      expect(cliResult.rowLevelFailures).toBe(0);

      const verifyDb = new DatabaseSync(dbPath, { readOnly: true });
      const row = verifyDb.prepare("SELECT data FROM portal_students WHERE id = ?").get("EB-COMPAT-1") as {
        data: string;
      };
      verifyDb.close();

      const stored = JSON.parse(row.data);
      expect(stored.universityCredentials[0].password).toBeUndefined();

      const key = (await resolveCredentialsEncryptionKey({
        PORTAL_CREDENTIALS_ENCRYPTION_KEY: SYNTHETIC_KEY_HEX,
      }))!;
      const directDecrypted = await decryptCredentialSecret(
        stored.universityCredentials[0].passwordEncrypted,
        key,
        { studentId: "EB-COMPAT-1", credId: "cred-compat-1" },
      );
      expect(directDecrypted).toBe("syn-compat-secret");

      const recordDecrypted = await decryptCredentialsForOwner(
        stored.universityCredentials,
        "EB-COMPAT-1",
        { PORTAL_CREDENTIALS_ENCRYPTION_KEY: SYNTHETIC_KEY_HEX },
      );
      expect(recordDecrypted[0]?.["password"]).toBe("syn-compat-secret");
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
      fs.rmSync(backupDir, { recursive: true, force: true });
    }
  });
});
