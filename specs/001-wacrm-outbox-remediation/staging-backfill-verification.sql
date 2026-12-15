-- Synthetic legacy fixtures created for this task only. No provider calls.
BEGIN; SET LOCAL lock_timeout='5s'; SET LOCAL statement_timeout='20s';
DO $$ DECLARE a public.notification_outbox%ROWTYPE; b public.notification_outbox%ROWTYPE; n integer;
BEGIN
 SELECT * INTO STRICT a FROM public.notification_outbox WHERE id='06a36388-9fe0-4af1-a463-614371903fcc';
 SELECT * INTO STRICT b FROM public.notification_outbox WHERE id='85ed59c1-7517-4417-b480-55a01bed7729';
 IF a.student_id<>'outbox-staging-audit-f93b3f56cf0644e5b1510d7c70216b40' OR b.student_id<>a.student_id THEN RAISE EXCEPTION 'Unexpected fixture ownership'; END IF;
 IF a.delivery_status<>'quarantined' OR a.attempt_count<>9 OR a.cycle_attempt_count<>5
 OR b.delivery_status<>'sent' OR b.attempt_count<>2 OR b.cycle_attempt_count<>2 THEN RAISE EXCEPTION 'Backfill state mismatch'; END IF;
 IF a.idempotency_key !~ '^notification:[0-9a-f-]{36}$' OR b.idempotency_key !~ '^notification:[0-9a-f-]{36}$'
 OR a.provider_message_id IS NOT NULL OR b.provider_message_id IS NOT NULL THEN RAISE EXCEPTION 'Backfill privacy mismatch'; END IF;
 IF EXISTS(SELECT 1 FROM public.notification_recipients WHERE event_id IN(a.id,b.id))
 OR a.snapshot_initialized OR b.snapshot_initialized THEN RAISE EXCEPTION 'Historical membership invented'; END IF;
 IF (SELECT count(*) FROM public.notification_attempt_history WHERE event_id IN(a.id,b.id) AND outcome='legacy_baseline')<>2 THEN RAISE EXCEPTION 'Legacy baselines missing'; END IF;
 IF EXISTS(SELECT 1 FROM public.claim_notification_outbox_v2(20)) THEN RAISE EXCEPTION 'Legacy automatically dispatched'; END IF;
 DELETE FROM public.portal_students WHERE id='outbox-staging-audit-f93b3f56cf0644e5b1510d7c70216b40';
 IF EXISTS(SELECT 1 FROM public.notification_outbox WHERE id IN(a.id,b.id) AND
 (delivery_status<>'cancelled' OR student_id IS NOT NULL OR document_id IS NOT NULL OR lease_token IS NOT NULL)) THEN RAISE EXCEPTION 'Hard deletion failed'; END IF;
 -- Task synthetic fixtures only: simulate expiry, never alter unrelated events.
 UPDATE public.notification_outbox SET retention_expires_at=clock_timestamp()-interval '1 second' WHERE id IN(a.id,b.id) AND delivery_status='cancelled';
 n:=public.purge_expired_notification_history_v2(100);
 IF n<>2 OR EXISTS(SELECT 1 FROM public.notification_outbox WHERE id IN(a.id,b.id)) THEN RAISE EXCEPTION 'Synthetic backfill cleanup failed'; END IF;
END $$;
COMMIT;
SELECT 'PASS' AS backfill_and_scoped_cleanup,2 AS synthetic_events_verified;
