CREATE TABLE public.program_verifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  university_slug text NOT NULL,
  level text NOT NULL CHECK (level IN ('bachelors','masters','phd')),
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
CREATE POLICY "public read pv" ON public.program_verifications FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "admin insert pv" ON public.program_verifications FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "admin update pv" ON public.program_verifications FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE POLICY "admin delete pv" ON public.program_verifications FOR DELETE TO authenticated USING (public.has_role(auth.uid(),'admin'));