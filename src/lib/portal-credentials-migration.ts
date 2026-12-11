import {
  decryptCredentialSecret,
  encryptCredentialSecret,
  isEncryptedCredentialEnvelope,
  resolveCredentialsEncryptionKey,
} from "./portal-credentials-crypto";

export type CredentialMigrationState =
  | "LEGACY_PLAINTEXT"
  | "ALREADY_ENCRYPTED"
  | "EMPTY_OR_MISSING"
  | "INVALID_RECORD"
  | "MISSING_CREDENTIAL_ID"
  | "MISSING_STUDENT_ID"
  | "UNSUPPORTED_ENVELOPE_VERSION"
  | "DECRYPTION_FAILED";

export interface StudentRowForMigration {
  id: string;
  updated_at: string;
  data: string;
}

export interface MigrationDbAdapter {
  listStudentRows(): Promise<StudentRowForMigration[]>;
  updateStudentData(id: string, dataJson: string, updatedAt: string): Promise<void>;
  runInTransaction?<T>(fn: () => Promise<T>): Promise<T>;
}

export interface MigrationIssue {
  studentId: string;
  credId?: string;
  state: CredentialMigrationState;
  reason: string;
}

export interface MigrationOptions {
  apply: boolean;
  backupVerified: boolean;
  env?: Record<string, unknown>;
}

export interface MigrationReport {
  mode: "dry-run" | "apply";
  overallSuccess: boolean;
  studentsScanned: number;
  studentsModified: number;
  studentsWithIssues: number;
  credentialEntriesScanned: number;
  rowLevelFailures: number;
  countsByState: Record<CredentialMigrationState, number>;
  migratedCount: number;
  verifiedCount: number;
  issues: MigrationIssue[];
}

function createEmptyStateCounts(): Record<CredentialMigrationState, number> {
  return {
    LEGACY_PLAINTEXT: 0,
    ALREADY_ENCRYPTED: 0,
    EMPTY_OR_MISSING: 0,
    INVALID_RECORD: 0,
    MISSING_CREDENTIAL_ID: 0,
    MISSING_STUDENT_ID: 0,
    UNSUPPORTED_ENVELOPE_VERSION: 0,
    DECRYPTION_FAILED: 0,
  };
}

function hasUnsupportedEnvelope(val: unknown): boolean {
  if (val === undefined || val === null) return false;
  return !isEncryptedCredentialEnvelope(val);
}

/**
 * Pure, idempotent, transaction-aware legacy credential migration engine.
 * Never logs or returns plaintext passwords or student PII.
 */
