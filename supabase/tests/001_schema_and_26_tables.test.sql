BEGIN;
SELECT plan(33);

-- Verify all 26 tables exist in public schema
SELECT has_table('public', 'user_roles', 'user_roles exists');
SELECT has_table('public', 'application_calls', 'application_calls exists');
SELECT has_table('public', 'regional_scholarships', 'regional_scholarships exists');
SELECT has_table('public', 'reviews', 'reviews exists');
SELECT has_table('public', 'program_verifications', 'program_verifications exists');
SELECT has_table('public', 'program_reports', 'program_reports exists');
SELECT has_table('public', 'consultation_requests', 'consultation_requests exists');
SELECT has_table('public', 'portal_staff', 'portal_staff exists');
SELECT has_table('public', 'portal_students', 'portal_students exists');
SELECT has_table('public', 'portal_rate_limits', 'portal_rate_limits exists');
SELECT has_table('public', 'portal_cms', 'portal_cms exists');
SELECT has_table('public', 'site_settings', 'site_settings exists');
SELECT has_table('public', 'page_configs', 'page_configs exists');
SELECT has_table('public', 'university_overrides', 'university_overrides exists');
SELECT has_table('public', 'deadline_overrides', 'deadline_overrides exists');
SELECT has_table('public', 'blog_posts', 'blog_posts exists');
SELECT has_table('public', 'university_deadlines', 'university_deadlines exists');
SELECT has_table('public', 'deadline_sync_logs', 'deadline_sync_logs exists');
SELECT has_table('public', 'seat_alert_subscribers', 'seat_alert_subscribers exists');
SELECT has_table('public', 'seat_alert_attempts', 'seat_alert_attempts exists');
SELECT has_table('public', 'cents_sessions_cache', 'cents_sessions_cache exists');
SELECT has_table('public', 'site_daily_stats', 'site_daily_stats exists');
SELECT has_table('public', 'site_daily_visitors', 'site_daily_visitors exists');
SELECT has_table('public', 'site_page_daily_stats', 'site_page_daily_stats exists');
SELECT has_table('public', 'student_documents', 'student_documents exists');
SELECT has_table('public', 'notification_outbox', 'notification_outbox exists');

-- Verify key constraints, foreign keys, and indexes
SELECT fk_ok('public', 'student_documents', 'student_id', 'public', 'portal_students', 'id', 'student_documents.student_id references portal_students.id');
SELECT fk_ok('public', 'notification_outbox', 'document_id', 'public', 'student_documents', 'id', 'notification_outbox.document_id references student_documents.id');
SELECT fk_ok('public', 'seat_alert_attempts', 'phone', 'public', 'seat_alert_subscribers', 'phone', 'seat_alert_attempts.phone references seat_alert_subscribers.phone');
SELECT has_index('public', 'student_documents', 'uq_student_documents_active_checksum', 'active checksum unique index exists');
SELECT has_index('public', 'notification_outbox', 'idx_notification_outbox_due', 'outbox due index exists');

-- Verify student_documents stores metadata only (no bytea or token columns)
SELECT is(
  (SELECT count(*)::int FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'student_documents' AND data_type = 'bytea'),
  0,
  'student_documents has zero bytea columns'
);
SELECT is(
  (SELECT count(*)::int FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'student_documents' AND column_name IN ('access_token', 'refresh_token')),
  0,
  'student_documents has no OAuth token columns'
);

SELECT * FROM finish();
ROLLBACK;
