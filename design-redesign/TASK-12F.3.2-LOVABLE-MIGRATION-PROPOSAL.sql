-- PROPOSAL ONLY. Lovable must review, create a new migration and apply to staging only.
-- Do not execute with the old dispatcher: new settlement signature is intentionally incompatible.
BEGIN;
ALTER TABLE public.notification_outbox
 ADD COLUMN lease_token uuid,
 ADD COLUMN retry_cycle integer NOT NULL DEFAULT 0,
 ADD COLUMN cycle_attempt_count integer NOT NULL DEFAULT 0,
 ADD COLUMN notification_payload jsonb NOT NULL DEFAULT '{"kind":"student_document_uploaded"}'::jsonb,
 ADD CONSTRAINT notification_payload_generic CHECK (notification_payload = '{"kind":"student_document_uploaded"}'::jsonb);
-- Relational student/document columns remain private for deduplication and lifecycle cleanup.
UPDATE public.notification_outbox SET idempotency_key = id;
CREATE UNIQUE INDEX notification_one_event_per_document ON public.notification_outbox(document_id);
CREATE TABLE public.notification_recipient_outcomes (
 outbox_id text NOT NULL REFERENCES public.notification_outbox(id) ON DELETE CASCADE,
 recipient_alias text NOT NULL CHECK (recipient_alias ~ '^[a-f0-9]{64}$'),
 accepted boolean NOT NULL DEFAULT false,
 permanent_failure boolean NOT NULL DEFAULT false,
 PRIMARY KEY(outbox_id,recipient_alias)
);
CREATE TABLE public.notification_attempt_audit (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 outbox_id text NOT NULL REFERENCES public.notification_outbox(id) ON DELETE CASCADE,
 retry_cycle integer NOT NULL,
 attempt_count integer NOT NULL,
 action text NOT NULL CHECK(action IN ('claim','settle','requeue','exhausted')),
 created_at timestamptz NOT NULL DEFAULT pg_catalog.now()
);
ALTER TABLE public.notification_recipient_outcomes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_attempt_audit ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.notification_recipient_outcomes,public.notification_attempt_audit FROM PUBLIC,anon,authenticated;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.notification_recipient_outcomes TO service_role;
GRANT SELECT,INSERT ON public.notification_attempt_audit TO service_role;
GRANT USAGE ON SEQUENCE public.notification_attempt_audit_id_seq TO service_role;
CREATE OR REPLACE FUNCTION public.claim_notification_outbox(p_limit integer DEFAULT 10)
RETURNS SETOF public.notification_outbox LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
 WITH exhausted AS (
 UPDATE public.notification_outbox SET delivery_status='dead_letter',lease_token=NULL,error_code='attempt_budget_exhausted'
 WHERE cycle_attempt_count>=5 AND (delivery_status IN ('pending','failed') OR
 (delivery_status='processing' AND last_attempt_at<=pg_catalog.now()-interval '5 minutes')) RETURNING *)
 INSERT INTO public.notification_attempt_audit(outbox_id,retry_cycle,attempt_count,action)
 SELECT id,retry_cycle,attempt_count,'exhausted' FROM exhausted;
 RETURN QUERY WITH due AS (
 SELECT id FROM public.notification_outbox WHERE cycle_attempt_count<5 AND
 ((delivery_status IN ('pending','failed') AND next_retry_at<=pg_catalog.now()) OR
 (delivery_status='processing' AND last_attempt_at<=pg_catalog.now()-interval '5 minutes'))
 ORDER BY created_at LIMIT GREATEST(1,LEAST(COALESCE(p_limit,10),20)) FOR UPDATE SKIP LOCKED
 ), claimed AS (
 UPDATE public.notification_outbox o SET delivery_status='processing',lease_token=pg_catalog.gen_random_uuid(),
 attempt_count=o.attempt_count+1,cycle_attempt_count=o.cycle_attempt_count+1,last_attempt_at=pg_catalog.now()
 FROM due WHERE o.id=due.id RETURNING o.*
 ), audit AS (
 INSERT INTO public.notification_attempt_audit(outbox_id,retry_cycle,attempt_count,action)
 SELECT id,retry_cycle,attempt_count,'claim' FROM claimed
 ) SELECT * FROM claimed;
