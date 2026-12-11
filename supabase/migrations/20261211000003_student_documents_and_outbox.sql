-- Task 12F.1: Student Document Metadata & Staff WhatsApp Notification Outbox
-- Actual document binaries live in the connected Personal Google Drive account.
-- PostgreSQL stores metadata and notification state only (never file bytes or OAuth tokens).

CREATE TABLE IF NOT EXISTS public.student_documents (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  student_id TEXT NOT NULL REFERENCES public.portal_students(id) ON DELETE CASCADE,
  document_category TEXT NOT NULL CHECK (
    document_category IN ('academic', 'identity', 'language', 'visa', 'financial', 'other')
  ),
  drive_file_id TEXT NOT NULL UNIQUE,
  original_filename TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  file_size_bytes BIGINT NOT NULL CHECK (file_size_bytes > 0),
  sha256_checksum TEXT,
  upload_status TEXT NOT NULL DEFAULT 'uploaded' CHECK (
    upload_status IN ('pending', 'uploaded', 'failed', 'deleted')
  ),
  review_status TEXT NOT NULL DEFAULT 'pending_review' CHECK (
    review_status IN ('pending_review', 'verified', 'rejected')
  ),
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  reviewed_at TIMESTAMPTZ,
  reviewed_by_staff_id TEXT REFERENCES public.portal_staff(id) ON DELETE SET NULL,
  review_note TEXT,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_student_documents_student_active
  ON public.student_documents (student_id, uploaded_at DESC)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_student_documents_review_status
  ON public.student_documents (review_status, uploaded_at DESC)
  WHERE deleted_at IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_student_documents_active_checksum
  ON public.student_documents (student_id, document_category, sha256_checksum)
  WHERE deleted_at IS NULL AND sha256_checksum IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.notification_outbox (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  event_type TEXT NOT NULL CHECK (event_type IN ('student_document_uploaded')),
  student_id TEXT NOT NULL REFERENCES public.portal_students(id) ON DELETE CASCADE,
  document_id TEXT REFERENCES public.student_documents(id) ON DELETE CASCADE,
  idempotency_key TEXT NOT NULL UNIQUE,
  delivery_status TEXT NOT NULL DEFAULT 'pending' CHECK (
    delivery_status IN ('pending', 'processing', 'sent', 'failed', 'dead_letter')
  ),
  attempt_count INTEGER NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  next_retry_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_attempt_at TIMESTAMPTZ,
  provider_message_id TEXT,
  delivered_at TIMESTAMPTZ,
  error_code TEXT
);

CREATE INDEX IF NOT EXISTS idx_notification_outbox_due
  ON public.notification_outbox (delivery_status, next_retry_at)
  WHERE delivery_status IN ('pending', 'failed');

CREATE INDEX IF NOT EXISTS idx_notification_outbox_student
  ON public.notification_outbox (student_id, created_at DESC);

-- Strict Row-Level Security: deny-all for anon/authenticated; service_role via Worker only
ALTER TABLE public.student_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_outbox ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.student_documents FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.notification_outbox FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.student_documents, public.notification_outbox TO service_role;

-- Atomic registration of document metadata + staff notification outbox entry
CREATE OR REPLACE FUNCTION public.register_student_document_with_outbox(
  p_student_id TEXT,
  p_document_category TEXT,
  p_drive_file_id TEXT,
  p_original_filename TEXT,
  p_mime_type TEXT,
  p_file_size_bytes BIGINT,
  p_sha256_checksum TEXT DEFAULT NULL,
  p_idempotency_key TEXT DEFAULT NULL
) RETURNS TABLE (
  document_id TEXT,
  outbox_id TEXT,
  deduplicated BOOLEAN
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_existing_doc_id TEXT;
  v_existing_outbox_id TEXT;
  v_doc_id TEXT;
  v_outbox_id TEXT;
  v_idem_key TEXT;
BEGIN
  IF p_student_id IS NULL OR pg_catalog.btrim(p_student_id) = '' THEN
    RAISE EXCEPTION 'p_student_id is required';
  END IF;
  IF p_document_category NOT IN ('academic', 'identity', 'language', 'visa', 'financial', 'other') THEN
    RAISE EXCEPTION 'Invalid document_category: %', p_document_category;
  END IF;
  IF p_drive_file_id IS NULL OR pg_catalog.btrim(p_drive_file_id) = '' THEN
    RAISE EXCEPTION 'p_drive_file_id is required';
  END IF;
  IF p_original_filename IS NULL OR pg_catalog.btrim(p_original_filename) = '' THEN
    RAISE EXCEPTION 'p_original_filename is required';
  END IF;
  IF p_mime_type IS NULL OR pg_catalog.btrim(p_mime_type) = '' THEN
    RAISE EXCEPTION 'p_mime_type is required';
  END IF;
  IF p_file_size_bytes IS NULL OR p_file_size_bytes <= 0 THEN
    RAISE EXCEPTION 'p_file_size_bytes must be > 0';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.portal_students WHERE id = p_student_id AND active = true) THEN
    RAISE EXCEPTION 'Active student not found for %', p_student_id;
  END IF;

  v_idem_key := COALESCE(
    NULLIF(pg_catalog.btrim(p_idempotency_key), ''),
    'doc-upload:' || p_student_id || ':' || p_drive_file_id
  );

  SELECT d.id INTO v_existing_doc_id
  FROM public.student_documents d
  WHERE d.drive_file_id = p_drive_file_id
     OR (
       p_sha256_checksum IS NOT NULL
       AND d.student_id = p_student_id
       AND d.document_category = p_document_category
       AND d.sha256_checksum = p_sha256_checksum
       AND d.deleted_at IS NULL
     )
  LIMIT 1;

  IF v_existing_doc_id IS NOT NULL THEN
    SELECT o.id INTO v_existing_outbox_id
    FROM public.notification_outbox o
    WHERE o.document_id = v_existing_doc_id OR o.idempotency_key = v_idem_key
    LIMIT 1;
    RETURN QUERY SELECT v_existing_doc_id, v_existing_outbox_id, true;
    RETURN;
  END IF;

  INSERT INTO public.student_documents (
    student_id, document_category, drive_file_id, original_filename,
    mime_type, file_size_bytes, sha256_checksum, upload_status, review_status
  )
  VALUES (
    p_student_id, p_document_category, p_drive_file_id, p_original_filename,
    p_mime_type, p_file_size_bytes, p_sha256_checksum, 'uploaded', 'pending_review'
  )
  RETURNING id INTO v_doc_id;

  INSERT INTO public.notification_outbox (
    event_type, student_id, document_id, idempotency_key, delivery_status
  )
  VALUES (
    'student_document_uploaded', p_student_id, v_doc_id, v_idem_key, 'pending'
  )
  ON CONFLICT (idempotency_key) DO NOTHING
  RETURNING id INTO v_outbox_id;

  IF v_outbox_id IS NULL THEN
    SELECT o.id INTO v_outbox_id FROM public.notification_outbox o WHERE o.idempotency_key = v_idem_key LIMIT 1;
  END IF;

  RETURN QUERY SELECT v_doc_id, v_outbox_id, false;
END;
$$;

REVOKE ALL ON FUNCTION public.register_student_document_with_outbox(
  TEXT, TEXT, TEXT, TEXT, TEXT, BIGINT, TEXT, TEXT
) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.register_student_document_with_outbox(
  TEXT, TEXT, TEXT, TEXT, TEXT, BIGINT, TEXT, TEXT
) TO service_role;

-- Claim due outbox items safely without duplicate concurrent sends
CREATE OR REPLACE FUNCTION public.claim_notification_outbox(
  p_limit INTEGER DEFAULT 10
) RETURNS SETOF public.notification_outbox
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  RETURN QUERY
  WITH due AS (
    SELECT id
    FROM public.notification_outbox
    WHERE delivery_status IN ('pending', 'failed')
      AND next_retry_at <= pg_catalog.now()
    ORDER BY created_at ASC
    LIMIT GREATEST(1, LEAST(COALESCE(p_limit, 10), 50))
    FOR UPDATE SKIP LOCKED
  )
  UPDATE public.notification_outbox o
  SET delivery_status = 'processing',
      attempt_count = o.attempt_count + 1,
      last_attempt_at = pg_catalog.now()
  FROM due
  WHERE o.id = due.id
  RETURNING o.*;
END;
$$;

REVOKE ALL ON FUNCTION public.claim_notification_outbox(INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_notification_outbox(INTEGER) TO service_role;

CREATE OR REPLACE FUNCTION public.settle_notification_outbox(
  p_outbox_id TEXT,
  p_status TEXT,
  p_provider_message_id TEXT DEFAULT NULL,
  p_error_code TEXT DEFAULT NULL,
  p_next_retry_at TIMESTAMPTZ DEFAULT NULL
) RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_rows INTEGER := 0;
BEGIN
  IF p_outbox_id IS NULL OR pg_catalog.btrim(p_outbox_id) = '' THEN
    RAISE EXCEPTION 'p_outbox_id is required';
  END IF;
  IF p_status NOT IN ('sent', 'failed', 'dead_letter') THEN
    RAISE EXCEPTION 'Invalid outbox settlement status: %', p_status;
  END IF;

  UPDATE public.notification_outbox
  SET delivery_status = p_status,
      provider_message_id = COALESCE(p_provider_message_id, provider_message_id),
      delivered_at = CASE WHEN p_status = 'sent' THEN pg_catalog.now() ELSE delivered_at END,
      error_code = p_error_code,
      next_retry_at = COALESCE(p_next_retry_at, next_retry_at)
  WHERE id = p_outbox_id
    AND delivery_status = 'processing';

  GET DIAGNOSTICS v_rows = ROW_COUNT;
  RETURN v_rows = 1;
END;
$$;

REVOKE ALL ON FUNCTION public.settle_notification_outbox(TEXT, TEXT, TEXT, TEXT, TIMESTAMPTZ) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.settle_notification_outbox(TEXT, TEXT, TEXT, TEXT, TIMESTAMPTZ) TO service_role;
