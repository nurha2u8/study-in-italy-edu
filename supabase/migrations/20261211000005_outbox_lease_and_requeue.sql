-- Task 12F.3: Outbox Lease Recovery & Admin Requeue RPC
-- Adds a 5-minute processing lease recovery to claim_notification_outbox so
-- crashed workers do not strand events in 'processing', plus a service_role-only
-- requeue_notification_outbox RPC for authorized admin retries.

CREATE INDEX IF NOT EXISTS idx_notification_outbox_processing_lease
  ON public.notification_outbox (delivery_status, last_attempt_at)
  WHERE delivery_status = 'processing';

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
    WHERE (
      delivery_status IN ('pending', 'failed')
      AND next_retry_at <= pg_catalog.now()
    )
    OR (
      delivery_status = 'processing'
      AND last_attempt_at <= pg_catalog.now() - interval '5 minutes'
    )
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

CREATE OR REPLACE FUNCTION public.requeue_notification_outbox(
  p_outbox_id TEXT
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

  UPDATE public.notification_outbox
  SET delivery_status = 'pending',
      attempt_count = 0,
      error_code = NULL,
      next_retry_at = pg_catalog.now()
  WHERE id = p_outbox_id
    AND delivery_status IN ('failed', 'dead_letter');

  GET DIAGNOSTICS v_rows = ROW_COUNT;
  RETURN v_rows = 1;
END;
$$;

REVOKE ALL ON FUNCTION public.requeue_notification_outbox(TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.requeue_notification_outbox(TEXT) TO service_role;
