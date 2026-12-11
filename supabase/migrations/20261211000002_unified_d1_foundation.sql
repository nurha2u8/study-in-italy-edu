-- Task 12F.1: Unified PostgreSQL foundation for all 17 D1-backed tables
-- Preserves existing Supabase tables (regional_scholarships, reviews, etc.).
-- Safe to apply from an empty PostgreSQL database.

-- 1. Student Portal & Auth
CREATE TABLE IF NOT EXISTS public.portal_staff (
  id TEXT PRIMARY KEY,
  name TEXT,
  email TEXT UNIQUE,
  password_hash TEXT,
  role TEXT,
  phone TEXT,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.portal_students (
  id TEXT PRIMARY KEY,
  full_name TEXT,
  email TEXT UNIQUE,
  password_hash TEXT,
  phone TEXT,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  data JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS idx_portal_students_active ON public.portal_students (active);

CREATE TABLE IF NOT EXISTS public.portal_rate_limits (
  ip TEXT PRIMARY KEY,
  attempts INTEGER NOT NULL DEFAULT 0,
  locked_until TIMESTAMPTZ,
  last_attempt TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.portal_cms (
  key TEXT PRIMARY KEY,
  value_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Admin CMS & Overrides
CREATE TABLE IF NOT EXISTS public.site_settings (
  key TEXT PRIMARY KEY,
  value_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS public.page_configs (
  route_path TEXT PRIMARY KEY,
  eyebrow TEXT NOT NULL DEFAULT '',
  title TEXT NOT NULL DEFAULT '',
  subtitle TEXT NOT NULL DEFAULT '',
  cta_label TEXT NOT NULL DEFAULT '',
  cta_href TEXT NOT NULL DEFAULT '',
  video_url TEXT NOT NULL DEFAULT '',
  poster_url TEXT NOT NULL DEFAULT '',
  video_enabled BOOLEAN NOT NULL DEFAULT true,
  custom_notice TEXT NOT NULL DEFAULT '',
  is_published BOOLEAN NOT NULL DEFAULT true,
  updated_at BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS public.university_overrides (
  slug TEXT PRIMARY KEY,
  fee TEXT NOT NULL DEFAULT '',
  english TEXT NOT NULL DEFAULT '',
  cgpa TEXT NOT NULL DEFAULT '',
  portal_url TEXT NOT NULL DEFAULT '',
  dsu_agency TEXT NOT NULL DEFAULT '',
  featured BOOLEAN NOT NULL DEFAULT false,
  custom_description TEXT NOT NULL DEFAULT '',
  campus_image TEXT NOT NULL DEFAULT '',
  updated_at BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS public.deadline_overrides (
  id TEXT PRIMARY KEY,
  university_slug TEXT NOT NULL,
  call_name TEXT NOT NULL,
  level TEXT NOT NULL DEFAULT '',
  open_date TEXT NOT NULL DEFAULT '',
  close_date TEXT NOT NULL DEFAULT '',
  fee TEXT NOT NULL DEFAULT '',
  portal_url TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Open',
  notes TEXT NOT NULL DEFAULT '',
  hidden BOOLEAN NOT NULL DEFAULT false,
  updated_at BIGINT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_deadline_overrides_slug ON public.deadline_overrides (university_slug);

CREATE TABLE IF NOT EXISTS public.blog_posts (
  slug TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Admissions 2026/27',
  summary TEXT NOT NULL DEFAULT '',
  body_markdown TEXT NOT NULL DEFAULT '',
  cover_image TEXT NOT NULL DEFAULT '/media/blog-featured-guide.jpg',
  reading_time_min INTEGER NOT NULL DEFAULT 5,
  is_published BOOLEAN NOT NULL DEFAULT true,
  updated_at BIGINT NOT NULL
);

-- 3. University Deadlines & Sync Logs
CREATE TABLE IF NOT EXISTS public.university_deadlines (
  id TEXT PRIMARY KEY,
  university_slug TEXT NOT NULL,
  university_name TEXT NOT NULL,
  call_label TEXT NOT NULL,
  degree_level TEXT,
  open_date TEXT,
  close_date TEXT,
  raw_date_text TEXT NOT NULL,
  application_fee TEXT,
  english_requirement TEXT,
  moi_accepted BOOLEAN NOT NULL DEFAULT false,
  status TEXT NOT NULL,
  source_url TEXT NOT NULL,
  portal_url TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_university_deadlines_status ON public.university_deadlines (status);
CREATE INDEX IF NOT EXISTS idx_university_deadlines_updated ON public.university_deadlines (updated_at);
CREATE INDEX IF NOT EXISTS idx_university_deadlines_slug ON public.university_deadlines (university_slug);

CREATE TABLE IF NOT EXISTS public.deadline_sync_logs (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  synced_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  universities_count INTEGER NOT NULL,
  calls_count INTEGER NOT NULL,
  status TEXT NOT NULL,
  error_message TEXT
);

-- 4. CEnT-S & WhatsApp Seat Alerts
CREATE TABLE IF NOT EXISTS public.seat_alert_subscribers (
  phone TEXT PRIMARY KEY,
  full_name TEXT,
  email TEXT,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at BIGINT NOT NULL DEFAULT (EXTRACT(EPOCH FROM now()) * 1000)::BIGINT,
  notified_sessions JSONB NOT NULL DEFAULT '[]'::jsonb,
  preferred_lang TEXT NOT NULL DEFAULT 'bn'
);

CREATE TABLE IF NOT EXISTS public.seat_alert_attempts (
  phone TEXT NOT NULL REFERENCES public.seat_alert_subscribers(phone) ON DELETE CASCADE,
  session_id TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'accepted', 'failed', 'unknown')),
  attempts INTEGER NOT NULL DEFAULT 1 CHECK (attempts >= 1),
  updated_at BIGINT NOT NULL,
  PRIMARY KEY (phone, session_id)
);

CREATE TABLE IF NOT EXISTS public.cents_sessions_cache (
  id TEXT PRIMARY KEY,
  university TEXT NOT NULL,
  test_date TEXT NOT NULL,
  seats INTEGER,
  status TEXT NOT NULL,
  last_seen BIGINT NOT NULL DEFAULT (EXTRACT(EPOCH FROM now()) * 1000)::BIGINT
);

-- 5. Privacy-First Site Analytics
CREATE TABLE IF NOT EXISTS public.site_daily_stats (
  date_bdt TEXT PRIMARY KEY,
  unique_visitors INTEGER NOT NULL DEFAULT 0,
  page_views INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.site_daily_visitors (
  date_bdt TEXT NOT NULL,
  visitor_hash TEXT NOT NULL,
  first_path TEXT,
  last_path TEXT,
  hits INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (date_bdt, visitor_hash)
);

CREATE TABLE IF NOT EXISTS public.site_page_daily_stats (
  date_bdt TEXT NOT NULL,
  path TEXT NOT NULL,
  views INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (date_bdt, path)
);

-- 6. Row-Level Security (deny-all default on private tables; public read-only on public tables)
ALTER TABLE public.portal_staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portal_students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portal_rate_limits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portal_cms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.page_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.university_overrides ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deadline_overrides ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blog_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.university_deadlines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deadline_sync_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seat_alert_subscribers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seat_alert_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cents_sessions_cache ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_daily_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_daily_visitors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_page_daily_stats ENABLE ROW LEVEL SECURITY;

-- Revoke Supabase default public-schema table grants on private tables
REVOKE ALL ON public.portal_staff FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.portal_students FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.portal_rate_limits FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.deadline_overrides FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.deadline_sync_logs FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.seat_alert_subscribers FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.seat_alert_attempts FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.cents_sessions_cache FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.site_daily_stats FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.site_daily_visitors FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.site_page_daily_stats FROM PUBLIC, anon, authenticated;

GRANT ALL ON public.portal_staff, public.portal_students, public.portal_rate_limits,
  public.deadline_overrides, public.deadline_sync_logs, public.seat_alert_subscribers,
  public.seat_alert_attempts, public.cents_sessions_cache, public.site_daily_stats,
  public.site_daily_visitors, public.site_page_daily_stats TO service_role;

-- Public read-only tables: revoke direct write privileges from anon/authenticated
REVOKE INSERT, UPDATE, DELETE ON public.portal_cms, public.site_settings, public.page_configs,
  public.university_overrides, public.blog_posts, public.university_deadlines FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.portal_cms, public.site_settings, public.page_configs,
  public.university_overrides, public.blog_posts, public.university_deadlines TO service_role;

DROP POLICY IF EXISTS public_read_portal_cms ON public.portal_cms;
CREATE POLICY public_read_portal_cms ON public.portal_cms FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS public_read_site_settings ON public.site_settings;
CREATE POLICY public_read_site_settings ON public.site_settings FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS public_read_page_configs ON public.page_configs;
CREATE POLICY public_read_page_configs ON public.page_configs FOR SELECT TO anon, authenticated USING (is_published = true);

DROP POLICY IF EXISTS public_read_university_overrides ON public.university_overrides;
CREATE POLICY public_read_university_overrides ON public.university_overrides FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS public_read_blog_posts ON public.blog_posts;
CREATE POLICY public_read_blog_posts ON public.blog_posts FOR SELECT TO anon, authenticated USING (is_published = true);

DROP POLICY IF EXISTS public_read_university_deadlines ON public.university_deadlines;
CREATE POLICY public_read_university_deadlines ON public.university_deadlines FOR SELECT TO anon, authenticated USING (true);

-- 7. Default function privileges & Narrowly Scoped Atomic RPC Functions
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.record_site_visit(
  p_date_bdt TEXT,
  p_visitor_hash TEXT,
  p_path TEXT
) RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_inserted_visitor INTEGER := 0;
BEGIN
  IF p_date_bdt IS NULL OR pg_catalog.btrim(p_date_bdt) = '' THEN
    RAISE EXCEPTION 'p_date_bdt is required';
  END IF;
  IF p_visitor_hash IS NULL OR pg_catalog.btrim(p_visitor_hash) = '' THEN
    RAISE EXCEPTION 'p_visitor_hash is required';
  END IF;
  IF p_path IS NULL OR pg_catalog.btrim(p_path) = '' THEN
    RAISE EXCEPTION 'p_path is required';
  END IF;

  INSERT INTO public.site_daily_visitors (date_bdt, visitor_hash, first_path, last_path, hits, created_at)
  VALUES (p_date_bdt, p_visitor_hash, p_path, p_path, 1, pg_catalog.now())
  ON CONFLICT (date_bdt, visitor_hash) DO NOTHING;

  GET DIAGNOSTICS v_inserted_visitor = ROW_COUNT;

  IF v_inserted_visitor = 0 THEN
    UPDATE public.site_daily_visitors
    SET hits = hits + 1, last_path = p_path
    WHERE date_bdt = p_date_bdt AND visitor_hash = p_visitor_hash;
  END IF;

  INSERT INTO public.site_daily_stats (date_bdt, unique_visitors, page_views, updated_at)
  VALUES (p_date_bdt, CASE WHEN v_inserted_visitor > 0 THEN 1 ELSE 0 END, 1, pg_catalog.now())
  ON CONFLICT (date_bdt) DO UPDATE SET
    unique_visitors = public.site_daily_stats.unique_visitors + EXCLUDED.unique_visitors,
    page_views = public.site_daily_stats.page_views + 1,
    updated_at = pg_catalog.now();

  INSERT INTO public.site_page_daily_stats (date_bdt, path, views)
  VALUES (p_date_bdt, p_path, 1)
  ON CONFLICT (date_bdt, path) DO UPDATE SET
    views = public.site_page_daily_stats.views + 1;
END;
$$;

REVOKE ALL ON FUNCTION public.record_site_visit(TEXT, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_site_visit(TEXT, TEXT, TEXT) TO service_role;

CREATE OR REPLACE FUNCTION public.claim_seat_alert_attempt(
  p_phone TEXT,
  p_session_id TEXT,
  p_now BIGINT,
  p_max_attempts INTEGER,
  p_retry_delay_ms BIGINT
) RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_rows INTEGER := 0;
BEGIN
  IF p_phone IS NULL OR pg_catalog.btrim(p_phone) = '' THEN
    RAISE EXCEPTION 'p_phone is required';
  END IF;
  IF p_session_id IS NULL OR pg_catalog.btrim(p_session_id) = '' THEN
    RAISE EXCEPTION 'p_session_id is required';
  END IF;
  IF p_max_attempts IS NULL OR p_max_attempts < 1 THEN
    RAISE EXCEPTION 'p_max_attempts must be >= 1';
  END IF;

  INSERT INTO public.seat_alert_attempts (phone, session_id, status, attempts, updated_at)
  VALUES (p_phone, p_session_id, 'pending', 1, p_now)
  ON CONFLICT (phone, session_id) DO UPDATE SET
    status = 'pending',
    attempts = public.seat_alert_attempts.attempts + 1,
    updated_at = EXCLUDED.updated_at
  WHERE public.seat_alert_attempts.status = 'failed'
    AND public.seat_alert_attempts.attempts < p_max_attempts
    AND public.seat_alert_attempts.updated_at <= (p_now - p_retry_delay_ms);

  GET DIAGNOSTICS v_rows = ROW_COUNT;
  RETURN v_rows = 1;
END;
$$;

REVOKE ALL ON FUNCTION public.claim_seat_alert_attempt(TEXT, TEXT, BIGINT, INTEGER, BIGINT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_seat_alert_attempt(TEXT, TEXT, BIGINT, INTEGER, BIGINT) TO service_role;

CREATE OR REPLACE FUNCTION public.replace_university_deadlines(
  p_rows JSONB,
  p_universities_count INTEGER,
  p_calls_count INTEGER,
  p_status TEXT,
  p_error_message TEXT DEFAULT NULL
) RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_item JSONB;
BEGIN
  IF p_status IS NULL OR pg_catalog.btrim(p_status) = '' THEN
    RAISE EXCEPTION 'p_status is required';
  END IF;

  IF pg_catalog.jsonb_typeof(p_rows) = 'array' AND pg_catalog.jsonb_array_length(p_rows) > 0 THEN
    FOR v_item IN SELECT value FROM pg_catalog.jsonb_array_elements(p_rows) LOOP
      INSERT INTO public.university_deadlines (
        id, university_slug, university_name, call_label, degree_level,
        open_date, close_date, raw_date_text, application_fee, english_requirement,
        moi_accepted, status, source_url, portal_url, updated_at
      )
      VALUES (
        v_item->>'id',
        v_item->>'university_slug',
        v_item->>'university_name',
        v_item->>'call_label',
        NULLIF(v_item->>'degree_level', ''),
        NULLIF(v_item->>'open_date', ''),
        NULLIF(v_item->>'close_date', ''),
        v_item->>'raw_date_text',
        NULLIF(v_item->>'application_fee', ''),
        NULLIF(v_item->>'english_requirement', ''),
        COALESCE((v_item->>'moi_accepted')::BOOLEAN, false),
        v_item->>'status',
        v_item->>'source_url',
        NULLIF(v_item->>'portal_url', ''),
        pg_catalog.now()
      )
      ON CONFLICT (id) DO UPDATE SET
        university_slug = EXCLUDED.university_slug,
        university_name = EXCLUDED.university_name,
        call_label = EXCLUDED.call_label,
        degree_level = EXCLUDED.degree_level,
        open_date = EXCLUDED.open_date,
        close_date = EXCLUDED.close_date,
        raw_date_text = EXCLUDED.raw_date_text,
        application_fee = EXCLUDED.application_fee,
        english_requirement = EXCLUDED.english_requirement,
        moi_accepted = EXCLUDED.moi_accepted,
        status = EXCLUDED.status,
        source_url = EXCLUDED.source_url,
        portal_url = EXCLUDED.portal_url,
        updated_at = pg_catalog.now();
    END LOOP;
  END IF;

  INSERT INTO public.deadline_sync_logs (synced_at, universities_count, calls_count, status, error_message)
  VALUES (pg_catalog.now(), p_universities_count, p_calls_count, p_status, p_error_message);
END;
$$;

REVOKE ALL ON FUNCTION public.replace_university_deadlines(JSONB, INTEGER, INTEGER, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.replace_university_deadlines(JSONB, INTEGER, INTEGER, TEXT, TEXT) TO service_role;
