// Offline PostgreSQL validation: isolated PGlite, synthetic fixtures only. Never reads environment secrets.
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const runtime = process.argv[2];
if (!runtime)
  throw new Error("Pass absolute path to separately installed @electric-sql/pglite/dist/index.js");
const { PGlite } = await import(pathToFileURL(runtime).href);
const db = new PGlite();
try {
  await db.exec("CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role BYPASSRLS;");
  const foundation=readFileSync(new URL('../supabase/migrations/20261211000002_unified_d1_foundation.sql',import.meta.url),'utf8');
  for (const table of ['portal_staff','portal_students']) {
    const start=foundation.indexOf('CREATE TABLE IF NOT EXISTS public.'+table+' (');
    const end=foundation.indexOf('\n);',start);
    if(start<0 || end<0) throw new Error('Source baseline table unavailable');
    await db.exec(foundation.slice(start,end+4));
  }
  await db.exec(`INSERT INTO public.portal_students(id,active) VALUES('student-test',true);
    INSERT INTO public.portal_staff(id,active,role) VALUES('admin-test',true,'admin');`);
  for (const name of [
    "20261211000003_student_documents_and_outbox.sql",
    "20261211000005_outbox_lease_and_requeue.sql",
  ])
    await db.exec(readFileSync(new URL("../supabase/migrations/" + name, import.meta.url), "utf8"));
  await db.exec(`INSERT INTO public.notification_outbox(id,event_type,student_id,idempotency_key,delivery_status,attempt_count)
    VALUES('legacy-before','student_document_uploaded','student-test','doc-upload:private-drive','failed',9),
    ('sent-before','student_document_uploaded','student-test','doc-upload:other-private-drive','sent',2);`);
  await db.exec(
    readFileSync(
      new URL("../supabase/migrations/20261212000001_outbox_reliability_v2.sql", import.meta.url),
      "utf8",
    ),
  );
  const legacy = (
    await db.query(`SELECT delivery_status,attempt_count,cycle_attempt_count,snapshot_initialized,idempotency_key
    FROM public.notification_outbox WHERE id='legacy-before'`)
  ).rows[0];
  assert.equal(legacy.delivery_status, "quarantined");
  assert.equal(legacy.attempt_count, 9);
  assert.equal(legacy.cycle_attempt_count, 5);
  assert.equal(legacy.snapshot_initialized, false);
  assert.match(legacy.idempotency_key, /^notification:[0-9a-f-]{36}$/);
  assert.equal(
    (
      await db.query(
        `SELECT delivery_status FROM public.notification_outbox WHERE id='sent-before'`,
      )
    ).rows[0].delivery_status,
    "sent",
  );
  assert.equal(
    (await db.query(`SELECT count(*)::integer AS n FROM public.notification_recipients`)).rows[0].n,
    0,
  );
  await db.exec(`SELECT public.cancel_notification_history_v2('student-test',NULL,now());
    UPDATE public.notification_outbox SET retention_expires_at=now()-interval '1 second';
    SELECT public.purge_expired_notification_history_v2(100);`);
  await db.exec(
    readFileSync(
      new URL("../supabase/tests/004_outbox_reliability.test.sql", import.meta.url),
      "utf8",
    ),
  );
  assert.equal(
    (
      await db.query(
        `SELECT has_function_privilege('service_role','public.claim_notification_outbox(integer)','EXECUTE') AS allowed`,
      )
    ).rows[0].allowed,
    false,
  );
  for (const role of ["anon", "authenticated", "service_role"]) {
    await db.exec(`SET ROLE ${role}`);
    await assert.rejects(db.query("SELECT * FROM public.notification_recipients"));
    await assert.rejects(db.query("SELECT public.claim_notification_outbox(1)"));
    await assert.rejects(
      db.query("SELECT public.cancel_notification_history_v2('student-test',NULL,now())"),
    );
    if (role === "service_role") {
      assert.equal(
        (await db.query("SELECT * FROM public.claim_notification_outbox_v2(1)")).rows.length,
        0,
      );
      await assert.rejects(db.query("UPDATE public.notification_outbox SET attempt_count=0"));
    } else {
      await assert.rejects(db.query("SELECT * FROM public.claim_notification_outbox_v2(1)"));
      await assert.rejects(db.query("SELECT * FROM public.notification_outbox"));
    }
    await db.exec("RESET ROLE");
  }
  const publicGrants =
    await db.query(`SELECT count(*)::integer AS n FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace,
    LATERAL aclexplode(COALESCE(p.proacl,acldefault('f',p.proowner))) acl
    WHERE n.nspname='public' AND p.proname LIKE '%notification%v2' AND acl.grantee=0`);
  assert.equal(publicGrants.rows[0].n, 0);
  console.log(
    "PASS: local PostgreSQL migration, legacy backfill, behavioral fixtures, effective role denials and PUBLIC grants",
  );
} finally {
  await db.close();
}
