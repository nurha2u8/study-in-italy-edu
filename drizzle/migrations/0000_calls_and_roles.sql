CREATE TYPE public.app_role AS ENUM ('admin','user');
CREATE TABLE public.user_roles (id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade, role public.app_role not null, unique(user_id, role));
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id=_user_id AND role=_role) $$;
CREATE POLICY "own roles" ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid());

-- first signed-up user becomes admin
CREATE OR REPLACE FUNCTION public.first_user_admin() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE role='admin') THEN INSERT INTO public.user_roles(user_id, role) VALUES (NEW.id,'admin'); END IF; RETURN NEW; END $$;
CREATE TRIGGER on_auth_user_created_admin AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.first_user_admin();

CREATE TABLE public.application_calls (
  id uuid primary key default gen_random_uuid(),
  university_slug text not null,
  call_name text not null default 'First Call',
  level text not null default 'Bachelor & Master',
  open_date date,
  close_date date,
  fee text,
  portal_url text,
  notes text,
  created_at timestamptz not null default now()
);
GRANT SELECT ON public.application_calls TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.application_calls TO authenticated;
GRANT ALL ON public.application_calls TO service_role;
ALTER TABLE public.application_calls ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read calls" ON public.application_calls FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "admin insert calls" ON public.application_calls FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "admin update calls" ON public.application_calls FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE POLICY "admin delete calls" ON public.application_calls FOR DELETE TO authenticated USING (public.has_role(auth.uid(),'admin'));