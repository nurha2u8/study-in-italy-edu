-- New readiness projection only. Synthetic rollback fixtures, explicit staging remote required.
BEGIN;
SET LOCAL statement_timeout='30s';
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM public.notification_outbox) OR EXISTS(SELECT 1 FROM public.notification_recipient_registry)
 THEN RAISE EXCEPTION 'Empty synthetic fixture state required'; END IF;
 IF has_function_privilege('anon','public.notification_active_recipient_registry_v2()','EXECUTE')
 OR has_function_privilege('authenticated','public.notification_active_recipient_registry_v2()','EXECUTE')
 OR NOT has_function_privilege('service_role','public.notification_active_recipient_registry_v2()','EXECUTE')
 OR EXISTS(SELECT 1 FROM pg_proc p,aclexplode(p.proacl) a WHERE p.oid='public.notification_active_recipient_registry_v2()'::regprocedure AND a.grantee=0)
 THEN RAISE EXCEPTION 'Readiness RPC ACL mismatch'; END IF;
END $$;
INSERT INTO public.notification_recipient_registry(id) VALUES('10000000-0000-4000-8000-000000000001'),('10000000-0000-4000-8000-000000000002');
INSERT INTO public.notification_recipient_registry(id,active,deactivated_at) VALUES('10000000-0000-4000-8000-000000000003',false,now());
SET LOCAL ROLE service_role;
DO $$ BEGIN
 IF (SELECT count(*) FROM public.notification_active_recipient_registry_v2())<>2 THEN RAISE EXCEPTION 'Active projection mismatch'; END IF;
 BEGIN PERFORM 1 FROM public.notification_recipient_registry;RAISE EXCEPTION 'Direct registry exposed';EXCEPTION WHEN insufficient_privilege THEN NULL;END;
END $$;
RESET ROLE;
INSERT INTO public.notification_recipient_registry(id) SELECT gen_random_uuid() FROM generate_series(1,25);
DO $$ BEGIN
 IF (SELECT count(*) FROM public.notification_active_recipient_registry_v2())<>21 THEN RAISE EXCEPTION 'Projection not bounded'; END IF;
 IF EXISTS(SELECT 1 FROM public.notification_outbox) OR EXISTS(SELECT 1 FROM public.notification_attempt_history) THEN RAISE EXCEPTION 'Readiness modified history'; END IF;
END $$;
SET LOCAL ROLE anon;
DO $$ BEGIN BEGIN PERFORM public.notification_active_recipient_registry_v2();RAISE EXCEPTION 'Browser registry exposed';EXCEPTION WHEN insufficient_privilege THEN NULL;END;END $$;
RESET ROLE;
SET LOCAL ROLE authenticated;
DO $$ BEGIN BEGIN PERFORM public.notification_active_recipient_registry_v2();RAISE EXCEPTION 'Browser registry exposed';EXCEPTION WHEN insufficient_privilege THEN NULL;END;END $$;
RESET ROLE;
ROLLBACK;
SELECT 'PASS' AS bounded_active_projection_and_role_restrictions;
