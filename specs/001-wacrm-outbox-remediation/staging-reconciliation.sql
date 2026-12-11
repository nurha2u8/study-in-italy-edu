-- Read-only catalog/aggregate evidence. Explicit CLI --remote=<approved-ref> --read-only required.
SELECT jsonb_build_object(
 'session',jsonb_build_object('database',current_database(),'user',current_user,'server_version',current_setting('server_version'),
 'transaction_read_only',current_setting('transaction_read_only'),'project_ref_setting',current_setting('app.settings.project_ref',true)),
 'columns',(SELECT jsonb_agg(to_jsonb(x) ORDER BY x.table_name,x.ordinal_position) FROM
 (SELECT table_name,column_name,ordinal_position,data_type,udt_name,is_nullable,column_default,is_identity,identity_generation
 FROM information_schema.columns WHERE table_schema='public' AND table_name IN
 ('notification_outbox','student_documents','portal_students','portal_staff','notification_recipient_registry','notification_recipients',
 'notification_attempt_history','notification_requeue_requests','notification_registration_keys','notification_cleanup_batches')) x),
 'constraints',(SELECT jsonb_agg(to_jsonb(x) ORDER BY x.table_name,x.name) FROM
 (SELECT c.relname table_name,k.conname name,k.contype type,pg_get_constraintdef(k.oid,true) definition,k.convalidated validated
 FROM pg_constraint k JOIN pg_class c ON c.oid=k.conrelid JOIN pg_namespace n ON n.oid=c.relnamespace
 WHERE n.nspname='public' AND c.relname IN ('notification_outbox','student_documents','portal_students','portal_staff',
 'notification_recipient_registry','notification_recipients','notification_attempt_history','notification_requeue_requests',
 'notification_registration_keys','notification_cleanup_batches')) x),
 'indexes',(SELECT jsonb_agg(to_jsonb(x) ORDER BY x.tablename,x.indexname) FROM
 (SELECT tablename,indexname,indexdef FROM pg_indexes WHERE schemaname='public' AND tablename IN
 ('notification_outbox','student_documents','portal_students','portal_staff','notification_recipient_registry','notification_recipients',
 'notification_attempt_history','notification_requeue_requests','notification_registration_keys','notification_cleanup_batches')) x),
 'tables',(SELECT jsonb_agg(to_jsonb(x) ORDER BY x.name) FROM
 (SELECT c.relname name,pg_get_userbyid(c.relowner) owner,c.relrowsecurity rls,c.relforcerowsecurity force_rls,c.relacl::text acl
 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind IN ('r','p')
 AND c.relname IN ('notification_outbox','student_documents','portal_students','portal_staff','notification_recipient_registry','notification_recipients',
 'notification_attempt_history','notification_requeue_requests','notification_registration_keys','notification_cleanup_batches')) x),
 'policies',(SELECT jsonb_agg(to_jsonb(x) ORDER BY x.tablename,x.policyname) FROM
 (SELECT * FROM pg_policies WHERE schemaname='public' AND tablename IN
 ('notification_outbox','student_documents','portal_students','portal_staff','notification_recipient_registry','notification_recipients',
 'notification_attempt_history','notification_requeue_requests','notification_registration_keys','notification_cleanup_batches')) x),
 'functions',(SELECT jsonb_agg(to_jsonb(x) ORDER BY x.name,x.signature) FROM
 (SELECT p.proname name,p.oid::regprocedure::text signature,pg_get_userbyid(p.proowner) owner,p.prosecdef security_definer,
 p.proconfig config,p.proacl::text acl,pg_get_functiondef(p.oid) definition,
 (SELECT jsonb_object_agg(r,has_function_privilege(r,p.oid,'EXECUTE')) FROM unnest(ARRAY['anon','authenticated','service_role']) r) effective_execute,
 (SELECT jsonb_agg(to_jsonb(a)) FROM aclexplode(COALESCE(p.proacl,acldefault('f',p.proowner))) a) acl_expanded
 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public'
 AND (p.proname IN ('register_student_document_with_outbox','claim_notification_outbox','settle_notification_outbox','requeue_notification_outbox')
 OR p.proname LIKE '%notification%v2')) x),
 'effective_table_privileges',(SELECT jsonb_agg(to_jsonb(x) ORDER BY x.name,x.role,x.privilege) FROM
 (SELECT c.relname name,r role,priv privilege,has_table_privilege(r,c.oid,priv) allowed
 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
 CROSS JOIN unnest(ARRAY['anon','authenticated','service_role']) r
 CROSS JOIN unnest(ARRAY['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER']) priv
 WHERE n.nspname='public' AND c.relkind='r' AND c.relname IN
 ('notification_outbox','student_documents','portal_students','portal_staff','notification_recipient_registry','notification_recipients',
 'notification_attempt_history','notification_requeue_requests','notification_registration_keys','notification_cleanup_batches')) x),
 'column_acls',(SELECT jsonb_agg(to_jsonb(x) ORDER BY x.table_name,x.column_name) FROM
 (SELECT c.relname table_name,a.attname column_name,a.attacl::text acl,
 (SELECT jsonb_object_agg(r,has_column_privilege(r,c.oid,a.attnum,'SELECT')) FROM unnest(ARRAY['anon','authenticated','service_role']) r) effective_select,
 (SELECT jsonb_object_agg(r,has_column_privilege(r,c.oid,a.attnum,'UPDATE')) FROM unnest(ARRAY['anon','authenticated','service_role']) r) effective_update
 FROM pg_attribute a JOIN pg_class c ON c.oid=a.attrelid JOIN pg_namespace n ON n.oid=c.relnamespace
 WHERE n.nspname='public' AND a.attnum>0 AND NOT a.attisdropped AND c.relkind='r' AND c.relname IN
 ('notification_outbox','student_documents','portal_students','portal_staff','notification_recipient_registry','notification_recipients',
 'notification_attempt_history','notification_requeue_requests','notification_registration_keys','notification_cleanup_batches')) x),
 'sequences',(SELECT jsonb_agg(to_jsonb(x)) FROM
 (SELECT c.relname name,pg_get_userbyid(c.relowner) owner,c.relacl::text acl,
 (SELECT jsonb_object_agg(r,has_sequence_privilege(r,c.oid,'USAGE,SELECT,UPDATE')) FROM unnest(ARRAY['anon','authenticated','service_role']) r) effective_any
 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind='S' AND c.relname LIKE 'notification%') x),
 'default_acls',(SELECT jsonb_agg(to_jsonb(x)) FROM
 (SELECT pg_get_userbyid(d.defaclrole) owner,COALESCE(n.nspname,'<global>') namespace,d.defaclobjtype type,d.defaclacl::text acl
 FROM pg_default_acl d LEFT JOIN pg_namespace n ON n.oid=d.defaclnamespace WHERE n.nspname='public' OR d.defaclnamespace=0) x),
 'roles',(SELECT jsonb_agg(to_jsonb(x)) FROM
 (SELECT rolname,rolsuper,rolbypassrls,rolinherit,rolcanlogin FROM pg_roles WHERE rolname IN ('postgres','anon','authenticated','service_role')) x),
 'triggers',(SELECT jsonb_agg(to_jsonb(x)) FROM
 (SELECT c.relname table_name,t.tgname name,t.tgenabled enabled,pg_get_triggerdef(t.oid,true) definition
 FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace n ON n.oid=c.relnamespace
 WHERE n.nspname='public' AND NOT t.tgisinternal AND c.relname IN ('notification_outbox','student_documents','portal_students','portal_staff',
 'notification_recipient_registry','notification_attempt_history')) x),
 'history',(SELECT jsonb_agg(to_jsonb(x) ORDER BY x.version) FROM
 (SELECT version,name,statements FROM supabase_migrations.schema_migrations) x),
 'preflight',jsonb_build_object(
  'outbox_status_counts',(SELECT jsonb_object_agg(delivery_status,n) FROM (SELECT delivery_status,count(*) n FROM public.notification_outbox GROUP BY delivery_status) x),
  'duplicate_document_groups',(SELECT count(*) FROM (SELECT document_id FROM public.notification_outbox WHERE document_id IS NOT NULL GROUP BY document_id HAVING count(*)>1) x),
  'linked_inactive_students',(SELECT count(*) FROM public.notification_outbox o JOIN public.portal_students s ON s.id=o.student_id WHERE NOT s.active),
  'unreliable_document_deletion',(SELECT count(*) FROM public.notification_outbox o JOIN public.student_documents d ON d.id=o.document_id
    WHERE (d.upload_status='deleted' AND d.deleted_at IS NULL) OR d.deleted_at>clock_timestamp()),
  'user_connections',(SELECT count(*) FROM pg_stat_activity WHERE datname=current_database() AND backend_type='client backend'),
  'cron_extension',(SELECT count(*) FROM pg_extension WHERE extname='pg_cron')
 )) AS evidence;
