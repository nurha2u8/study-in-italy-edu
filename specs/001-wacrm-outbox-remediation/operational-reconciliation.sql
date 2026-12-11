-- Read-only exact evidence for the small readiness addition; no application rows/secrets.
SELECT jsonb_build_object(
 'database',current_database(),'server_version',current_setting('server_version'),'read_only',current_setting('transaction_read_only'),
 'history',(SELECT jsonb_agg(to_jsonb(h) ORDER BY h.version) FROM (SELECT version,name,statements FROM supabase_migrations.schema_migrations) h),
 'registry_columns',(SELECT jsonb_agg(to_jsonb(c)) FROM (SELECT column_name,data_type,is_nullable,column_default FROM information_schema.columns
 WHERE table_schema='public' AND table_name='notification_recipient_registry' ORDER BY ordinal_position) c),
 'registry_constraints',(SELECT jsonb_agg(pg_get_constraintdef(oid,true)) FROM pg_constraint WHERE conrelid='public.notification_recipient_registry'::regclass),
 'registry_table',(SELECT jsonb_build_object('owner',pg_get_userbyid(relowner),'rls',relrowsecurity,'acl',relacl::text) FROM pg_class WHERE oid='public.notification_recipient_registry'::regclass),
 'projection',(SELECT jsonb_build_object('definition',pg_get_functiondef(p.oid),'owner',pg_get_userbyid(p.proowner),'config',p.proconfig,'acl',p.proacl::text,
 'grants',(SELECT jsonb_object_agg(r,has_function_privilege(r,p.oid,'EXECUTE')) FROM unnest(ARRAY['anon','authenticated','service_role']) r))
 FROM pg_proc p JOIN pg_namespace n ON p.pronamespace=n.oid WHERE n.nspname='public' AND p.proname='notification_active_recipient_registry_v2'),
 'counts',jsonb_build_object('outbox',(SELECT count(*) FROM public.notification_outbox),'registry',(SELECT count(*) FROM public.notification_recipient_registry),
 'history',(SELECT count(*) FROM public.notification_attempt_history),'recipients',(SELECT count(*) FROM public.notification_recipients))
) AS evidence;
