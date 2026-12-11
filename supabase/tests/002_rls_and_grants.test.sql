BEGIN;
SELECT plan(10);

-- 1. Verify RLS is enabled on all 26 public tables
SELECT is(
  (SELECT count(*)::int FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
   WHERE n.nspname = 'public' AND c.relkind = 'r' AND c.relrowsecurity = true
     AND c.relname IN (
       'user_roles','application_calls','regional_scholarships','reviews',
       'program_verifications','program_reports','consultation_requests',
       'portal_staff','portal_students','portal_rate_limits','portal_cms',
       'site_settings','page_configs','university_overrides','deadline_overrides',
       'blog_posts','university_deadlines','deadline_sync_logs',
       'seat_alert_subscribers','seat_alert_attempts','cents_sessions_cache',
       'site_daily_stats','site_daily_visitors','site_page_daily_stats',
       'student_documents','notification_outbox'
     )),
  26,
  'RLS is enabled on all 26 tables'
);

-- 2. Test actual anon role restrictions
SET LOCAL ROLE anon;
SELECT throws_ok('SELECT id FROM public.portal_students LIMIT 1', '42501', NULL, 'anon cannot read portal_students');
SELECT throws_ok('SELECT id FROM public.portal_staff LIMIT 1', '42501', NULL, 'anon cannot read portal_staff');
SELECT throws_ok('SELECT id FROM public.student_documents LIMIT 1', '42501', NULL, 'anon cannot read student_documents');
SELECT throws_ok('SELECT id FROM public.notification_outbox LIMIT 1', '42501', NULL, 'anon cannot read notification_outbox');
SELECT throws_ok('SELECT phone FROM public.seat_alert_subscribers LIMIT 1', '42501', NULL, 'anon cannot read seat_alert_subscribers');
SELECT lives_ok('SELECT id FROM public.university_deadlines LIMIT 1', 'anon can read public university_deadlines');
RESET ROLE;

-- 3. Test actual authenticated role restrictions on private tables
SET LOCAL ROLE authenticated;
SELECT throws_ok('SELECT id FROM public.portal_students LIMIT 1', '42501', NULL, 'authenticated cannot read portal_students directly');
SELECT throws_ok('SELECT id FROM public.student_documents LIMIT 1', '42501', NULL, 'authenticated cannot read student_documents directly');
SELECT throws_ok('SELECT id FROM public.notification_outbox LIMIT 1', '42501', NULL, 'authenticated cannot read notification_outbox directly');
RESET ROLE;

SELECT * FROM finish();
ROLLBACK;
