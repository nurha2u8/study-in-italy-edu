CREATE TABLE public.program_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  university_slug text NOT NULL,
  level text NOT NULL DEFAULT 'any',
  programme text,
  issue_type text NOT NULL DEFAULT 'incorrect',
  details text NOT NULL CHECK (char_length(details) BETWEEN 5 AND 2000),
  contact text CHECK (contact IS NULL OR char_length(contact) <= 200),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','resolved','dismissed')),
  admin_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz
);
GRANT INSERT ON public.program_reports TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.program_reports TO authenticated;
GRANT ALL ON public.program_reports TO service_role;
ALTER TABLE public.program_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anyone can report" ON public.program_reports FOR INSERT TO anon, authenticated
  WITH CHECK (status = 'open' AND admin_note IS NULL AND resolved_at IS NULL);
CREATE POLICY "admin read reports" ON public.program_reports FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE POLICY "admin update reports" ON public.program_reports FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE POLICY "admin delete reports" ON public.program_reports FOR DELETE TO authenticated USING (public.has_role(auth.uid(),'admin'));