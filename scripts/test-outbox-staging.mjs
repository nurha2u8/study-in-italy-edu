// Explicit owner-authorized staging acceptance only. No DB credentials or provider configuration read.
import { spawn } from 'node:child_process';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';
const ref = 'ajzjvsdeqhzbrjmlzexm';
if (process.env.OUTBOX_ALLOW_STAGING_ACCEPTANCE !== ref) throw new Error('Explicit staging acceptance opt-in required');
const dir = await mkdtemp(join(tmpdir(), 'outbox-staging-'));
let sequence = 0;
function cli(args) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ['node_modules/supabase/dist/supabase.js', ...args], { windowsHide: true });
    let stdout = ''; let stderr = '';
    child.stdout.on('data', x => { stdout += x; }); child.stderr.on('data', x => { stderr += x; });
    child.on('error', reject);
    child.on('close', code => {
      if (code !== 0) return reject(new Error('Staging query refused: ' + stderr));
      try { resolve(JSON.parse(stdout)); } catch { reject(new Error('Invalid CLI JSON response')); }
    });
  });
}
async function query(sql, readOnly = false) {
  const path = join(dir, `${++sequence}.sql`);
  await writeFile(path, sql);
  return (await cli(['db', 'query', '--remote=' + ref, readOnly ? '--read-only' : '--yes', '--file', path, '--output', 'json'])).rows;
}
const inventory = await cli(['projects', 'list', '--output', 'json']);
const target = inventory.find(p => p.id === ref);
assert.equal(target?.name, 'study-in-italy-staging');
assert.equal(target?.database?.host, `db.${ref}.supabase.co`);
const run = crypto.randomUUID(); const student = 'synthetic-concurrency-' + run;
const recipient = crypto.randomUUID(); const request = crypto.randomUUID();
let created = false; let event; let document;
const checks = [];
const marker = Math.floor(Math.random() * 1000000000) + 1000000000;
async function hold(sql, test) {
  // The advisory marker is acquired AFTER the tested row lock. Observe it in another session.
  const running = query(`BEGIN; SET LOCAL statement_timeout='45s'; ${sql}; SELECT pg_advisory_xact_lock(${marker}); SELECT pg_sleep(15); COMMIT;`);
  let armed = false;
  for (let i = 0; i < 15; i++) {
    const rows = await query(`SELECT EXISTS(SELECT 1 FROM pg_locks WHERE locktype='advisory' AND objid=${marker} AND granted) AS armed`, true);
    if (rows[0].armed) { armed = true; break; }
  }
  assert.ok(armed, 'Test lock marker must be observed');
  try { return await test(running); } finally { await running; }
}
try {
  await query(`BEGIN; DO $$ BEGIN
    IF (SELECT count(*) FROM supabase_migrations.schema_migrations)<>6 OR NOT EXISTS(SELECT 1 FROM supabase_migrations.schema_migrations WHERE version='20261212000001')
    OR EXISTS(SELECT 1 FROM public.notification_outbox) OR EXISTS(SELECT 1 FROM public.notification_recipient_registry)
    OR EXISTS(SELECT 1 FROM public.portal_students) OR EXISTS(SELECT 1 FROM public.portal_staff)
    THEN RAISE EXCEPTION 'Expected empty staging fixture state required'; END IF; END $$;
    INSERT INTO public.portal_students(id,active) VALUES('${student}',true);
    INSERT INTO public.portal_staff(id,active,role) VALUES('${student}',true,'admin');
    INSERT INTO public.notification_recipient_registry(id) VALUES('${recipient}'); COMMIT;`);
  created = true;
  const register = drive => `SELECT * FROM public.register_student_document_with_outbox('${student}','academic','${drive}','synthetic.pdf','application/pdf',10,repeat('a',64),'${request}')`;
  const registrations = await Promise.all([query(register('synthetic-a-' + run)), query(register('synthetic-b-' + run))]);
  assert.equal(registrations[0][0].outbox_id, registrations[1][0].outbox_id);
  assert.equal(registrations[0][0].document_id, registrations[1][0].document_id);
  assert.equal(registrations.flat().filter(r => r.deduplicated).length, 1);
  event = registrations[0][0].outbox_id; document = registrations[0][0].document_id;
  checks.push('concurrent idempotent registration');
  await hold('SELECT * FROM public.claim_notification_outbox_v2(1)', async () => {
    assert.equal((await query('SELECT * FROM public.claim_notification_outbox_v2(1)')).length, 0);
  });
  checks.push('held claim excluded by SKIP LOCKED');
  const original = (await query(`SELECT lease_token FROM public.notification_outbox WHERE id='${event}'`, true))[0].lease_token;
  await query(`UPDATE public.notification_outbox SET lease_expires_at=now()-interval '1 second' WHERE id='${event}'`);
  const current = (await query('SELECT * FROM public.claim_notification_outbox_v2(1)'))[0];
  assert.notEqual(current.lease_token, original);
  await query(`DO $$ BEGIN BEGIN PERFORM public.settle_notification_outbox_v2('${event}','${original}');
    RAISE EXCEPTION 'Stale settlement accepted'; EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'ownership_lost' THEN RAISE; END IF; END; END $$;
    SELECT public.settle_notification_outbox_v2('${event}','${current.lease_token}');`);
  checks.push('expired lease fenced from newer owner');
  const requeues = await Promise.allSettled([query(`SELECT public.requeue_notification_outbox_v2('${event}','${student}','transient_recovery',0,'${crypto.randomUUID()}')`), query(`SELECT public.requeue_notification_outbox_v2('${event}','${student}','transient_recovery',0,'${crypto.randomUUID()}')`)]);
  assert.equal(requeues.filter(r => r.status === 'fulfilled').length, 1);
  const cycle = (await query(`SELECT retry_cycle,attempt_count FROM public.notification_outbox WHERE id='${event}'`, true))[0];
  assert.equal(cycle.retry_cycle, 1); assert.equal(cycle.attempt_count, 2);
  checks.push('competing requeue advances one cycle without resetting lifetime');
  const claim = (await query('SELECT * FROM public.claim_notification_outbox_v2(1)'))[0];
  await hold(`UPDATE public.student_documents SET deleted_at=now() WHERE id='${document}'`, async running => {
    const settlement = query(`SELECT public.settle_notification_outbox_v2('${event}','${claim.lease_token}')`).then(() => false, e => /ownership_lost/.test(e.message));
    await running;
    assert.equal(await settlement, true);
  });
  const cancelled = (await query(`SELECT delivery_status,student_id,document_id FROM public.notification_outbox WHERE id='${event}'`, true))[0];
  assert.deepEqual(cancelled, { delivery_status: 'cancelled', student_id: null, document_id: null });
  checks.push('settlement racing committed deletion rejected');
  await query(`UPDATE public.notification_outbox SET retention_expires_at=now()-interval '1 second' WHERE id='${event}' AND delivery_status='cancelled'`);
  const purges = await Promise.all([query('SELECT public.purge_expired_notification_history_v2(100) AS n'), query('SELECT public.purge_expired_notification_history_v2(100) AS n')]);
  assert.equal(purges.flat().reduce((n, r) => n + r.n, 0), 1);
  assert.equal((await query('SELECT public.purge_expired_notification_history_v2(100) AS n'))[0].n, 0);
  checks.push('concurrent retention purge exactly once and repeat-safe');
  console.log(JSON.stringify({ status: 'PASS', project_ref: ref, checks }, null, 2));
} finally {
  if (created) {
    // Scope all mutation to this run. History removal only via retention RPC.
    await query(`BEGIN; DELETE FROM public.portal_students WHERE id='${student}';
      UPDATE public.notification_outbox SET retention_expires_at=now()-interval '1 second' WHERE id='${event}' AND delivery_status='cancelled';
      SELECT public.purge_expired_notification_history_v2(100);
      DELETE FROM public.notification_recipient_registry WHERE id='${recipient}';
      DELETE FROM public.portal_staff WHERE id='${student}'; COMMIT;`);
  }
}