END $$;
DROP FUNCTION public.settle_notification_outbox(text,text,text,text,timestamptz);
CREATE FUNCTION public.settle_notification_outbox(p_outbox_id text,p_lease_token uuid,p_outcomes jsonb)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE r public.notification_outbox; item jsonb; all_accepted boolean; any_permanent boolean;
BEGIN
 SELECT * INTO r FROM public.notification_outbox WHERE id=p_outbox_id AND delivery_status='processing'
 AND lease_token=p_lease_token AND last_attempt_at>pg_catalog.now()-interval '5 minutes' FOR UPDATE;
 IF NOT FOUND THEN RETURN false; END IF;
 IF pg_catalog.jsonb_typeof(p_outcomes) <> 'array' OR pg_catalog.jsonb_array_length(p_outcomes)=0 THEN RAISE EXCEPTION 'outcomes required'; END IF;
 FOR item IN SELECT value FROM pg_catalog.jsonb_array_elements(p_outcomes) LOOP
 INSERT INTO public.notification_recipient_outcomes(outbox_id,recipient_alias,accepted,permanent_failure)
 VALUES(r.id,item->>'alias',(item->>'accepted')::boolean,(item->>'permanent')::boolean)
 ON CONFLICT(outbox_id,recipient_alias) DO UPDATE SET
 accepted=public.notification_recipient_outcomes.accepted OR excluded.accepted,
 permanent_failure=public.notification_recipient_outcomes.permanent_failure OR excluded.permanent_failure;
 END LOOP;
 SELECT pg_catalog.bool_and(accepted),pg_catalog.bool_or(permanent_failure AND NOT accepted)
 INTO all_accepted,any_permanent FROM public.notification_recipient_outcomes WHERE outbox_id=r.id;
 UPDATE public.notification_outbox SET delivery_status=CASE WHEN all_accepted THEN 'sent' WHEN any_permanent OR cycle_attempt_count>=5 THEN 'dead_letter' ELSE 'failed' END,
 delivered_at=CASE WHEN all_accepted THEN pg_catalog.now() ELSE delivered_at END,lease_token=NULL,
 next_retry_at=pg_catalog.now()+ pg_catalog.make_interval(secs=>LEAST(3600,60*pg_catalog.power(2,r.cycle_attempt_count-1))::integer)
 WHERE id=r.id;
 INSERT INTO public.notification_attempt_audit(outbox_id,retry_cycle,attempt_count,action) VALUES(r.id,r.retry_cycle,r.attempt_count,'settle');
 RETURN true;
END $$;
CREATE OR REPLACE FUNCTION public.requeue_notification_outbox(p_outbox_id text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE r public.notification_outbox;
BEGIN
 UPDATE public.notification_outbox SET delivery_status='pending',retry_cycle=retry_cycle+1,cycle_attempt_count=0,
 lease_token=NULL,next_retry_at=pg_catalog.now() WHERE id=p_outbox_id AND delivery_status IN ('failed','dead_letter') RETURNING * INTO r;
 IF NOT FOUND THEN RETURN false; END IF;
 INSERT INTO public.notification_attempt_audit(outbox_id,retry_cycle,attempt_count,action) VALUES(r.id,r.retry_cycle,r.attempt_count,'requeue');
 RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.claim_notification_outbox(integer),public.settle_notification_outbox(text,uuid,jsonb),public.requeue_notification_outbox(text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.claim_notification_outbox(integer),public.settle_notification_outbox(text,uuid,jsonb),public.requeue_notification_outbox(text) TO service_role;
COMMIT;
-- Registration rewrite and recipient snapshot RPC are specified in the handoff; this proposal is not deployable until those additions are reviewed.
