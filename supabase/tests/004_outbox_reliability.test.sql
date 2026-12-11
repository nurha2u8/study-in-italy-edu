-- Synthetic offline/staging harness. Rollback everything. No external requests.
BEGIN;
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM public.notification_outbox) OR EXISTS(SELECT 1 FROM public.notification_recipient_registry) THEN
  RAISE EXCEPTION 'Disposable empty fixture database required';
 END IF;
END $$;
DO $$
DECLARE a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); e text; d text; token uuid; old_token uuid;
 c record; n integer; i integer; revision integer; baseline bigint; expires timestamptz; replacement uuid:=gen_random_uuid();
BEGIN
 INSERT INTO public.notification_recipient_registry(id) VALUES(a),(b);
 BEGIN PERFORM public.notification_assert_admin_v2('unknown-admin'); RAISE EXCEPTION 'Unknown admin accepted';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'Authorized active admin required' THEN RAISE; END IF; END;
 SELECT document_id,outbox_id INTO d,e FROM public.register_student_document_with_outbox(
 'student-test','academic','synthetic-drive','synthetic.pdf','application/pdf',10,repeat('a',64),'registration-test');
 IF (SELECT count(*) FROM public.notification_recipients WHERE event_id=e)<>2 THEN RAISE EXCEPTION 'Snapshot missing'; END IF;
 -- Staff replacement/config lifecycle never rewrites historical membership or IDs.
 UPDATE public.notification_recipient_registry SET active=false,deactivated_at=now() WHERE id=b;
 INSERT INTO public.notification_recipient_registry(id) VALUES(replacement);
 IF EXISTS(SELECT 1 FROM public.notification_recipients WHERE event_id=e AND recipient_id=replacement)
 OR NOT EXISTS(SELECT 1 FROM public.notification_recipients WHERE event_id=e AND recipient_id=b) THEN RAISE EXCEPTION 'Snapshot silently amended'; END IF;
 UPDATE public.notification_recipient_registry SET active=true,deactivated_at=NULL WHERE id=b;
 UPDATE public.notification_recipient_registry SET active=false,deactivated_at=now() WHERE id=replacement;
 BEGIN UPDATE public.notification_recipient_registry SET id=gen_random_uuid() WHERE id=a; RAISE EXCEPTION 'Identity changed';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'Recipient identity is immutable' THEN RAISE; END IF; END;
 BEGIN UPDATE public.notification_outbox SET lease_token=gen_random_uuid() WHERE id=e; RAISE EXCEPTION 'Partial lease allowed';
 EXCEPTION WHEN check_violation THEN NULL; END;
 BEGIN UPDATE public.notification_outbox SET cancelled_at=now() WHERE id=e; RAISE EXCEPTION 'Partial retention allowed';
 EXCEPTION WHEN check_violation THEN NULL; END;
 IF (SELECT idempotency_key FROM public.notification_outbox WHERE id=e) LIKE '%synthetic%' THEN RAISE EXCEPTION 'Private key'; END IF;
 IF (SELECT outbox_id FROM public.register_student_document_with_outbox('student-test','academic','synthetic-drive-2',
 'synthetic.pdf','application/pdf',10,repeat('a',64),'registration-test'))<>e THEN RAISE EXCEPTION 'Not idempotent'; END IF;
 SELECT * INTO c FROM public.claim_notification_outbox_v2(1); token:=c.lease_token;
 PERFORM public.authorize_notification_recipient_v2(e,token,a);
 PERFORM public.record_notification_recipient_outcome_v2(e,token,a,'accepted');
 PERFORM public.authorize_notification_recipient_v2(e,token,b);
 PERFORM public.record_notification_recipient_outcome_v2(e,token,b,'transient_failure','wacrm_timeout');
 IF (SELECT accepted_count FROM public.notification_outbox_status_v2(50) WHERE id=e)<>1 THEN RAISE EXCEPTION 'Unsafe aggregate'; END IF;
 IF public.settle_notification_outbox_v2(e,token)<>'failed' THEN RAISE EXCEPTION 'Partial sent'; END IF;
 UPDATE public.notification_outbox SET next_retry_at=now()-interval '1 second' WHERE id=e;
 SELECT * INTO c FROM public.claim_notification_outbox_v2(1); old_token:=token; token:=c.lease_token;
 BEGIN PERFORM public.settle_notification_outbox_v2(e,old_token); RAISE EXCEPTION 'Stale mutation';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'ownership_lost' THEN RAISE; END IF; END;
 BEGIN PERFORM public.read_notification_recipients_v2(e,old_token); RAISE EXCEPTION 'Stale read';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'ownership_lost' THEN RAISE; END IF; END;
 BEGIN PERFORM public.authorize_notification_recipient_v2(e,old_token,b); RAISE EXCEPTION 'Stale authorization';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'ownership_lost' THEN RAISE; END IF; END;
 BEGIN PERFORM public.record_notification_recipient_outcome_v2(e,old_token,b,'accepted'); RAISE EXCEPTION 'Stale outcome';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'ownership_lost' THEN RAISE; END IF; END;
 IF public.authorize_notification_recipient_v2(e,token,a) THEN RAISE EXCEPTION 'Accepted resend'; END IF;
 -- Three more abandoned claims then expiry exhausts fifth; no sixth claim.
 FOR i IN 1..3 LOOP
  UPDATE public.notification_outbox SET lease_expires_at=now()-interval '1 second' WHERE id=e;
  PERFORM public.claim_notification_outbox_v2(1);
 END LOOP;
 UPDATE public.notification_outbox SET lease_expires_at=now()-interval '1 second' WHERE id=e;
 IF EXISTS(SELECT 1 FROM public.claim_notification_outbox_v2(1)) THEN RAISE EXCEPTION 'Sixth claim'; END IF;
 IF (SELECT upload_status FROM public.student_documents WHERE id=d)<>'uploaded' OR (SELECT review_status FROM public.student_documents WHERE id=d)<>'pending_review' THEN RAISE EXCEPTION 'Document status changed by notification'; END IF;
 IF (SELECT attempt_count FROM public.notification_outbox WHERE id=e)<>5 THEN RAISE EXCEPTION 'Crash budget'; END IF;
 IF public.requeue_notification_outbox_v2(e,'admin-test','transient_recovery',0,'10000000-0000-4000-8000-000000000001')<>1 THEN RAISE EXCEPTION 'New cycle'; END IF;
 IF public.requeue_notification_outbox_v2(e,'admin-test','transient_recovery',0,'10000000-0000-4000-8000-000000000001')<>1 THEN RAISE EXCEPTION 'Replay'; END IF;
 SELECT * INTO c FROM public.claim_notification_outbox_v2(1); token:=c.lease_token;
 IF public.authorize_notification_recipient_v2(e,token,a) THEN RAISE EXCEPTION 'Accepted lost across cycle'; END IF;
 -- Exhaust the second cycle as well; each cycle gets exactly five claims, lifetime never resets.
 FOR i IN 1..4 LOOP
  UPDATE public.notification_outbox SET lease_expires_at=now()-interval '1 second' WHERE id=e;
  PERFORM public.claim_notification_outbox_v2(1);
 END LOOP;
 UPDATE public.notification_outbox SET lease_expires_at=now()-interval '1 second' WHERE id=e;
 IF EXISTS(SELECT 1 FROM public.claim_notification_outbox_v2(1)) THEN RAISE EXCEPTION 'Second sixth claim'; END IF;
 IF (SELECT attempt_count FROM public.notification_outbox WHERE id=e)<>10 THEN RAISE EXCEPTION 'Lifetime reset'; END IF;
 PERFORM public.requeue_notification_outbox_v2(e,'admin-test','transient_recovery',1,'10000000-0000-4000-8000-000000000002');
 SELECT * INTO c FROM public.claim_notification_outbox_v2(1); token:=c.lease_token;
 IF public.authorize_notification_recipient_v2(e,token,a) THEN RAISE EXCEPTION 'Accepted lost in third cycle'; END IF;
 PERFORM public.authorize_notification_recipient_v2(e,token,b);
 PERFORM public.record_notification_recipient_outcome_v2(e,token,b,'accepted');
 IF public.settle_notification_outbox_v2(e,token)<>'sent' THEN RAISE EXCEPTION 'All accepted not sent'; END IF;
 BEGIN UPDATE public.notification_attempt_history SET outcome='claim' WHERE event_id=e; RAISE EXCEPTION 'History mutable';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'Notification history is append-only' THEN RAISE; END IF; END;
 -- Quarantine assignment alone never permits dispatch; separate authorization required.
 INSERT INTO public.notification_outbox(id,event_type,student_id,idempotency_key,delivery_status)
 VALUES('legacy-test','student_document_uploaded','student-test','notification:legacy-test','quarantined');
 IF EXISTS(SELECT 1 FROM public.claim_notification_outbox_v2(20)) THEN RAISE EXCEPTION 'Quarantine dispatched'; END IF;
 BEGIN PERFORM public.authorize_notification_quarantine_retry_v2('legacy-test','admin-test','legacy_review',0,0,gen_random_uuid()); RAISE EXCEPTION 'Unreviewed retry';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'Reviewed quarantine required' THEN RAISE; END IF; END;
 BEGIN PERFORM public.review_notification_quarantine_v2('legacy-test','admin-test',0,ARRAY[a,b],ARRAY[a],NULL); RAISE EXCEPTION 'Missing evidence';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'Reliable complete recipient evidence required' THEN RAISE; END IF; END;
 revision:=public.review_notification_quarantine_v2('legacy-test','admin-test',0,ARRAY[a,b],ARRAY[a],gen_random_uuid());
 IF (SELECT delivery_status FROM public.notification_outbox WHERE id='legacy-test')<>'quarantined' THEN RAISE EXCEPTION 'Assignment released quarantine'; END IF;
 BEGIN PERFORM public.review_notification_quarantine_v2('legacy-test','admin-test',revision,ARRAY[b],ARRAY[]::uuid[],gen_random_uuid()); RAISE EXCEPTION 'Removed accepted';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'Cannot remove proven accepted recipient' THEN RAISE; END IF; END;
 PERFORM public.authorize_notification_quarantine_retry_v2('legacy-test','admin-test','legacy_review',revision,0,gen_random_uuid());
 UPDATE public.notification_outbox SET next_retry_at=now()+interval '1 day' WHERE id='legacy-test';
 -- Fifth-claim crash after all durable acceptances finalizes without sixth attempt or resend.
 INSERT INTO public.notification_outbox(id,event_type,student_id,idempotency_key,delivery_status,snapshot_initialized,
  attempt_count,cycle_attempt_count,lease_token,lease_expires_at)
 VALUES('accepted-crash','student_document_uploaded','student-test','notification:accepted-crash','processing',true,
  5,5,gen_random_uuid(),now()-interval '1 second');
 INSERT INTO public.notification_recipients(event_id,recipient_id,state,accepted_at) VALUES('accepted-crash',a,'accepted',now());
 IF EXISTS(SELECT 1 FROM public.claim_notification_outbox_v2(20)) THEN RAISE EXCEPTION 'Accepted crash reclaimed'; END IF;
 IF (SELECT delivery_status FROM public.notification_outbox WHERE id='accepted-crash')<>'sent'
 OR (SELECT attempt_count FROM public.notification_outbox WHERE id='accepted-crash')<>5 THEN RAISE EXCEPTION 'Accepted crash did not finalize'; END IF;
 -- Deletion immediately unlinks/cancels both events and purges identifying audit.
 UPDATE public.student_documents SET deleted_at=now() WHERE id=d;
 UPDATE public.portal_students SET active=false WHERE id='student-test';
 IF EXISTS(SELECT 1 FROM public.notification_outbox WHERE student_id IS NOT NULL OR document_id IS NOT NULL OR delivery_status<>'cancelled') THEN RAISE EXCEPTION 'Deletion did not unlink'; END IF;
 IF EXISTS(SELECT 1 FROM public.notification_attempt_history WHERE actor_id IS NOT NULL OR evidence_ref IS NOT NULL OR details IS NOT NULL) THEN RAISE EXCEPTION 'Audit PII retained'; END IF;
 IF EXISTS(SELECT 1 FROM public.claim_notification_outbox_v2(20)) THEN RAISE EXCEPTION 'Cancelled dispatch'; END IF;
 BEGIN PERFORM public.review_notification_quarantine_v2('legacy-test','admin-test',revision,ARRAY[a,b],ARRAY[a],gen_random_uuid()); RAISE EXCEPTION 'Deleted assignment';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'Review conflict' THEN RAISE; END IF; END;
 BEGIN PERFORM public.authorize_notification_quarantine_retry_v2('legacy-test','admin-test','legacy_review',revision,1,gen_random_uuid()); RAISE EXCEPTION 'Deleted authorization';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'Reviewed quarantine required' THEN RAISE; END IF; END;
 SELECT retention_expires_at INTO expires FROM public.notification_outbox WHERE id=e;
 DELETE FROM public.student_documents WHERE id=d;
 IF (SELECT retention_expires_at FROM public.notification_outbox WHERE id=e)<>expires THEN RAISE EXCEPTION 'Deadline extended'; END IF;
 IF public.purge_expired_notification_history_v2(100)<>0 THEN RAISE EXCEPTION 'Early purge'; END IF;
 BEGIN PERFORM public.requeue_notification_outbox_v2(e,'admin-test','transient_recovery',1,gen_random_uuid()); RAISE EXCEPTION 'Deleted requeue';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'Event ineligible' THEN RAISE; END IF; END;
 UPDATE public.notification_outbox SET retention_expires_at=now()-interval '1 second';
 IF public.purge_expired_notification_history_v2(100)<>3 THEN RAISE EXCEPTION 'Expiry purge'; END IF;
 IF public.purge_expired_notification_history_v2(100)<>0 THEN RAISE EXCEPTION 'Repeated purge'; END IF;
 IF EXISTS(SELECT 1 FROM public.notification_attempt_history) OR EXISTS(SELECT 1 FROM public.notification_recipients) THEN RAISE EXCEPTION 'History survived expiry'; END IF;
