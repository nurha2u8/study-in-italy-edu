-- Task 12F.1.2: Reconciled baseline for the 7 pre-existing Supabase tables
-- Derived directly from drizzle/migrations/0000..0006 without altering drizzle/migrations/.

DO $$ BEGIN
  CREATE TYPE public.app_role AS ENUM ('admin', 'user');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role
  )
$$;

DROP POLICY IF EXISTS "own roles" ON public.user_roles;
CREATE POLICY "own roles" ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.first_user_admin()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE role = 'admin') THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'admin');
  END IF;
  RETURN NEW;
END
$$;

DROP TRIGGER IF EXISTS on_auth_user_created_admin ON auth.users;
CREATE TRIGGER on_auth_user_created_admin
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.first_user_admin();

CREATE TABLE IF NOT EXISTS public.application_calls (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  university_slug text NOT NULL,
  call_name text NOT NULL DEFAULT 'First Call',
  level text NOT NULL DEFAULT 'Bachelor & Master',
  open_date date,
  close_date date,
  fee text,
  portal_url text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  verified boolean NOT NULL DEFAULT false,
  source_url text,
  checked_on date
);
GRANT SELECT ON public.application_calls TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.application_calls TO authenticated;
GRANT ALL ON public.application_calls TO service_role;
ALTER TABLE public.application_calls ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "public read calls" ON public.application_calls;
CREATE POLICY "public read calls" ON public.application_calls FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "admin insert calls" ON public.application_calls;
CREATE POLICY "admin insert calls" ON public.application_calls FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "admin update calls" ON public.application_calls;
CREATE POLICY "admin update calls" ON public.application_calls FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "admin delete calls" ON public.application_calls;
CREATE POLICY "admin delete calls" ON public.application_calls FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE TABLE IF NOT EXISTS public.regional_scholarships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agency text NOT NULL,
  region text NOT NULL,
  university_slugs text[] NOT NULL DEFAULT '{}',
  portal_url text,
  open_date date,
  close_date date,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.regional_scholarships TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.regional_scholarships TO authenticated;
GRANT ALL ON public.regional_scholarships TO service_role;
ALTER TABLE public.regional_scholarships ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "public read sch" ON public.regional_scholarships;
CREATE POLICY "public read sch" ON public.regional_scholarships FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "admin insert sch" ON public.regional_scholarships;
CREATE POLICY "admin insert sch" ON public.regional_scholarships FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "admin update sch" ON public.regional_scholarships;
CREATE POLICY "admin update sch" ON public.regional_scholarships FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "admin delete sch" ON public.regional_scholarships;
CREATE POLICY "admin delete sch" ON public.regional_scholarships FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE TABLE IF NOT EXISTS public.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 60),
  country text CHECK (country IS NULL OR char_length(country) <= 60),
  rating int NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment text NOT NULL CHECK (char_length(comment) BETWEEN 5 AND 1000),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.reviews TO anon, authenticated;
GRANT DELETE ON public.reviews TO authenticated;
GRANT ALL ON public.reviews TO service_role;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "public read reviews" ON public.reviews;
CREATE POLICY "public read reviews" ON public.reviews FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anyone can review" ON public.reviews;
CREATE POLICY "anyone can review" ON public.reviews FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "admin delete reviews" ON public.reviews;
CREATE POLICY "admin delete reviews" ON public.reviews FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE TABLE IF NOT EXISTS public.program_verifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  university_slug text NOT NULL,
  level text NOT NULL CHECK (level IN ('bachelors', 'masters', 'phd')),
  verified boolean NOT NULL DEFAULT false,
  source_url text,
  checked_on date,
  notes text,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (university_slug, level)
);
GRANT SELECT ON public.program_verifications TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.program_verifications TO authenticated;
GRANT ALL ON public.program_verifications TO service_role;
ALTER TABLE public.program_verifications ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "public read pv" ON public.program_verifications;
CREATE POLICY "public read pv" ON public.program_verifications FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "admin insert pv" ON public.program_verifications;
CREATE POLICY "admin insert pv" ON public.program_verifications FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "admin update pv" ON public.program_verifications;
CREATE POLICY "admin update pv" ON public.program_verifications FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "admin delete pv" ON public.program_verifications;
CREATE POLICY "admin delete pv" ON public.program_verifications FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE TABLE IF NOT EXISTS public.program_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  university_slug text NOT NULL,
  level text NOT NULL DEFAULT 'any',
  programme text,
  issue_type text NOT NULL DEFAULT 'incorrect',
  details text NOT NULL CHECK (char_length(details) BETWEEN 5 AND 2000),
  contact text CHECK (contact IS NULL OR char_length(contact) <= 200),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved', 'dismissed')),
  admin_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz
);
GRANT INSERT ON public.program_reports TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.program_reports TO authenticated;
GRANT ALL ON public.program_reports TO service_role;
ALTER TABLE public.program_reports ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anyone can report" ON public.program_reports;
CREATE POLICY "anyone can report" ON public.program_reports FOR INSERT TO anon, authenticated
  WITH CHECK (status = 'open' AND admin_note IS NULL AND resolved_at IS NULL);
DROP POLICY IF EXISTS "admin read reports" ON public.program_reports;
CREATE POLICY "admin read reports" ON public.program_reports FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "admin update reports" ON public.program_reports;
CREATE POLICY "admin update reports" ON public.program_reports FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "admin delete reports" ON public.program_reports;
CREATE POLICY "admin delete reports" ON public.program_reports FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE TABLE IF NOT EXISTS public.consultation_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(name) BETWEEN 2 AND 120),
  phone text NOT NULL CHECK (char_length(phone) BETWEEN 6 AND 40),
  email text CHECK (email IS NULL OR char_length(email) <= 200),
  city text CHECK (city IS NULL OR char_length(city) <= 120),
  level text,
  last_degree text CHECK (last_degree IS NULL OR char_length(last_degree) <= 200),
  cgpa text CHECK (cgpa IS NULL OR char_length(cgpa) <= 40),
  english_test text CHECK (english_test IS NULL OR char_length(english_test) <= 100),
  intake text CHECK (intake IS NULL OR char_length(intake) <= 60),
  message text CHECK (message IS NULL OR char_length(message) <= 2000),
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'closed')),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT INSERT ON public.consultation_requests TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.consultation_requests TO authenticated;
GRANT ALL ON public.consultation_requests TO service_role;
ALTER TABLE public.consultation_requests ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anyone can request" ON public.consultation_requests;
CREATE POLICY "anyone can request" ON public.consultation_requests FOR INSERT TO anon, authenticated WITH CHECK (status = 'new');
DROP POLICY IF EXISTS "admin read cr" ON public.consultation_requests;
CREATE POLICY "admin read cr" ON public.consultation_requests FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "admin update cr" ON public.consultation_requests;
CREATE POLICY "admin update cr" ON public.consultation_requests FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "admin delete cr" ON public.consultation_requests;
CREATE POLICY "admin delete cr" ON public.consultation_requests FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
