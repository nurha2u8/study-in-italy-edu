-- Execute only on approved staging. No fixture changes or provider requests.
BEGIN;
SET LOCAL statement_timeout='30s';
DO $$ DECLARE role_name text; table_name text; f record; BEGIN
 FOREACH role_name IN ARRAY ARRAY['anon','authenticated','service_role'] LOOP
  EXECUTE format('SET LOCAL ROLE %I',role_name);
  FOREACH table_name IN ARRAY ARRAY['notification_outbox','notification_recipient_registry','notification_recipients',
   'notification_attempt_history','notification_requeue_requests','notification_registration_keys','notification_cleanup_batches'] LOOP
   BEGIN EXECUTE format('SELECT 1 FROM public.%I LIMIT 0',table_name);
    RAISE EXCEPTION 'Unexpected direct SELECT access for %',role_name;
   EXCEPTION WHEN insufficient_privilege THEN NULL; END;
   BEGIN EXECUTE format('DELETE FROM public.%I WHERE false',table_name);
    RAISE EXCEPTION 'Unexpected direct DELETE access for %',role_name;
   EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  END LOOP;
  BEGIN PERFORM public.claim_notification_outbox(1); RAISE EXCEPTION 'Unfenced v1 exposed';
   EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN PERFORM public.notification_assert_admin_v2('synthetic-unknown'); RAISE EXCEPTION 'Internal helper exposed';
   EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  IF role_name<>'service_role' THEN
   BEGIN PERFORM public.claim_notification_outbox_v2(1); RAISE EXCEPTION 'Anonymous v2 claim exposed';
    EXCEPTION WHEN insufficient_privilege THEN NULL; END;
   BEGIN PERFORM public.register_student_document_with_outbox('synthetic-unknown','academic','synthetic','synthetic.pdf','application/pdf',1,NULL,'synthetic');
    RAISE EXCEPTION 'Anonymous registration exposed'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  ELSE
   PERFORM public.notification_outbox_status_v2(1);
  END IF;
  RESET ROLE;
 END LOOP;
 FOR f IN SELECT p.oid,p.proname,p.proowner,p.prosecdef,p.proconfig,p.proacl FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  WHERE n.nspname='public' AND (p.proname LIKE '%notification%v2' OR p.proname='register_student_document_with_outbox') LOOP
  IF pg_get_userbyid(f.proowner)<>'postgres' THEN RAISE EXCEPTION 'Unexpected owner'; END IF;
  IF EXISTS(SELECT 1 FROM aclexplode(COALESCE(f.proacl,acldefault('f',f.proowner))) WHERE grantee=0 AND privilege_type='EXECUTE') THEN RAISE EXCEPTION 'PUBLIC execute'; END IF;
 END LOOP;
END $$;
ROLLBACK;
SELECT 'PASS' AS effective_role_denials_and_service_projection;