export async function migrateStudentCredentialsRows(
  adapter: MigrationDbAdapter,
  options: MigrationOptions,
): Promise<MigrationReport> {
  if (options.apply && !options.backupVerified) {
    throw new Error("Refusing to apply migration: pre-migration backup is not verified.");
  }

  const key = await resolveCredentialsEncryptionKey(options.env);
  if (options.apply && !key) {
    throw new Error(
      "Refusing to apply migration: PORTAL_CREDENTIALS_ENCRYPTION_KEY is missing or invalid.",
    );
  }

  const countsByState = createEmptyStateCounts();
  const issues: MigrationIssue[] = [];
  let studentsScanned = 0;
  let studentsModified = 0;
  let credentialEntriesScanned = 0;
  let rowLevelFailures = 0;
  let migratedCount = 0;
  let verifiedCount = 0;

  const execute = async () => {
    const rows = await adapter.listStudentRows();
    const modifiedStudentIds = new Set<string>();

    for (const row of rows) {
      studentsScanned++;
      const studentId = String(row.id ?? "").trim();
      if (!studentId) {
        rowLevelFailures++;
        countsByState.MISSING_STUDENT_ID++;
        issues.push({
          studentId: "(missing-student-id)",
          state: "MISSING_STUDENT_ID",
          reason: "Student row has an empty or missing id.",
        });
        continue;
      }

      let parsed: Record<string, unknown>;
      try {
        const raw = typeof row.data === "string" ? JSON.parse(row.data) : row.data;
        if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
          throw new Error("Data is not a JSON object");
        }
        parsed = raw as Record<string, unknown>;
      } catch {
        rowLevelFailures++;
        countsByState.INVALID_RECORD++;
        issues.push({
          studentId,
          state: "INVALID_RECORD",
          reason: "Malformed student data JSON.",
        });
        continue;
      }

      const credsRaw = parsed["universityCredentials"];
      if (credsRaw === undefined) {
        continue;
      }
      if (!Array.isArray(credsRaw)) {
        rowLevelFailures++;
        countsByState.INVALID_RECORD++;
        issues.push({
          studentId,
          state: "INVALID_RECORD",
          reason: "universityCredentials is not an array.",
        });
        continue;
      }

      let rowChanged = false;
      const nextCreds: unknown[] = [];

      for (const rawItem of credsRaw) {
        credentialEntriesScanned++;
        if (!rawItem || typeof rawItem !== "object" || Array.isArray(rawItem)) {
          countsByState.INVALID_RECORD++;
          issues.push({
            studentId,
            state: "INVALID_RECORD",
            reason: "Malformed credential entry.",
          });
          nextCreds.push(rawItem);
          continue;
        }

        const item = { ...(rawItem as Record<string, unknown>) };
        const credId = String(item["id"] ?? "").trim();

        if (!credId) {
          countsByState.MISSING_CREDENTIAL_ID++;
          issues.push({
            studentId,
            state: "MISSING_CREDENTIAL_ID",
            reason: "Credential entry is missing id.",
          });
          nextCreds.push(item);
          continue;
        }

        if (hasUnsupportedEnvelope(item["passwordEncrypted"])) {
          countsByState.UNSUPPORTED_ENVELOPE_VERSION++;
          issues.push({
            studentId,
            credId,
            state: "UNSUPPORTED_ENVELOPE_VERSION",
            reason: "Unsupported or malformed passwordEncrypted envelope.",
          });
          nextCreds.push(item);
          continue;
        }

        if (isEncryptedCredentialEnvelope(item["passwordEncrypted"])) {
          if (key) {
            try {
              await decryptCredentialSecret(item["passwordEncrypted"], key, {
                studentId,
                credId,
              });
              countsByState.ALREADY_ENCRYPTED++;
              verifiedCount++;
            } catch {
              countsByState.DECRYPTION_FAILED++;
              issues.push({
                studentId,
                credId,
                state: "DECRYPTION_FAILED",
                reason: "Existing encrypted credential failed decryption verification.",
              });
            }
          } else {
            countsByState.ALREADY_ENCRYPTED++;
          }
          nextCreds.push(item);
          continue;
        }

        const rawPw = typeof item["password"] === "string" ? item["password"] : "";
        if (rawPw.length > 0) {
          countsByState.LEGACY_PLAINTEXT++;
          if (options.apply && key) {
            const envelope = await encryptCredentialSecret(rawPw, key, {
              studentId,
              credId,
            });
            // Verify round-trip before persisting
            const roundTrip = await decryptCredentialSecret(envelope, key, {
              studentId,
              credId,
            });
            if (roundTrip !== rawPw) {
              throw new Error(`Post-encryption verification mismatch for ${studentId}/${credId}`);
            }
            delete item["password"];
            item["passwordEncrypted"] = envelope;
            item["passwordConfigured"] = true;
            rowChanged = true;
            migratedCount++;
          }
          nextCreds.push(item);
          continue;
        }

        countsByState.EMPTY_OR_MISSING++;
        nextCreds.push(item);
      }

      if (options.apply && rowChanged) {
        const updatedJson = JSON.stringify({
          ...parsed,
          universityCredentials: nextCreds,
        });
        await adapter.updateStudentData(studentId, updatedJson, new Date().toISOString());
        modifiedStudentIds.add(studentId);
      }
    }

    studentsModified = modifiedStudentIds.size;

    // Post-apply verification re-read
    if (options.apply && key && modifiedStudentIds.size > 0) {
      const refreshed = await adapter.listStudentRows();
      for (const row of refreshed) {
        if (!modifiedStudentIds.has(row.id)) continue;
        const parsed = JSON.parse(row.data) as Record<string, unknown>;
        const creds = Array.isArray(parsed["universityCredentials"])
          ? (parsed["universityCredentials"] as Array<Record<string, unknown>>)
          : [];
        for (const c of creds) {
          if (typeof c["password"] === "string" && c["password"].length > 0) {
            throw new Error(`Plaintext password still present after migration on ${row.id}`);
          }
          if (isEncryptedCredentialEnvelope(c["passwordEncrypted"])) {
            await decryptCredentialSecret(c["passwordEncrypted"], key, {
              studentId: row.id,
              credId: String(c["id"] ?? ""),
            });
            verifiedCount++;
          }
        }
      }
    }
  };

  if (options.apply && adapter.runInTransaction) {
    await adapter.runInTransaction(execute);
  } else {
    await execute();
  }

  const studentsWithIssues = new Set(issues.map((i) => i.studentId)).size;

  return {
    mode: options.apply ? "apply" : "dry-run",
    overallSuccess: issues.length === 0,
    studentsScanned,
    studentsModified,
    studentsWithIssues,
    credentialEntriesScanned,
    rowLevelFailures,
    countsByState,
    migratedCount,
    verifiedCount,
    issues,
  };
}
