BEGIN;
SELECT plan(19);

-- 1. Verify all 6 new SECURITY DEFINER RPCs have empty search_path and restricted privileges
SELECT is(
  (SELECT count(*)::int FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
   WHERE n.nspname = 'public'
     AND p.proname IN (
       'record_site_visit',
       'claim_seat_alert_attempt',
       'replace_university_deadlines',
       'register_student_document_with_outbox',
       'claim_notification_outbox',
       'settle_notification_outbox'
     )
     AND p.prosecdef = true
     AND 'search_path=' = ANY(p.proconfig)),
  6,
  'All 6 RPCs are SECURITY DEFINER with empty search_path'
);

SELECT is(has_function_privilege('anon', 'public.register_student_document_with_outbox(text,text,text,text,text,bigint,text,text)', 'EXECUTE'), false, 'anon cannot execute register_student_document_with_outbox');
SELECT is(has_function_privilege('authenticated', 'public.register_student_document_with_outbox(text,text,text,text,text,bigint,text,text)', 'EXECUTE'), false, 'authenticated cannot execute register_student_document_with_outbox');
SELECT is(has_function_privilege('service_role', 'public.register_student_document_with_outbox(text,text,text,text,text,bigint,text,text)', 'EXECUTE'), true, 'service_role can execute register_student_document_with_outbox');
SELECT is(has_function_privilege('anon', 'public.claim_notification_outbox(integer)', 'EXECUTE'), false, 'anon cannot execute claim_notification_outbox');
SELECT is(has_function_privilege('service_role', 'public.claim_notification_outbox(integer)', 'EXECUTE'), true, 'service_role can execute claim_notification_outbox');

-- 2. Seed synthetic student and test RPCs
INSERT INTO public.portal_students (id, full_name, email, active, data)
VALUES ('EB-PGTAP-1', 'Synthetic Student', 'pgtap1@example.test', true, '{}'::jsonb);

-- Reject invalid category & unknown student
SELECT throws_ok(
  $$SELECT * FROM public.register_student_document_with_outbox('EB-PGTAP-1','invalid_cat','drv-1','f.pdf','application/pdf',100,'sha1','idem-1')$$,
  'P0001', NULL, 'rejects invalid document_category'
);
SELECT throws_ok(
  $$SELECT * FROM public.register_student_document_with_outbox('EB-UNKNOWN','identity','drv-1','f.pdf','application/pdf',100,'sha1','idem-1')$$,
  'P0001', NULL, 'rejects unknown student_id'
);

-- Register document + outbox atomically
SELECT is(
  (SELECT deduplicated FROM public.register_student_document_with_outbox('EB-PGTAP-1','identity','drv-pgtap-1','passport.pdf','application/pdf',2048,'sha256-pgtap-1','idem-pgtap-1')),
  false,
  'first document registration is not deduplicated'
);

-- Duplicate registration deduplicates without creating second outbox row
SELECT is(
  (SELECT deduplicated FROM public.register_student_document_with_outbox('EB-PGTAP-1','identity','drv-pgtap-1','passport.pdf','application/pdf',2048,'sha256-pgtap-1','idem-pgtap-1')),
  true,
  'duplicate registration returns deduplicated=true'
);
SELECT is(
  (SELECT count(*)::int FROM public.notification_outbox WHERE student_id = 'EB-PGTAP-1'),
  1,
  'duplicate registration does not create duplicate notification_outbox row'
);

-- Claim and settle outbox row
SELECT is(
  (SELECT attempt_count FROM public.claim_notification_outbox(5) WHERE student_id = 'EB-PGTAP-1'),
  1,
  'claim_notification_outbox increments attempt_count to 1'
);
SELECT is(
  public.settle_notification_outbox(
    (SELECT id FROM public.notification_outbox WHERE student_id = 'EB-PGTAP-1'),
    'sent',
    'wamid.pgtap.1',
    NULL,
    NULL
  ),
  true,
  'settle_notification_outbox transitions processing -> sent'
);
SELECT is(
  (SELECT delivery_status FROM public.notification_outbox WHERE student_id = 'EB-PGTAP-1'),
  'sent',
  'outbox row delivery_status is sent'
);

-- Test record_site_visit, claim_seat_alert_attempt, replace_university_deadlines
SELECT lives_ok($$SELECT public.record_site_visit('2026-12-11', 'hash-pgtap-1', '/universities')$$, 'record_site_visit succeeds');
SELECT is((SELECT unique_visitors FROM public.site_daily_stats WHERE date_bdt = '2026-12-11'), 1, 'record_site_visit increments unique_visitors');

INSERT INTO public.seat_alert_subscribers (phone, active) VALUES ('+8801700000999', true);
SELECT is(public.claim_seat_alert_attempt('+8801700000999', 'sess-1', 1000, 3, 60000), true, 'claim_seat_alert_attempt claims first attempt');
SELECT is(public.claim_seat_alert_attempt('+8801700000999', 'sess-1', 1001, 3, 60000), false, 'claim_seat_alert_attempt blocks duplicate pending claim');

SELECT lives_ok(
  $$SELECT public.replace_university_deadlines('[{"id":"dl-1","university_slug":"polimi","university_name":"Politecnico di Milano","call_label":"First Call","raw_date_text":"2026-12-31","status":"Opened","source_url":"https://polimi.it"}]'::jsonb, 1, 1, 'ok', NULL)$$,
  'replace_university_deadlines succeeds'
);

SELECT * FROM finish();
ROLLBACK;
