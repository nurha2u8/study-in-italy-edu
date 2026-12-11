import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const REPO_ROOT = path.resolve(import.meta.dirname, "..");

function fail(msg) {
  console.error(`[portal-migrate] ERROR: ${msg}`);
  process.exit(1);
}

function parseArgs(argv) {
  const args = {
    local: false,
    dryRun: false,
    apply: false,
    rollback: false,
    db: "",
    persistDir: "",
    backupDir: path.join(os.tmpdir(), "eb-portal-migration-backups"),
    backupFile: "",
  };

  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (
      a === "--remote" ||
      a.startsWith("--remote=") ||
      a === "--prod" ||
      a.startsWith("--prod=") ||
      a === "--production"
    ) {
      fail(`Forbidden flag '${a}': remote and production migrations are strictly disabled.`);
    }
    if (
      a === "--key" ||
      a === "--encryption-key" ||
      a === "--secret" ||
      a.startsWith("--key=") ||
      a.startsWith("--encryption-key=") ||
      a.startsWith("--secret=")
    ) {
      fail("Encryption key must be passed via PORTAL_CREDENTIALS_ENCRYPTION_KEY env var, never CLI args.");
    }
    if (a === "--local") args.local = true;
    else if (a === "--dry-run") args.dryRun = true;
    else if (a === "--apply") args.apply = true;
    else if (a === "--rollback") args.rollback = true;
    else if (a === "--db") args.db = argv[++i] ?? "";
    else if (a === "--persist-dir") args.persistDir = argv[++i] ?? "";
    else if (a === "--backup-dir") args.backupDir = argv[++i] ?? "";
    else if (a === "--backup") args.backupFile = argv[++i] ?? "";
    else if (a === "--help" || a === "-h") {
      console.log(
        "Usage:\n" +
          "  npm run portal:credentials:migrate -- --local --db <sqlite-path> [--dry-run | --apply]\n" +
          "  npm run portal:credentials:migrate -- --local --persist-dir <dir> [--dry-run | --apply]\n" +
          "  npm run portal:credentials:migrate -- --local --db <sqlite-path> --rollback --backup <backup-file>",
      );
      process.exit(0);
    }
  }

  return args;
}

function assertNotProductionEnv() {
  const envVals = [
    process.env.NODE_ENV,
    process.env.ENVIRONMENT,
    process.env.APP_ENV,
    process.env.WORKERS_ENV,
  ]
    .filter(Boolean)
    .map((v) => String(v).trim().toLowerCase());

  if (envVals.includes("production") || envVals.includes("prod")) {
    fail("Refusing to run in production environment.");
  }
}

function assertPortalStudentsSchema(db, label = "Target database") {
  const tableRow = db
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'portal_students'")
    .get();
  if (!tableRow) {
    fail(`${label} is missing required 'portal_students' table.`);
  }
  const cols = db.prepare("PRAGMA table_info(portal_students)").all();
  const colNames = new Set(cols.map((c) => String(c.name ?? "")));
  for (const requiredCol of ["id", "updated_at", "data"]) {
    if (!colNames.has(requiredCol)) {
      fail(`${label} 'portal_students' table is missing required column '${requiredCol}'.`);
    }
  }
}

function resolveLocalSqlitePath(args) {
  if (!args.local) {
    fail("Explicit --local flag is required.");
  }
  if (args.db) {
    const resolved = path.resolve(args.db);
    if (!fs.existsSync(resolved)) {
      fail(`Local SQLite database not found: ${resolved}`);
    }
    return resolved;
  }
  if (args.persistDir) {
    const base = path.resolve(args.persistDir);
    const d1Dir = path.join(base, "v3", "d1", "miniflare-D1DatabaseObject");
    if (!fs.existsSync(d1Dir)) {
      fail(`Miniflare local D1 directory not found: ${d1Dir}`);
    }
    const sqliteFiles = fs
      .readdirSync(d1Dir)
      .filter((f) => f.endsWith(".sqlite") && f !== "metadata.sqlite")
      .map((f) => path.join(d1Dir, f));
    if (sqliteFiles.length !== 1) {
      fail(`Expected exactly 1 .sqlite file in ${d1Dir}, found ${sqliteFiles.length}.`);
    }
    return sqliteFiles[0];
  }
  fail("Provide an explicit --db <sqlite-path> or --persist-dir <isolated-dir>.");
}

