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
let event;
let document;

let fixtureCreated = false;
let releaseHeld;
let firstTransaction;
try {
  const [existing] = await a`SELECT count(*)::integer AS n FROM public.notification_outbox`;
  if (existing.n !== 0) throw new Error("Empty disposable database required");
  await a`INSERT INTO public.portal_students(id,active) VALUES(${student},true)`;
  fixtureCreated = true;
  await a`INSERT INTO public.notification_recipient_registry(id) VALUES(${recipient})`;
  const checksum = "a".repeat(64);
  const registrationKey = "registration-" + id;
  const [registrationA, registrationB] = await Promise.all([
    a`SELECT * FROM public.register_student_document_with_outbox(${student},'academic',${"drive-a-" + id},'synthetic.pdf','application/pdf',10,${checksum},${registrationKey})`,
    b`SELECT * FROM public.register_student_document_with_outbox(${student},'academic',${"drive-b-" + id},'synthetic.pdf','application/pdf',10,${checksum},${registrationKey})`,
  ]);
  assert.equal(registrationA[0].document_id, registrationB[0].document_id);
  assert.equal(registrationA[0].outbox_id, registrationB[0].outbox_id);
  assert.equal(
    [registrationA[0].deduplicated, registrationB[0].deduplicated].filter(Boolean).length,
    1,
  );
  event = registrationA[0].outbox_id;
  document = registrationA[0].document_id;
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
  let deletionReady;
  const deletionLocked = new Promise((resolve) => {
    deletionReady = resolve;
  });
  const deletionHeld = new Promise((resolve) => {
    releaseHeld = resolve;
  });
  const deletion = a.begin(async (tx) => {
    await tx`UPDATE public.student_documents SET deleted_at=now() WHERE id=${document}`;
    deletionReady();
    await deletionHeld;
  });
  firstTransaction = deletion;
  await Promise.race([
    deletionLocked,
    deletion.then(
      () => {},
      (error) => {
        throw error;
      },
    ),
  ]);
  let competingSettled = false;
  const settlement =
    b`SELECT public.settle_notification_outbox_v2(${event},${thirdClaim.lease_token})`.then(
      () => {
        competingSettled = true;
        return false;
      },
      () => {
        competingSettled = true;
        return true;
      },
    );
  // Start the statement while cancellation owns the event lock, then commit cancellation.
  await new Promise((resolve) => setTimeout(resolve, 50));
  assert.equal(competingSettled, false);
  releaseHeld();
  await deletion;
  assert.equal(await settlement, true);
  const [row] =
    await a`SELECT delivery_status,student_id,document_id FROM public.notification_outbox WHERE id=${event}`;
  assert.deepEqual(row, { delivery_status: "cancelled", student_id: null, document_id: null });
  await a`UPDATE public.notification_outbox SET retention_expires_at=now()-interval '1 second' WHERE id=${event}`;
  const purges = await Promise.all([
    a`SELECT public.purge_expired_notification_history_v2(100) AS n`,
    b`SELECT public.purge_expired_notification_history_v2(100) AS n`,
  ]);
  assert.equal(
    purges.reduce((sum, result) => sum + result[0].n, 0),
    1,
  );
  assert.equal((await a`SELECT public.purge_expired_notification_history_v2(100) AS n`)[0].n, 0);
  console.log(
    "PASS: two-session registration, SKIP LOCKED, stale lease, requeue/cancellation races and concurrent purge",
  );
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
