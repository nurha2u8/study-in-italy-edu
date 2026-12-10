CREATE TABLE public.regional_scholarships (
  id uuid primary key default gen_random_uuid(),
  agency text not null,
  region text not null,
  university_slugs text[] not null default '{}',
  portal_url text,
  open_date date,
  close_date date,
  notes text,
  created_at timestamptz not null default now()
);
GRANT SELECT ON public.regional_scholarships TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.regional_scholarships TO authenticated;
GRANT ALL ON public.regional_scholarships TO service_role;
ALTER TABLE public.regional_scholarships ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read sch" ON public.regional_scholarships FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "admin insert sch" ON public.regional_scholarships FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "admin update sch" ON public.regional_scholarships FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE POLICY "admin delete sch" ON public.regional_scholarships FOR DELETE TO authenticated USING (public.has_role(auth.uid(),'admin'));

CREATE TABLE public.reviews (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 60),
  country text check (country is null or char_length(country) <= 60),
  rating int not null check (rating between 1 and 5),
  comment text not null check (char_length(comment) between 5 and 1000),
  created_at timestamptz not null default now()
);
GRANT SELECT, INSERT ON public.reviews TO anon, authenticated;
GRANT DELETE ON public.reviews TO authenticated;
GRANT ALL ON public.reviews TO service_role;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read reviews" ON public.reviews FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "anyone can review" ON public.reviews FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "admin delete reviews" ON public.reviews FOR DELETE TO authenticated USING (public.has_role(auth.uid(),'admin'));

INSERT INTO public.regional_scholarships (agency,region,university_slugs,portal_url,open_date,close_date) VALUES
('EDISU Piemonte','Piedmont','{turin,polito,upo}','https://www.edisu.piemonte.it/','2027-07-01','2027-09-01'),
('EDiSU Pavia','Lombardy','{pavia}','https://www.edisu.pv.it/','2027-07-01','2027-09-01'),
('University DSU offices (Milan, Bicocca, PoliMi, Bergamo, Brescia, Insubria)','Lombardy','{milan,milano-bicocca,polimi,bergamo,brescia,insubria}',NULL,'2027-07-01','2027-09-01'),
('ESU Padova','Veneto','{padova}','https://www.esu.pd.it/','2027-07-01','2027-09-01'),
('ESU Venezia','Veneto','{ca-foscari}','https://www.esuvenezia.it/','2027-07-01','2027-09-01'),
('ESU Verona','Veneto','{verona}','https://www.dsu.univr.it/','2027-07-01','2027-09-01'),
('ER.GO','Emilia-Romagna','{bologna,modena,parma,ferrara}','https://www.er-go.it/','2027-07-01','2027-09-01'),
('DSU Toscana','Tuscany','{pisa,siena,florence}','https://www.dsu.toscana.it/','2027-07-01','2027-09-01'),
('DiSCo Lazio','Lazio','{sapienza,tor-vergata,roma-tre,cassino,tuscia}','https://www.laziodisco.it/','2027-07-01','2027-08-31'),
('ALiSEO','Liguria','{genoa}','https://www.aliseo.liguria.it/','2027-07-01','2027-09-01'),
('ERDIS Marche','Marche','{marche,macerata,camerino}','https://www.erdis.it/','2027-07-01','2027-09-01'),
('Opera Universitaria Trento','Trentino-Alto Adige','{trento}','https://www.operauni.tn.it/','2027-07-01','2027-09-01'),
('Province of Bolzano – Study grants','Trentino-Alto Adige','{bolzano}','https://www.provincia.bz.it/','2027-07-01','2027-09-01'),
('ARDIS FVG','Friuli-Venezia Giulia','{trieste}','https://www.ardis.fvg.it/','2027-07-01','2027-09-01'),
('ADSU L''Aquila / Teramo','Abruzzo','{laquila,teramo}','https://www.adsuaq.it/','2027-07-01','2027-09-01'),
('ADISURC','Campania','{federico-ii,parthenope,campania}','https://www.adisurc.it/','2027-07-01','2027-09-01'),
('ADISU Puglia','Apulia','{bari,poliba,foggia}','https://www.adisupuglia.it/','2027-07-01','2027-09-01'),
('ARDSU Basilicata','Basilicata','{basilicata}','https://portale.unibas.it/','2027-07-01','2027-09-01'),
('UniCal Right to Study Centre','Calabria','{calabria}','https://www.unical.it/','2027-07-01','2027-09-01'),
('ERSU Palermo','Sicily','{palermo}','https://www.ersupalermo.it/','2027-07-01','2027-09-01'),
('ERSU Catania','Sicily','{catania}','https://www.ersucatania.it/','2027-07-01','2027-09-01'),
('ERSU Messina','Sicily','{messina}','https://www.ersumessina.it/','2027-07-01','2027-09-01'),
('ERSU Sassari','Sardinia','{sassari}','https://www.ersusassari.it/','2027-07-01','2027-09-01'),
('ADiSU Umbria','Umbria','{perugia}','https://www.adisu.umbria.it/','2027-07-01','2027-09-01');
UPDATE public.regional_scholarships SET notes='Expected window based on previous years. Confirm on the official portal.' WHERE notes IS NULL;