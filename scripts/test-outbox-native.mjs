// Disposable loopback-only native PostgreSQL verification. No application secrets read or logged.
import { pathToFileURL } from "node:url";
import { readFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawn } from "node:child_process";
import net from "node:net";
const runtime = process.argv[2];
if (!runtime)
  throw new Error("Pass absolute path to separately installed embedded-postgres package entry");
const { default: EmbeddedPostgres } = await import(pathToFileURL(runtime).href);
const root = process.cwd();
const listener = net.createServer();
await new Promise((resolve) => listener.listen(0, "127.0.0.1", resolve));
const port = listener.address().port;
await new Promise((resolve) => listener.close(resolve));
const password = crypto.randomUUID();
const pg = new EmbeddedPostgres({
  databaseDir: join(mkdtempSync(join(tmpdir(), "task12f-native-")), "db"),
  port,
  user: "postgres",
  password,
  persistent: true,
  createPostgresUser: false,
  postgresFlags: ["-h", "127.0.0.1"],
  onLog: () => {},
  onError: () => {},
});
let client;
let started = false;
try {
  await pg.initialise();
  await pg.start();
  started = true;
  client = pg.getPgClient();
  await client.connect();
  await client.query(
    "CREATE ROLE anon;CREATE ROLE authenticated;CREATE ROLE service_role BYPASSRLS;",
  );
  const foundation = readFileSync(
    join(root, "supabase/migrations/20261211000002_unified_d1_foundation.sql"),
    "utf8",
  );
  for (const table of ["portal_staff", "portal_students"]) {
    const start = foundation.indexOf("CREATE TABLE IF NOT EXISTS public." + table + " (");
    const end = foundation.indexOf("\n);", start);
    await client.query(foundation.slice(start, end + 4));
  }
  for (const name of [
    "20261211000003_student_documents_and_outbox.sql",
    "20261211000005_outbox_lease_and_requeue.sql",
    "20261212000001_outbox_reliability_v2.sql",
  ])
    await client.query(readFileSync(join(root, "supabase/migrations", name), "utf8"));
  await client.query(
    "INSERT INTO public.portal_students(id,active) VALUES('student-test',true);INSERT INTO public.portal_staff(id,active,role) VALUES('admin-test',true,'admin');",
  );
  await client.query(
    readFileSync(join(root, "supabase/tests/004_outbox_reliability.test.sql"), "utf8"),
  );
  await client.query(
    "DELETE FROM public.portal_students WHERE id='student-test';DELETE FROM public.portal_staff WHERE id='admin-test';",
  );
  await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [join(root, "scripts/test-outbox-concurrency.mjs")], {
      cwd: root,
      windowsHide: true,
      env: {
        ...process.env,
        OUTBOX_ALLOW_LOCAL_DATABASE_TESTS: "true",
        OUTBOX_TEST_DATABASE_URL: `postgresql://postgres:${password}@127.0.0.1:${port}/postgres`,
      },
      stdio: ["ignore", "pipe", "pipe"],
    });
    let output = "";
    child.stdout.on("data", (b) => {
      output += b.toString();
    });
    child.stderr.on("data", () => {});
    const timeout = setTimeout(() => {
      child.kill();
      reject(new Error("Local concurrency timeout"));
    }, 45000);
    child.on("error", () => {
      clearTimeout(timeout);
      reject(new Error("Local runner launch failed"));
    });
    child.on("close", (code) => {
      clearTimeout(timeout);
      if (code === 0) {
        console.log(output.trim());
        resolve();
      } else reject(new Error("Local concurrency harness failed, exit " + code));
    });
  });
  console.log("PASS: native PostgreSQL 17 SQL behavioral harness and two independent connections");
} catch (error) {
  console.error("Local native validation failed:", error.code || error.name);
  process.exitCode = 1;
} finally {
  if (client) await client.end().catch(() => {});
  if (started) await pg.stop();
}