function base64UrlToBytes(input) {
  const padded = input.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((input.length + 3) % 4);
  const bin = atob(padded);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function bytesToBase64Url(bytes) {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

async function resolveKey() {
  const raw = (process.env.PORTAL_CREDENTIALS_ENCRYPTION_KEY ?? "").trim();
  if (!raw) return null;
  let bytes = null;
  if (/^[0-9a-fA-F]{64}$/.test(raw)) {
    bytes = new Uint8Array(32);
    for (let i = 0; i < 32; i++) bytes[i] = parseInt(raw.slice(i * 2, i * 2 + 2), 16);
  } else {
    try {
      const dec = base64UrlToBytes(raw.replace(/=+$/g, ""));
      if (dec.length === 32) bytes = dec;
    } catch {
      bytes = null;
    }
  }
  if (!bytes || bytes.length !== 32) return null;
  return crypto.subtle.importKey("raw", bytes.buffer, { name: "AES-GCM", length: 256 }, false, [
    "encrypt",
    "decrypt",
  ]);
}

function isEnvelope(val) {
  return (
    Boolean(val) &&
    typeof val === "object" &&
    val.v === 1 &&
    val.alg === "AES-256-GCM" &&
    typeof val.iv === "string" &&
    val.iv.length > 0 &&
    typeof val.ct === "string" &&
    val.ct.length > 0
  );
}

async function encryptSecret(plaintext, key, studentId, credId) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const aad = new TextEncoder().encode(`eb-portal-cred-v1:${studentId}:${credId}`);
  const ctBuf = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: aad, tagLength: 128 },
    key,
    new TextEncoder().encode(plaintext),
  );
  return {
    v: 1,
    alg: "AES-256-GCM",
    iv: bytesToBase64Url(iv),
    ct: bytesToBase64Url(new Uint8Array(ctBuf)),
  };
}

async function decryptSecret(envObj, key, studentId, credId) {
  const iv = base64UrlToBytes(envObj.iv);
  const ct = base64UrlToBytes(envObj.ct);
  const aad = new TextEncoder().encode(`eb-portal-cred-v1:${studentId}:${credId}`);
  const buf = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv, additionalData: aad, tagLength: 128 },
    key,
    ct,
  );
  return new TextDecoder().decode(buf);
}