END $$;
DO $$ DECLARE r record; role_name text; table_name text; BEGIN
 FOREACH role_name IN ARRAY ARRAY['anon','authenticated'] LOOP
  FOR r IN SELECT p.oid::regprocedure AS signature FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
   WHERE n.nspname='public' AND p.proname LIKE '%notification%v2' LOOP
   IF has_function_privilege(role_name,r.signature,'EXECUTE') THEN RAISE EXCEPTION 'Public RPC access'; END IF;
  END LOOP;
 END LOOP;
 FOREACH table_name IN ARRAY ARRAY['notification_recipients','notification_attempt_history','notification_recipient_registry',
 'notification_registration_keys','notification_requeue_requests','notification_cleanup_batches'] LOOP
  IF NOT (SELECT relrowsecurity FROM pg_class WHERE oid=('public.'||table_name)::regclass) THEN RAISE EXCEPTION 'RLS missing'; END IF;
  FOREACH role_name IN ARRAY ARRAY['anon','authenticated','service_role'] LOOP
   IF has_table_privilege(role_name,'public.'||table_name,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE') THEN RAISE EXCEPTION 'Direct private mutation'; END IF;
  END LOOP;
 END LOOP;
 IF has_function_privilege('service_role','public.notification_assert_admin_v2(text)','EXECUTE') THEN RAISE EXCEPTION 'Helper exposed'; END IF;
END $$;
ROLLBACK;
