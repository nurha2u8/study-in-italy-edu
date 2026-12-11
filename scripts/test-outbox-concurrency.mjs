// Real two-session PostgreSQL harness. Explicit LOOPBACK disposable database only.
// Never staging/production; never reads application SUPABASE_* or provider configuration.
import postgres from "postgres";
import assert from "node:assert/strict";
const url = process.env.OUTBOX_TEST_DATABASE_URL;
if (!url || process.env.OUTBOX_ALLOW_LOCAL_DATABASE_TESTS !== "true") {
  console.log("BLOCKED: explicit disposable local PostgreSQL URL/opt-in unavailable");
  process.exit(2);
}
let parsed;
try {
  parsed = new URL(url);
} catch {
  throw new Error("Invalid local database configuration");
}
if (!["localhost", "127.0.0.1", "[::1]"].includes(parsed.hostname))
  throw new Error("Only loopback disposable databases allowed");
const a = postgres(url, { max: 1, onnotice: () => {} });
const b = postgres(url, { max: 1, onnotice: () => {} });
const id = crypto.randomUUID();
const student = "outbox-concurrency-" + id;
const recipient = crypto.randomUUID();
const event = crypto.randomUUID();

let fixtureCreated = false;
let releaseHeld;
let firstTransaction;
try {
  const [existing] = await a`SELECT count(*)::integer AS n FROM public.notification_outbox`;
  if (existing.n !== 0) throw new Error("Empty disposable database required");
  await a`INSERT INTO public.portal_students(id,active) VALUES(${student},true)`;
  fixtureCreated = true;
  await a`INSERT INTO public.notification_recipient_registry(id) VALUES(${recipient})`;
  await a`INSERT INTO public.notification_outbox(id,event_type,student_id,idempotency_key,snapshot_initialized)
 VALUES(${event},'student_document_uploaded',${student},${"notification:" + id},true)`;
  await a`INSERT INTO public.notification_recipients(event_id,recipient_id) VALUES(${event},${recipient})`;
  const held = new Promise((resolve) => {
    releaseHeld = resolve;
  });
  let ready;
  const locked = new Promise((resolve) => {
    ready = resolve;
  });
  const first = a.begin(async (tx) => {
    const [row] = await tx`SELECT * FROM public.claim_notification_outbox_v2(1)`;
    assert.equal(row.id, event);
    ready();
    await held;
    return row;
  });
  firstTransaction = first;
  await Promise.race([
    locked,
    first.then(
      () => {},
      (error) => {
        throw error;
      },
    ),
  ]);
  let competing;
  try {
    competing = await b`SELECT * FROM public.claim_notification_outbox_v2(1)`;
  } finally {
    releaseHeld();
  }
  assert.equal(competing.length, 0);
  const original = await first;
  await b`UPDATE public.notification_outbox SET lease_expires_at=now()-interval '1 second' WHERE id=${event}`;
  const [newClaim] = await b`SELECT * FROM public.claim_notification_outbox_v2(1)`;
  assert.notEqual(newClaim.lease_token, original.lease_token);
  await assert.rejects(
    a`SELECT public.settle_notification_outbox_v2(${event},${original.lease_token})`,
  );
  await b`SELECT public.settle_notification_outbox_v2(${event},${newClaim.lease_token})`;
  await a`INSERT INTO public.portal_staff(id,active,role) VALUES(${student},true,'admin')`;
  const racing = await Promise.allSettled([
    a`SELECT public.requeue_notification_outbox_v2(${event},${student},'transient_recovery',0,${crypto.randomUUID()})`,
    b`SELECT public.requeue_notification_outbox_v2(${event},${student},'transient_recovery',0,${crypto.randomUUID()})`,
  ]);
  assert.equal(racing.filter((result) => result.status === "fulfilled").length, 1);
  const [cycle] =
    await a`SELECT retry_cycle,attempt_count FROM public.notification_outbox WHERE id=${event}`;
  assert.equal(cycle.retry_cycle, 1);
  assert.equal(cycle.attempt_count, 2);
  const [thirdClaim] = await a`SELECT * FROM public.claim_notification_outbox_v2(1)`;
  await a`UPDATE public.portal_students SET active=false WHERE id=${student}`;
  await assert.rejects(
    b`SELECT public.settle_notification_outbox_v2(${event},${thirdClaim.lease_token})`,
  );
  const [row] =
    await a`SELECT delivery_status,student_id,document_id FROM public.notification_outbox WHERE id=${event}`;
  assert.deepEqual(row, { delivery_status: "cancelled", student_id: null, document_id: null });
  console.log("PASS: two-session SKIP LOCKED, stale lease, requeue race and cancellation");
} finally {
  if (releaseHeld) releaseHeld();
  if (firstTransaction) await firstTransaction.catch(() => {});
  // Only synthetic IDs created by this run. History cleanup through retention RPC, never direct deletion.
  if (fixtureCreated) {
    await a`DELETE FROM public.portal_students WHERE id=${student}`;
    await a`UPDATE public.notification_outbox SET retention_expires_at=now()-interval '1 second' WHERE id=${event} AND delivery_status='cancelled'`;
    await a`SELECT public.purge_expired_notification_history_v2(500)`;
    await a`DELETE FROM public.notification_recipient_registry WHERE id=${recipient}`;
    await a`DELETE FROM public.portal_staff WHERE id=${student}`;
  }
  await Promise.all([a.end(), b.end()]);
}