function createBackup(sqlitePath, backupDir) {
  const resolvedBackupDir = path.resolve(backupDir);
  if (resolvedBackupDir.startsWith(REPO_ROOT + path.sep) || resolvedBackupDir === REPO_ROOT) {
    fail("Backup directory must be outside the Git repository.");
  }
  fs.mkdirSync(resolvedBackupDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const backupPath = path.join(resolvedBackupDir, `portal-d1-backup-${stamp}.sqlite`);

  const db = new DatabaseSync(sqlitePath);
  assertPortalStudentsSchema(db, "Source database");
  db.exec("PRAGMA wal_checkpoint(TRUNCATE);");
  const rowCount = db.prepare("SELECT COUNT(*) AS cnt FROM portal_students").get()?.cnt ?? 0;
  db.close();

  fs.copyFileSync(sqlitePath, backupPath);
  const stat = fs.statSync(backupPath);
  if (!stat.isFile() || stat.size === 0) {
    fail("Backup verification failed: file missing or empty.");
  }
  return { backupPath, sizeBytes: stat.size, studentRowCount: Number(rowCount) };
}

async function main() {
  assertNotProductionEnv();
  const args = parseArgs(process.argv.slice(2));
  const sqlitePath = resolveLocalSqlitePath(args);

  if (args.rollback) {
    if (!args.backupFile) fail("--rollback requires --backup <backup-file>.");
    const backupPath = path.resolve(args.backupFile);
    if (!fs.existsSync(backupPath)) fail(`Backup file not found: ${backupPath}`);
    const checkBackupDb = new DatabaseSync(backupPath, { readOnly: true });
    assertPortalStudentsSchema(checkBackupDb, "Backup database");
    checkBackupDb.close();
    for (const suffix of ["-wal", "-shm"]) {
      if (fs.existsSync(sqlitePath + suffix)) fs.unlinkSync(sqlitePath + suffix);
    }
    fs.copyFileSync(backupPath, sqlitePath);
    const db = new DatabaseSync(sqlitePath);
    assertPortalStudentsSchema(db, "Restored database");
    const cnt = db.prepare("SELECT COUNT(*) AS cnt FROM portal_students").get()?.cnt ?? 0;
    db.close();
    console.log(
      JSON.stringify({ mode: "rollback", restoredFrom: backupPath, studentRowCount: Number(cnt) }, null, 2),
    );
    return;
  }

  const apply = args.apply && !args.dryRun;
  const key = await resolveKey();
  if (apply && !key) {
    fail("PORTAL_CREDENTIALS_ENCRYPTION_KEY env var is required and must be a valid 32-byte key for --apply.");
  }

  let backupInfo = null;
  if (apply) {
    backupInfo = createBackup(sqlitePath, args.backupDir);
  }

  const db = new DatabaseSync(sqlitePath, { readOnly: !apply });
  assertPortalStudentsSchema(db, "Target database");
  const countsByState = {
    LEGACY_PLAINTEXT: 0,
    ALREADY_ENCRYPTED: 0,
    EMPTY_OR_MISSING: 0,
    INVALID_RECORD: 0,
    MISSING_CREDENTIAL_ID: 0,
    MISSING_STUDENT_ID: 0,
    UNSUPPORTED_ENVELOPE_VERSION: 0,
    DECRYPTION_FAILED: 0,
  };
  const issues = [];
  let studentsScanned = 0;
  let credentialEntriesScanned = 0;
  let rowLevelFailures = 0;
  let migratedCount = 0;
  let verifiedCount = 0;
  const modifiedIds = new Set();

  const runPass = async () => {
    const rows = db.prepare("SELECT id, updated_at, data FROM portal_students").all();
    for (const row of rows) {
      studentsScanned++;
      const studentId = String(row.id ?? "").trim();
      if (!studentId) {
        rowLevelFailures++;
        countsByState.MISSING_STUDENT_ID++;
        issues.push({ studentId: "(missing)", state: "MISSING_STUDENT_ID" });
        continue;
      }

      let parsed;
      try {
        parsed = typeof row.data === "string" ? JSON.parse(row.data) : row.data;
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("bad");
      } catch {
        rowLevelFailures++;
        countsByState.INVALID_RECORD++;
        issues.push({ studentId, state: "INVALID_RECORD" });
        continue;
      }

      const credsRaw = parsed.universityCredentials;
      if (credsRaw === undefined) continue;
      if (!Array.isArray(credsRaw)) {
        rowLevelFailures++;
        countsByState.INVALID_RECORD++;
        issues.push({ studentId, state: "INVALID_RECORD" });
        continue;
      }

      let rowChanged = false;
      const nextCreds = [];
      for (const rawItem of credsRaw) {
        credentialEntriesScanned++;
        if (!rawItem || typeof rawItem !== "object" || Array.isArray(rawItem)) {
          countsByState.INVALID_RECORD++;
          issues.push({ studentId, state: "INVALID_RECORD" });
          nextCreds.push(rawItem);
          continue;
        }
        const item = { ...rawItem };
        const credId = String(item.id ?? "").trim();
        if (!credId) {
          countsByState.MISSING_CREDENTIAL_ID++;
          issues.push({ studentId, state: "MISSING_CREDENTIAL_ID" });
          nextCreds.push(item);
          continue;
        }
        if (item.passwordEncrypted !== undefined && item.passwordEncrypted !== null && !isEnvelope(item.passwordEncrypted)) {
          countsByState.UNSUPPORTED_ENVELOPE_VERSION++;
          issues.push({ studentId, credId, state: "UNSUPPORTED_ENVELOPE_VERSION" });
          nextCreds.push(item);
          continue;
        }
        if (isEnvelope(item.passwordEncrypted)) {
          if (key) {
            try {
              await decryptSecret(item.passwordEncrypted, key, studentId, credId);
              countsByState.ALREADY_ENCRYPTED++;
              verifiedCount++;
            } catch {
              countsByState.DECRYPTION_FAILED++;
              issues.push({ studentId, credId, state: "DECRYPTION_FAILED" });
            }
          } else {
            countsByState.ALREADY_ENCRYPTED++;
          }
          nextCreds.push(item);
          continue;
        }
        const rawPw = typeof item.password === "string" ? item.password : "";
        if (rawPw.length > 0) {
          countsByState.LEGACY_PLAINTEXT++;
          if (apply && key) {
            const envObj = await encryptSecret(rawPw, key, studentId, credId);
            const rt = await decryptSecret(envObj, key, studentId, credId);
            if (rt !== rawPw) throw new Error(`Verification mismatch for ${studentId}/${credId}`);
            delete item.password;
            item.passwordEncrypted = envObj;
            item.passwordConfigured = true;
            rowChanged = true;
            migratedCount++;
          }
          nextCreds.push(item);
          continue;
        }
        countsByState.EMPTY_OR_MISSING++;
        nextCreds.push(item);
      }

      if (apply && rowChanged) {
        db.prepare("UPDATE portal_students SET data = ?, updated_at = ? WHERE id = ?").run(
          JSON.stringify({ ...parsed, universityCredentials: nextCreds }),
          new Date().toISOString(),
          studentId,
        );
        modifiedIds.add(studentId);
      }
    }
  };

  if (apply) {
    db.exec("BEGIN IMMEDIATE;");
    try {
      await runPass();
      db.exec("COMMIT;");
    } catch (err) {
      db.exec("ROLLBACK;");
      db.close();
      fail(`Transaction rolled back: ${err instanceof Error ? err.message : String(err)}`);
    }
  } else {
    await runPass();
  }
  db.close();

  console.log(
    JSON.stringify(
      {
        mode: apply ? "apply" : "dry-run",
        overallSuccess: issues.length === 0,
        backupInfo,
        studentsScanned,
        studentsModified: modifiedIds.size,
        studentsWithIssues: new Set(issues.map((i) => i.studentId)).size,
        credentialEntriesScanned,
        rowLevelFailures,
        countsByState,
        migratedCount,
        verifiedCount,
        issues,
      },
      null,
      2,
    ),
  );
}

main().catch((err) => fail(err instanceof Error ? err.message : String(err)));
