-- T14: review moderation lifecycle (Study Supabase only; never apply to WACRM).
--
-- Before: anyone could insert a review and anyone could read every review (USING (true)).
-- After:  new reviews are stored as 'pending'; the public can read 'approved' reviews only;
--         staff approve/reject through the server (service role) after a portal staff check.
--
-- Existing rows are kept and become 'pending', so nothing becomes public without a decision.
--
-- Rollback (restores the previous behaviour; review data is preserved):
--   DROP POLICY IF EXISTS "public read approved reviews" ON public.reviews;
--   DROP POLICY IF EXISTS "anyone can submit a pending review" ON public.reviews;
--   CREATE POLICY "public read reviews" ON public.reviews FOR SELECT TO anon, authenticated USING (true);
--   CREATE POLICY "anyone can review" ON public.reviews FOR INSERT TO anon, authenticated WITH CHECK (true);
--   DROP INDEX IF EXISTS public.reviews_status_created_idx;
--   ALTER TABLE public.reviews DROP COLUMN IF EXISTS moderated_by,
--                              DROP COLUMN IF EXISTS moderated_at,
--                              DROP COLUMN IF EXISTS status;

ALTER TABLE public.reviews
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS moderated_at timestamptz,
  ADD COLUMN IF NOT EXISTS moderated_by text;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'reviews_status_check' AND conrelid = 'public.reviews'::regclass
  ) THEN
    ALTER TABLE public.reviews
      ADD CONSTRAINT reviews_status_check CHECK (status IN ('pending', 'approved', 'rejected'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS reviews_status_created_idx ON public.reviews (status, created_at DESC);

DROP POLICY IF EXISTS "public read reviews" ON public.reviews;
DROP POLICY IF EXISTS "public read approved reviews" ON public.reviews;
CREATE POLICY "public read approved reviews" ON public.reviews
  FOR SELECT TO anon, authenticated
  USING (status = 'approved');

DROP POLICY IF EXISTS "anyone can review" ON public.reviews;
DROP POLICY IF EXISTS "anyone can submit a pending review" ON public.reviews;
CREATE POLICY "anyone can submit a pending review" ON public.reviews
  FOR INSERT TO anon, authenticated
  WITH CHECK (status = 'pending' AND moderated_at IS NULL AND moderated_by IS NULL);

-- Public roles never change a review after submission; moderation uses the service role.
REVOKE UPDATE ON public.reviews FROM anon, authenticated;
