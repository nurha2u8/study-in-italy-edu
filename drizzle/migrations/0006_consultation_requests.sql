CREATE TABLE public.consultation_requests (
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
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new','contacted','closed')),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT INSERT ON public.consultation_requests TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.consultation_requests TO authenticated;
GRANT ALL ON public.consultation_requests TO service_role;
ALTER TABLE public.consultation_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anyone can request" ON public.consultation_requests FOR INSERT TO anon, authenticated WITH CHECK (status = 'new');
CREATE POLICY "admin read cr" ON public.consultation_requests FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE POLICY "admin update cr" ON public.consultation_requests FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE POLICY "admin delete cr" ON public.consultation_requests FOR DELETE TO authenticated USING (public.has_role(auth.uid(),'admin'));