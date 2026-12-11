-- Task 12F.2: Private per-student Google Drive folder mapping
-- Keeps Drive folder IDs server-only and prevents concurrent first-upload duplicate folders.

CREATE TABLE IF NOT EXISTS public.student_drive_folders (
  student_id TEXT PRIMARY KEY REFERENCES public.portal_students(id) ON DELETE CASCADE,
  drive_folder_id TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.student_drive_folders ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.student_drive_folders FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.student_drive_folders TO service_role;

CREATE OR REPLACE FUNCTION public.upsert_student_drive_folder(
  p_student_id TEXT,
  p_drive_folder_id TEXT
) RETURNS TABLE (
  drive_folder_id TEXT,
  created BOOLEAN
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_inserted_id TEXT;
  v_winning_id TEXT;
BEGIN
  IF p_student_id IS NULL OR pg_catalog.btrim(p_student_id) = '' THEN
    RAISE EXCEPTION 'p_student_id is required';
  END IF;
  IF p_drive_folder_id IS NULL OR pg_catalog.btrim(p_drive_folder_id) = '' THEN
    RAISE EXCEPTION 'p_drive_folder_id is required';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.portal_students WHERE id = p_student_id AND active = true) THEN
    RAISE EXCEPTION 'Active student not found for %', p_student_id;
  END IF;

  INSERT INTO public.student_drive_folders (student_id, drive_folder_id)
  VALUES (p_student_id, p_drive_folder_id)
  ON CONFLICT (student_id) DO NOTHING
  RETURNING public.student_drive_folders.drive_folder_id INTO v_inserted_id;

  IF v_inserted_id IS NOT NULL THEN
    RETURN QUERY SELECT v_inserted_id, true;
    RETURN;
  END IF;

  SELECT f.drive_folder_id INTO v_winning_id
  FROM public.student_drive_folders f
  WHERE f.student_id = p_student_id
  LIMIT 1;

  RETURN QUERY SELECT v_winning_id, false;
END;
$$;

REVOKE ALL ON FUNCTION public.upsert_student_drive_folder(TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.upsert_student_drive_folder(TEXT, TEXT) TO service_role;
