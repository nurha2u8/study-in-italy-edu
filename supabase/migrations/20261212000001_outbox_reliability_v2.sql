-- Task 12F.3.2: forward-only v2. AUTHORING ONLY; exact SQL review required before staging.
-- Quiesce dispatch first. No production execution authorized. Empty registry intentionally fails closed.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '60s';
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM public.notification_outbox WHERE delivery_status = 'processing') THEN
    RAISE EXCEPTION 'Quiesce and reconcile active legacy leases before migration';
  END IF;
  IF EXISTS (SELECT 1 FROM public.notification_outbox o JOIN public.portal_students s ON s.id=o.student_id WHERE NOT s.active) THEN
    RAISE EXCEPTION 'Historical student deletion time requires reviewed reconciliation';
  END IF;
  IF EXISTS (SELECT 1 FROM public.notification_outbox o JOIN public.student_documents d ON d.id=o.document_id
    WHERE (d.upload_status='deleted' AND d.deleted_at IS NULL) OR d.deleted_at>clock_timestamp()) THEN
    RAISE EXCEPTION 'Historical document deletion time requires reviewed reconciliation';
  END IF;
  IF EXISTS (SELECT document_id FROM public.notification_outbox WHERE document_id IS NOT NULL
    GROUP BY document_id HAVING count(*) > 1) THEN
    RAISE EXCEPTION 'Duplicate document events require explicit reconciliation';
  END IF;
END $$;

ALTER TABLE public.notification_outbox DROP CONSTRAINT notification_outbox_delivery_status_check;
ALTER TABLE public.notification_outbox ADD CONSTRAINT notification_outbox_delivery_status_check
 CHECK (delivery_status IN ('pending','processing','sent','failed','dead_letter','quarantined','cancelled'));
ALTER TABLE public.notification_outbox ALTER COLUMN student_id DROP NOT NULL;
ALTER TABLE public.notification_outbox DROP CONSTRAINT notification_outbox_student_id_fkey;
ALTER TABLE public.notification_outbox DROP CONSTRAINT notification_outbox_document_id_fkey;
ALTER TABLE public.notification_outbox ADD CONSTRAINT notification_outbox_student_id_fkey
 FOREIGN KEY(student_id) REFERENCES public.portal_students(id) ON DELETE SET NULL;
ALTER TABLE public.notification_outbox ADD CONSTRAINT notification_outbox_document_id_fkey
 FOREIGN KEY(document_id) REFERENCES public.student_documents(id) ON DELETE SET NULL;
ALTER TABLE public.notification_outbox
 ADD COLUMN lease_token uuid,
 ADD COLUMN lease_expires_at timestamptz,
 ADD COLUMN retry_cycle integer NOT NULL DEFAULT 0 CHECK(retry_cycle >= 0),
 ADD COLUMN cycle_attempt_count integer NOT NULL DEFAULT 0 CHECK(cycle_attempt_count BETWEEN 0 AND 5),
 ADD COLUMN notification_payload jsonb NOT NULL DEFAULT '{"kind":"student_document_uploaded"}'::jsonb
  CHECK(notification_payload = '{"kind":"student_document_uploaded"}'::jsonb),
 ADD COLUMN snapshot_initialized boolean NOT NULL DEFAULT false,
 ADD COLUMN legacy_reviewed boolean NOT NULL DEFAULT false,
 ADD COLUMN review_revision integer NOT NULL DEFAULT 0 CHECK(review_revision >= 0),
 ADD COLUMN cancelled_at timestamptz,
 ADD COLUMN retention_expires_at timestamptz,
 ADD CONSTRAINT notification_outbox_lease_pair CHECK
 ((delivery_status = 'processing' AND lease_token IS NOT NULL AND lease_expires_at IS NOT NULL) OR
  (delivery_status <> 'processing' AND lease_token IS NULL AND lease_expires_at IS NULL)),
 ADD CONSTRAINT notification_outbox_retention_pair CHECK
 ((delivery_status = 'cancelled' AND cancelled_at IS NOT NULL AND retention_expires_at IS NOT NULL) OR
  (delivery_status <> 'cancelled' AND cancelled_at IS NULL AND retention_expires_at IS NULL)),
 ADD CONSTRAINT notification_outbox_cancelled_unlinked CHECK
 (delivery_status <> 'cancelled' OR (student_id IS NULL AND document_id IS NULL AND provider_message_id IS NULL));

CREATE TABLE public.notification_recipient_registry (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), active boolean NOT NULL DEFAULT true,
 created_at timestamptz NOT NULL DEFAULT now(), deactivated_at timestamptz,
 CHECK(active = (deactivated_at IS NULL))
);
CREATE TABLE public.notification_recipients (
 event_id text NOT NULL REFERENCES public.notification_outbox(id) ON DELETE CASCADE,
 recipient_id uuid NOT NULL REFERENCES public.notification_recipient_registry(id) ON DELETE RESTRICT,
 state text NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','accepted','transient_failure','permanent_failure')),
 accepted_at timestamptz, error_code text CHECK(error_code IS NULL OR error_code ~ '^[a-z0-9_]{1,80}$'),
 PRIMARY KEY(event_id,recipient_id), CHECK((state = 'accepted') = (accepted_at IS NOT NULL))
);
CREATE TABLE public.notification_attempt_history (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 event_id text NOT NULL REFERENCES public.notification_outbox(id) ON DELETE CASCADE,
 recipient_id uuid REFERENCES public.notification_recipient_registry(id) ON DELETE RESTRICT,
 retry_cycle integer NOT NULL CHECK(retry_cycle >= 0), attempt_number integer NOT NULL CHECK(attempt_number >= 0),
 outcome text NOT NULL CHECK(outcome IN ('legacy_baseline','claim','abandoned','send_started','accepted',
 'transient_failure','permanent_failure','settled','sent','failed','dead_letter','quarantined','requeue','assignment','retry_authorized')),
 occurred_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 error_code text CHECK(error_code IS NULL OR error_code ~ '^[a-z0-9_]{1,80}$'),
 actor_id text, reason_code text CHECK(reason_code IS NULL OR reason_code IN ('configuration_corrected','transient_recovery','legacy_review')),
 evidence_ref uuid, details jsonb
);
CREATE TABLE public.notification_requeue_requests (
 event_id text NOT NULL REFERENCES public.notification_outbox(id) ON DELETE CASCADE,
 request_id uuid NOT NULL, expected_cycle integer NOT NULL, new_cycle integer NOT NULL,
 actor_id text NOT NULL, reason_code text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(event_id,request_id), UNIQUE(event_id,new_cycle)
);
CREATE TABLE public.notification_registration_keys (
 digest text PRIMARY KEY CHECK(digest ~ '^[a-f0-9]{64}$'),
 document_id text NOT NULL REFERENCES public.student_documents(id) ON DELETE CASCADE,
 event_id text NOT NULL REFERENCES public.notification_outbox(id) ON DELETE CASCADE,
 binding text NOT NULL CHECK(binding ~ '^[a-f0-9]{64}$')
);
CREATE TABLE public.notification_cleanup_batches (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), occurred_at timestamptz NOT NULL DEFAULT now(),
 purged_events integer NOT NULL CHECK(purged_events >= 0)
);
CREATE UNIQUE INDEX uq_notification_document_event ON public.notification_outbox(document_id) WHERE document_id IS NOT NULL;
CREATE INDEX idx_notification_v2_lease ON public.notification_outbox(lease_expires_at) WHERE delivery_status='processing';
CREATE INDEX idx_notification_retention ON public.notification_outbox(retention_expires_at) WHERE delivery_status='cancelled';
CREATE INDEX idx_notification_history_event ON public.notification_attempt_history(event_id,occurred_at,id);
CREATE INDEX idx_notification_registration_document ON public.notification_registration_keys(document_id);

-- No historical recipient membership is recoverable from v1 counters/provider IDs alone.
INSERT INTO public.notification_attempt_history(event_id,retry_cycle,attempt_number,outcome)
 SELECT id,0,attempt_count,'legacy_baseline' FROM public.notification_outbox;
UPDATE public.notification_outbox SET
 idempotency_key='notification:' || gen_random_uuid()::text,
 cycle_attempt_count=LEAST(attempt_count,5), provider_message_id=NULL,error_code=NULL,
 delivery_status=CASE WHEN delivery_status='sent' THEN 'sent' ELSE 'quarantined' END;

CREATE FUNCTION public.notification_history_immutable_v2() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 IF current_user <> 'postgres' OR current_setting('notification.retention',true) IS DISTINCT FROM 'on' THEN
  RAISE EXCEPTION 'Notification history is append-only';
 END IF;
 IF TG_OP='DELETE' THEN RETURN OLD; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER notification_history_immutable BEFORE UPDATE OR DELETE ON public.notification_attempt_history
 FOR EACH ROW EXECUTE FUNCTION public.notification_history_immutable_v2();
CREATE FUNCTION public.notification_recipient_identity_v2() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 IF NEW.id <> OLD.id THEN RAISE EXCEPTION 'Recipient identity is immutable'; END IF; RETURN NEW;
END $$;
CREATE TRIGGER notification_registry_identity BEFORE UPDATE ON public.notification_recipient_registry
 FOR EACH ROW EXECUTE FUNCTION public.notification_recipient_identity_v2();

CREATE FUNCTION public.notification_assert_admin_v2(p_actor_id text) RETURNS void
 LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$ BEGIN
 PERFORM 1 FROM public.portal_staff WHERE id=p_actor_id AND active AND lower(role) IN ('admin','co-admin') FOR SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Authorized active admin required'; END IF;
END $$;
CREATE FUNCTION public.notification_assert_lease_v2(p_outbox_id text,p_lease_token uuid) RETURNS void
 LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$ BEGIN
 PERFORM 1 FROM public.notification_outbox WHERE id=p_outbox_id AND delivery_status='processing'
  AND lease_token=p_lease_token AND lease_expires_at>clock_timestamp() FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'ownership_lost'; END IF;
END $$;

CREATE FUNCTION public.claim_notification_outbox_v2(p_limit integer DEFAULT 10)
 RETURNS TABLE(id text,event_type text,notification_payload jsonb,lease_token uuid,lease_expires_at timestamptz,
 attempt_count integer,retry_cycle integer,cycle_attempt_count integer)
 LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE o public.notification_outbox%ROWTYPE;
BEGIN
 FOR o IN SELECT n.* FROM public.notification_outbox n WHERE
  (n.delivery_status IN ('pending','failed') AND n.next_retry_at<=clock_timestamp()) OR
  (n.delivery_status='processing' AND n.lease_expires_at<=clock_timestamp())
  ORDER BY n.created_at,n.id LIMIT GREATEST(1,LEAST(COALESCE(p_limit,10),20)) FOR UPDATE SKIP LOCKED
 LOOP
  IF o.delivery_status='processing' THEN
   INSERT INTO public.notification_attempt_history(event_id,retry_cycle,attempt_number,outcome)
    VALUES(o.id,o.retry_cycle,o.attempt_count,'abandoned');
  END IF;
  IF NOT o.snapshot_initialized OR NOT EXISTS(SELECT 1 FROM public.notification_recipients r WHERE r.event_id=o.id) THEN
   UPDATE public.notification_outbox n SET delivery_status='quarantined',lease_token=NULL,lease_expires_at=NULL WHERE n.id=o.id;
   INSERT INTO public.notification_attempt_history(event_id,retry_cycle,attempt_number,outcome) VALUES(o.id,o.retry_cycle,o.attempt_count,'quarantined');
   CONTINUE;
  END IF;
  -- A crash after the last durable acceptance must finalize without another send/attempt,
  -- including when the expired lease was the fifth claim.
  IF NOT EXISTS(SELECT 1 FROM public.notification_recipients r WHERE r.event_id=o.id AND r.state<>'accepted') THEN
   UPDATE public.notification_outbox n SET delivery_status='sent',lease_token=NULL,lease_expires_at=NULL,
    delivered_at=COALESCE(n.delivered_at,clock_timestamp()) WHERE n.id=o.id;
   INSERT INTO public.notification_attempt_history(event_id,retry_cycle,attempt_number,outcome)
    VALUES(o.id,o.retry_cycle,o.attempt_count,'sent');
   CONTINUE;
  END IF;
  IF o.cycle_attempt_count>=5 THEN
   UPDATE public.notification_outbox n SET delivery_status='dead_letter',lease_token=NULL,lease_expires_at=NULL WHERE n.id=o.id;
   INSERT INTO public.notification_attempt_history(event_id,retry_cycle,attempt_number,outcome) VALUES(o.id,o.retry_cycle,o.attempt_count,'dead_letter');
   CONTINUE;
  END IF;
  UPDATE public.notification_outbox n SET delivery_status='processing',lease_token=gen_random_uuid(),
   lease_expires_at=clock_timestamp()+interval '5 minutes',last_attempt_at=clock_timestamp(),
   attempt_count=n.attempt_count+1,cycle_attempt_count=n.cycle_attempt_count+1 WHERE n.id=o.id RETURNING n.* INTO o;
  INSERT INTO public.notification_attempt_history(event_id,retry_cycle,attempt_number,outcome)
   VALUES(o.id,o.retry_cycle,o.attempt_count,'claim');
  RETURN QUERY SELECT o.id,o.event_type,o.notification_payload,o.lease_token,o.lease_expires_at,
   o.attempt_count,o.retry_cycle,o.cycle_attempt_count;
 END LOOP;
END $$;
CREATE FUNCTION public.read_notification_recipients_v2(p_outbox_id text,p_lease_token uuid)
 RETURNS TABLE(recipient_id uuid,state text) LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$ BEGIN
 PERFORM public.notification_assert_lease_v2(p_outbox_id,p_lease_token);
 RETURN QUERY SELECT r.recipient_id,r.state FROM public.notification_recipients r WHERE r.event_id=p_outbox_id ORDER BY r.recipient_id;
END $$;
CREATE FUNCTION public.authorize_notification_recipient_v2(p_outbox_id text,p_lease_token uuid,p_recipient_id uuid)
 RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE o public.notification_outbox%ROWTYPE;
BEGIN
 PERFORM public.notification_assert_lease_v2(p_outbox_id,p_lease_token);
 IF NOT EXISTS(SELECT 1 FROM public.notification_recipients r JOIN public.notification_recipient_registry g ON g.id=r.recipient_id
 WHERE r.event_id=p_outbox_id AND r.recipient_id=p_recipient_id AND r.state IN ('pending','transient_failure') AND g.active) THEN RETURN false; END IF;
 SELECT * INTO o FROM public.notification_outbox WHERE id=p_outbox_id;
 IF EXISTS(SELECT 1 FROM public.notification_attempt_history WHERE event_id=o.id AND recipient_id=p_recipient_id
  AND attempt_number=o.attempt_count AND outcome='send_started') THEN RETURN false; END IF;
 INSERT INTO public.notification_attempt_history(event_id,recipient_id,retry_cycle,attempt_number,outcome)
 VALUES(o.id,p_recipient_id,o.retry_cycle,o.attempt_count,'send_started'); RETURN true;
END $$;
CREATE FUNCTION public.record_notification_recipient_outcome_v2(p_outbox_id text,p_lease_token uuid,p_recipient_id uuid,
 p_outcome text,p_error_code text DEFAULT NULL) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE o public.notification_outbox%ROWTYPE; r public.notification_recipients%ROWTYPE;
BEGIN
 PERFORM public.notification_assert_lease_v2(p_outbox_id,p_lease_token);
 IF p_outcome NOT IN ('accepted','transient_failure','permanent_failure') OR p_outcome IS NULL THEN RAISE EXCEPTION 'Invalid outcome'; END IF;
 IF p_error_code IS NOT NULL AND p_error_code !~ '^wacrm_(timeout|network_error|invalid_response|missing_message_id|provider_rejected|(template_rejected|auth|permanent|transient|http)_[1-5][0-9]{2})$' THEN RAISE EXCEPTION 'Invalid error code'; END IF;
 SELECT * INTO o FROM public.notification_outbox WHERE id=p_outbox_id;
 SELECT * INTO r FROM public.notification_recipients WHERE event_id=p_outbox_id AND recipient_id=p_recipient_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'Unknown recipient'; END IF;
 IF r.state='accepted' THEN RETURN p_outcome='accepted'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.notification_attempt_history WHERE event_id=o.id AND recipient_id=p_recipient_id
 AND attempt_number=o.attempt_count AND outcome='send_started') THEN RAISE EXCEPTION 'Send authorization required'; END IF;
 IF EXISTS(SELECT 1 FROM public.notification_attempt_history WHERE event_id=o.id AND recipient_id=p_recipient_id
 AND attempt_number=o.attempt_count AND outcome IN ('accepted','transient_failure','permanent_failure')) THEN
  RETURN r.state=p_outcome AND r.error_code IS NOT DISTINCT FROM p_error_code;
 END IF;
 UPDATE public.notification_recipients SET state=p_outcome,accepted_at=CASE WHEN p_outcome='accepted' THEN clock_timestamp() END,
 error_code=CASE WHEN p_outcome='accepted' THEN NULL ELSE p_error_code END WHERE event_id=p_outbox_id AND recipient_id=p_recipient_id;
 INSERT INTO public.notification_attempt_history(event_id,recipient_id,retry_cycle,attempt_number,outcome,error_code)
 VALUES(o.id,p_recipient_id,o.retry_cycle,o.attempt_count,p_outcome,p_error_code); RETURN true;
END $$;
CREATE FUNCTION public.settle_notification_outbox_v2(p_outbox_id text,p_lease_token uuid)
 RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE o public.notification_outbox%ROWTYPE; s text;
BEGIN
 PERFORM public.notification_assert_lease_v2(p_outbox_id,p_lease_token);
 SELECT * INTO o FROM public.notification_outbox WHERE id=p_outbox_id;
 IF NOT EXISTS(SELECT 1 FROM public.notification_recipients WHERE event_id=o.id) THEN s:='quarantined';
 ELSIF NOT EXISTS(SELECT 1 FROM public.notification_recipients WHERE event_id=o.id AND state<>'accepted') THEN s:='sent';
 ELSIF o.cycle_attempt_count>=5 OR EXISTS(SELECT 1 FROM public.notification_recipients r
 LEFT JOIN public.notification_recipient_registry g ON g.id=r.recipient_id WHERE r.event_id=o.id
 AND r.state<>'accepted' AND (r.state='permanent_failure' OR NOT g.active)) THEN s:='dead_letter';
 ELSE s:='failed'; END IF;
 UPDATE public.notification_outbox SET delivery_status=s,lease_token=NULL,lease_expires_at=NULL,
 next_retry_at=clock_timestamp()+make_interval(secs=>LEAST(60*power(2,o.cycle_attempt_count-1)::integer,3600)),
 delivered_at=CASE WHEN s='sent' THEN clock_timestamp() ELSE delivered_at END WHERE id=o.id;
 INSERT INTO public.notification_attempt_history(event_id,retry_cycle,attempt_number,outcome) VALUES(o.id,o.retry_cycle,o.attempt_count,s);
 RETURN s;
END $$;
CREATE FUNCTION public.requeue_notification_outbox_v2(p_outbox_id text,p_actor_id text,p_reason_code text,
 p_expected_cycle integer,p_request_id uuid) RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE o public.notification_outbox%ROWTYPE; q public.notification_requeue_requests%ROWTYPE;
BEGIN
 PERFORM public.notification_assert_admin_v2(p_actor_id);
 IF p_reason_code IS NULL OR p_reason_code NOT IN ('configuration_corrected','transient_recovery','legacy_review') OR p_request_id IS NULL OR p_expected_cycle IS NULL OR p_expected_cycle<0 THEN RAISE EXCEPTION 'Reason and request required'; END IF;
 SELECT * INTO o FROM public.notification_outbox WHERE id=p_outbox_id FOR UPDATE;
 IF NOT FOUND OR o.delivery_status IN ('cancelled','quarantined') THEN RAISE EXCEPTION 'Event ineligible'; END IF;
 SELECT * INTO q FROM public.notification_requeue_requests WHERE event_id=o.id AND request_id=p_request_id;
 IF FOUND THEN
  IF q.actor_id<>p_actor_id OR q.reason_code<>p_reason_code OR q.expected_cycle<>p_expected_cycle THEN RAISE EXCEPTION 'Conflicting replay'; END IF;
  RETURN q.new_cycle;
 END IF;
 IF o.delivery_status NOT IN ('failed','dead_letter') OR o.retry_cycle IS DISTINCT FROM p_expected_cycle
 OR NOT EXISTS(SELECT 1 FROM public.notification_recipients r JOIN public.notification_recipient_registry g ON g.id=r.recipient_id
 WHERE r.event_id=o.id AND r.state IN ('pending','transient_failure') AND g.active) THEN RAISE EXCEPTION 'Cycle or eligibility conflict'; END IF;
 INSERT INTO public.notification_requeue_requests VALUES(o.id,p_request_id,p_expected_cycle,o.retry_cycle+1,p_actor_id,p_reason_code,clock_timestamp());
 INSERT INTO public.notification_attempt_history(event_id,retry_cycle,attempt_number,outcome,actor_id,reason_code)
 VALUES(o.id,o.retry_cycle+1,o.attempt_count,'requeue',p_actor_id,p_reason_code);
 UPDATE public.notification_outbox SET retry_cycle=retry_cycle+1,cycle_attempt_count=0,delivery_status='pending',next_retry_at=clock_timestamp() WHERE id=o.id;
 RETURN o.retry_cycle+1;
END $$;

-- Evidence reference is an opaque audit-system UUID, never raw narrative/PII or URLs.
CREATE FUNCTION public.review_notification_quarantine_v2(p_outbox_id text,p_actor_id text,p_expected_revision integer,
 p_recipients uuid[],p_accepted uuid[],p_evidence_ref uuid) RETURNS integer
 LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE o public.notification_outbox%ROWTYPE; before_set jsonb;
BEGIN
 PERFORM public.notification_assert_admin_v2(p_actor_id);
 SELECT * INTO o FROM public.notification_outbox WHERE id=p_outbox_id FOR UPDATE;
 IF NOT FOUND OR o.delivery_status<>'quarantined' OR o.review_revision IS DISTINCT FROM p_expected_revision THEN RAISE EXCEPTION 'Review conflict'; END IF;
 IF p_evidence_ref IS NULL OR cardinality(p_recipients) IS NULL OR cardinality(p_recipients) NOT BETWEEN 1 AND 20
 OR EXISTS(SELECT 1 FROM unnest(p_recipients) x WHERE x IS NULL)
 OR (SELECT count(DISTINCT x) FROM unnest(p_recipients) x)<>cardinality(p_recipients)
 OR array_ndims(p_recipients)<>1 OR NOT COALESCE(p_accepted,ARRAY[]::uuid[]) <@ p_recipients THEN RAISE EXCEPTION 'Reliable complete recipient evidence required'; END IF;
 IF EXISTS(SELECT 1 FROM public.notification_recipients r WHERE r.event_id=o.id AND r.state='accepted'
 AND NOT r.recipient_id=ANY(p_recipients)) THEN RAISE EXCEPTION 'Cannot remove proven accepted recipient'; END IF;
 SELECT jsonb_agg(jsonb_build_object('recipient_id',recipient_id,'state',state)) INTO before_set FROM public.notification_recipients WHERE event_id=o.id;
 DELETE FROM public.notification_recipients WHERE event_id=o.id AND state<>'accepted';
 INSERT INTO public.notification_recipients(event_id,recipient_id,state,accepted_at)
 SELECT o.id,x,CASE WHEN x=ANY(COALESCE(p_accepted,ARRAY[]::uuid[])) THEN 'accepted' ELSE 'pending' END,
 CASE WHEN x=ANY(COALESCE(p_accepted,ARRAY[]::uuid[])) THEN clock_timestamp() END FROM unnest(p_recipients) x
 ON CONFLICT(event_id,recipient_id) DO NOTHING;
 INSERT INTO public.notification_attempt_history(event_id,retry_cycle,attempt_number,outcome,actor_id,evidence_ref,details)
 VALUES(o.id,o.retry_cycle,o.attempt_count,'assignment',p_actor_id,p_evidence_ref,
 jsonb_build_object('summary_code','reviewed_historical_records','before',before_set,'after',to_jsonb(p_recipients),'proven_accepted',to_jsonb(p_accepted)));
 UPDATE public.notification_outbox SET legacy_reviewed=true,snapshot_initialized=true,review_revision=review_revision+1 WHERE id=o.id;
 RETURN o.review_revision+1;
END $$;
CREATE FUNCTION public.authorize_notification_quarantine_retry_v2(p_outbox_id text,p_actor_id text,p_reason_code text,
 p_expected_revision integer,p_expected_cycle integer,p_request_id uuid) RETURNS integer
 LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE o public.notification_outbox%ROWTYPE;
BEGIN
 PERFORM public.notification_assert_admin_v2(p_actor_id);
 IF p_reason_code IS NULL OR p_reason_code NOT IN ('configuration_corrected','transient_recovery','legacy_review') OR p_request_id IS NULL
 OR p_expected_cycle IS NULL THEN RAISE EXCEPTION 'Reason and request required'; END IF;
 SELECT * INTO o FROM public.notification_outbox WHERE id=p_outbox_id FOR UPDATE;
 IF NOT FOUND OR o.delivery_status<>'quarantined' OR NOT o.legacy_reviewed
 OR o.review_revision IS DISTINCT FROM p_expected_revision OR o.retry_cycle IS DISTINCT FROM p_expected_cycle THEN RAISE EXCEPTION 'Reviewed quarantine required'; END IF;
 INSERT INTO public.notification_attempt_history(event_id,retry_cycle,attempt_number,outcome,actor_id,reason_code)
 VALUES(o.id,o.retry_cycle,o.attempt_count,'retry_authorized',p_actor_id,p_reason_code);
 IF NOT EXISTS(SELECT 1 FROM public.notification_recipients WHERE event_id=o.id AND state<>'accepted') THEN
  UPDATE public.notification_outbox SET delivery_status='sent',delivered_at=clock_timestamp() WHERE id=o.id; RETURN o.retry_cycle;
 END IF;
 UPDATE public.notification_outbox SET delivery_status='dead_letter' WHERE id=o.id;
 RETURN public.requeue_notification_outbox_v2(o.id,p_actor_id,p_reason_code,p_expected_cycle,p_request_id);
END $$;

CREATE FUNCTION public.cancel_notification_history_v2(p_student_id text,p_document_id text,p_deleted_at timestamptz)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE o public.notification_outbox%ROWTYPE;
BEGIN
 PERFORM set_config('notification.retention','on',true);
 FOR o IN SELECT * FROM public.notification_outbox WHERE
 (p_student_id IS NOT NULL AND student_id=p_student_id) OR (p_document_id IS NOT NULL AND document_id=p_document_id)
 ORDER BY id FOR UPDATE LOOP
  DELETE FROM public.notification_registration_keys WHERE event_id=o.id;
  DELETE FROM public.notification_requeue_requests WHERE event_id=o.id;
  DELETE FROM public.notification_attempt_history WHERE event_id=o.id AND outcome IN ('assignment','retry_authorized','requeue');
  UPDATE public.notification_attempt_history SET actor_id=NULL,reason_code=NULL,evidence_ref=NULL,details=NULL WHERE event_id=o.id;
  UPDATE public.notification_outbox SET student_id=NULL,document_id=NULL,provider_message_id=NULL,error_code=NULL,
   idempotency_key='notification:'||gen_random_uuid()::text,delivery_status='cancelled',lease_token=NULL,lease_expires_at=NULL,
   cancelled_at=LEAST(COALESCE(cancelled_at,p_deleted_at),p_deleted_at),
   retention_expires_at=LEAST(COALESCE(retention_expires_at,p_deleted_at+interval '90 days'),p_deleted_at+interval '90 days') WHERE id=o.id;
 END LOOP;
 PERFORM set_config('notification.retention','off',true);
END $$;
CREATE FUNCTION public.notification_parent_deletion_v2() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE deleted_time timestamptz;
BEGIN
 IF TG_TABLE_NAME='student_documents' THEN
  IF TG_OP='DELETE' THEN PERFORM public.cancel_notification_history_v2(NULL,OLD.id,clock_timestamp()); RETURN OLD; END IF;
  IF NEW.deleted_at IS NOT NULL OR NEW.upload_status='deleted' THEN
   deleted_time:=COALESCE(NEW.deleted_at,clock_timestamp());
   PERFORM public.cancel_notification_history_v2(NULL,NEW.id,LEAST(deleted_time,clock_timestamp()));
  END IF;
 ELSE
  IF TG_OP='DELETE' THEN PERFORM public.cancel_notification_history_v2(OLD.id,NULL,clock_timestamp()); RETURN OLD; END IF;
  -- portal_students has no deleted_at; active=false is conservatively treated as soft deletion.
  IF NOT NEW.active THEN PERFORM public.cancel_notification_history_v2(NEW.id,NULL,clock_timestamp()); END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER notification_document_deletion BEFORE DELETE OR UPDATE OF deleted_at,upload_status ON public.student_documents
 FOR EACH ROW EXECUTE FUNCTION public.notification_parent_deletion_v2();
CREATE TRIGGER notification_student_deletion BEFORE DELETE OR UPDATE OF active ON public.portal_students
 FOR EACH ROW EXECUTE FUNCTION public.notification_parent_deletion_v2();
CREATE FUNCTION public.purge_expired_notification_history_v2(p_limit integer DEFAULT 100) RETURNS integer
 LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE ids text[]; n integer;
BEGIN
 SELECT array_agg(x.id) INTO ids FROM (SELECT id FROM public.notification_outbox WHERE delivery_status='cancelled'
 AND retention_expires_at<=clock_timestamp() ORDER BY retention_expires_at,id LIMIT GREATEST(1,LEAST(COALESCE(p_limit,100),500))
 FOR UPDATE SKIP LOCKED) x;
 PERFORM set_config('notification.retention','on',true);
 DELETE FROM public.notification_outbox WHERE id=ANY(ids); GET DIAGNOSTICS n=ROW_COUNT;
 PERFORM set_config('notification.retention','off',true);
 IF n>0 THEN INSERT INTO public.notification_cleanup_batches(purged_events) VALUES(n); END IF;
 RETURN n;
END $$;

-- Unchanged registration signature. Private digest mapping; opaque notification key.
CREATE OR REPLACE FUNCTION public.register_student_document_with_outbox(p_student_id text,p_document_category text,
 p_drive_file_id text,p_original_filename text,p_mime_type text,p_file_size_bytes bigint,
 p_sha256_checksum text DEFAULT NULL,p_idempotency_key text DEFAULT NULL)
 RETURNS TABLE(document_id text,outbox_id text,deduplicated boolean)
 LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE d public.student_documents%ROWTYPE; e text; k text; b text; m public.notification_registration_keys%ROWTYPE;
BEGIN
 -- Global registration/registry serialization is intentionally simple at present upload volume.
 PERFORM pg_advisory_xact_lock(12120302);
 IF p_student_id IS NULL OR p_document_category IS NULL OR p_document_category NOT IN ('academic','identity','language','visa','financial','other')
 OR NULLIF(btrim(p_drive_file_id),'') IS NULL OR NULLIF(btrim(p_original_filename),'') IS NULL
 OR NULLIF(btrim(p_mime_type),'') IS NULL OR p_file_size_bytes IS NULL OR p_file_size_bytes<=0
 OR (p_sha256_checksum IS NOT NULL AND p_sha256_checksum !~ '^[a-f0-9]{64}$') THEN RAISE EXCEPTION 'Invalid registration'; END IF;
 PERFORM 1 FROM public.portal_students WHERE id=p_student_id AND active FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Active student required'; END IF;
 k:=encode(sha256(convert_to(COALESCE(NULLIF(p_idempotency_key,''),jsonb_build_array(p_student_id,p_document_category,p_sha256_checksum,p_drive_file_id)::text),'UTF8')),'hex');
 b:=encode(sha256(convert_to(jsonb_build_array(p_student_id,p_document_category,p_sha256_checksum,p_file_size_bytes,p_mime_type)::text,'UTF8')),'hex');
 SELECT * INTO m FROM public.notification_registration_keys WHERE digest=k;
 IF FOUND THEN
  IF m.binding<>b THEN RAISE EXCEPTION 'Idempotency conflict'; END IF;
  RETURN QUERY SELECT m.document_id,m.event_id,true; RETURN;
 END IF;
 SELECT * INTO d FROM public.student_documents x WHERE x.drive_file_id=p_drive_file_id OR
 (p_sha256_checksum IS NOT NULL AND x.student_id=p_student_id AND x.document_category=p_document_category
 AND x.sha256_checksum=p_sha256_checksum AND x.deleted_at IS NULL) ORDER BY (x.drive_file_id=p_drive_file_id) DESC LIMIT 1 FOR UPDATE;
 IF FOUND THEN
  IF d.student_id<>p_student_id OR d.document_category<>p_document_category OR d.deleted_at IS NOT NULL OR d.upload_status='deleted'
  OR d.sha256_checksum IS DISTINCT FROM p_sha256_checksum OR d.file_size_bytes<>p_file_size_bytes OR d.mime_type<>p_mime_type THEN RAISE EXCEPTION 'Document ownership or metadata conflict'; END IF;
  SELECT id INTO e FROM public.notification_outbox WHERE public.notification_outbox.document_id=d.id;
  IF e IS NULL THEN RAISE EXCEPTION 'Legacy event requires reconciliation'; END IF;
  INSERT INTO public.notification_registration_keys VALUES(k,d.id,e,b);
  RETURN QUERY SELECT d.id,e,true; RETURN;
 END IF;
 LOCK TABLE public.notification_recipient_registry IN SHARE MODE;
 IF NOT EXISTS(SELECT 1 FROM public.notification_recipient_registry WHERE active) OR
 (SELECT count(*) FROM public.notification_recipient_registry WHERE active)>20 THEN RAISE EXCEPTION 'Recipient registry not configured'; END IF;
 INSERT INTO public.student_documents(student_id,document_category,drive_file_id,original_filename,mime_type,file_size_bytes,sha256_checksum)
 VALUES(p_student_id,p_document_category,p_drive_file_id,p_original_filename,p_mime_type,p_file_size_bytes,p_sha256_checksum) RETURNING * INTO d;
 INSERT INTO public.notification_outbox(event_type,student_id,document_id,idempotency_key,snapshot_initialized)
 VALUES('student_document_uploaded',p_student_id,d.id,'notification:'||gen_random_uuid()::text,true) RETURNING id INTO e;
 INSERT INTO public.notification_recipients(event_id,recipient_id) SELECT e,id FROM public.notification_recipient_registry WHERE active;
 INSERT INTO public.notification_registration_keys VALUES(k,d.id,e,b);
 RETURN QUERY SELECT d.id,e,false;
END $$;

-- Pre-existing soft deletion is cancelled immediately; already hard-deleted v1 history cannot be reconstructed.
SELECT public.cancel_notification_history_v2(NULL,d.id,LEAST(COALESCE(d.deleted_at,clock_timestamp()),clock_timestamp()))
 FROM public.student_documents d WHERE d.deleted_at IS NOT NULL OR d.upload_status='deleted';
-- Inactive legacy students with unknown erasure time abort preflight; never silently extend retention.

-- Safe operational projection; private recipient IDs/tokens never reach status consumers.
CREATE FUNCTION public.notification_outbox_status_v2(p_limit integer DEFAULT 50)
 RETURNS TABLE(id text,event_type text,delivery_status text,attempt_count integer,retry_cycle integer,
 cycle_attempt_count integer,review_revision integer,error_code text,created_at timestamptz,last_attempt_at timestamptz,
 next_retry_at timestamptz,delivered_at timestamptz,accepted_count bigint,required_count bigint)
 LANGUAGE sql SECURITY DEFINER SET search_path='' AS $$
 SELECT o.id,o.event_type,o.delivery_status,o.attempt_count,o.retry_cycle,o.cycle_attempt_count,o.review_revision,o.error_code,
 o.created_at,o.last_attempt_at,o.next_retry_at,o.delivered_at,
 (SELECT count(*) FROM public.notification_recipients r WHERE r.event_id=o.id AND r.state='accepted'),
 (SELECT count(*) FROM public.notification_recipients r WHERE r.event_id=o.id)
 FROM public.notification_outbox o ORDER BY o.created_at DESC,o.id LIMIT GREATEST(1,LEAST(COALESCE(p_limit,50),50))
$$;

-- Restrict every new relation and routine explicitly; do not alter unrelated default privileges.
DO $$ DECLARE r record; BEGIN
 FOR r IN SELECT tablename FROM pg_tables WHERE schemaname='public' AND tablename IN
 ('notification_recipient_registry','notification_recipients','notification_attempt_history','notification_requeue_requests',
 'notification_registration_keys','notification_cleanup_batches') LOOP
  EXECUTE format('ALTER TABLE public.%I OWNER TO postgres',r.tablename);
  EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY',r.tablename);
  EXECUTE format('REVOKE ALL ON public.%I FROM PUBLIC,anon,authenticated,service_role',r.tablename);
 END LOOP;
 FOR r IN SELECT p.oid::regprocedure AS signature,p.proname FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
 WHERE n.nspname='public' AND p.proname IN ('notification_history_immutable_v2','notification_recipient_identity_v2','notification_assert_admin_v2','notification_assert_lease_v2','claim_notification_outbox_v2','read_notification_recipients_v2','authorize_notification_recipient_v2','record_notification_recipient_outcome_v2','settle_notification_outbox_v2','requeue_notification_outbox_v2','review_notification_quarantine_v2','authorize_notification_quarantine_retry_v2','cancel_notification_history_v2','notification_parent_deletion_v2','purge_expired_notification_history_v2','notification_outbox_status_v2') LOOP
  EXECUTE format('ALTER FUNCTION %s OWNER TO postgres',r.signature);
  EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC,anon,authenticated,service_role',r.signature);
  IF r.proname IN ('claim_notification_outbox_v2','read_notification_recipients_v2','authorize_notification_recipient_v2',
   'record_notification_recipient_outcome_v2','settle_notification_outbox_v2','requeue_notification_outbox_v2',
   'review_notification_quarantine_v2','authorize_notification_quarantine_retry_v2','purge_expired_notification_history_v2','notification_outbox_status_v2') THEN
   EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role',r.signature);
  END IF;
 END LOOP;
END $$;
REVOKE ALL ON SEQUENCE public.notification_attempt_history_id_seq FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON public.notification_outbox FROM service_role;
-- No direct outbox access; status is projected through service-only RPC.
ALTER FUNCTION public.register_student_document_with_outbox(text,text,text,text,text,bigint,text,text) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.register_student_document_with_outbox(text,text,text,text,text,bigint,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.register_student_document_with_outbox(text,text,text,text,text,bigint,text,text) TO service_role;
REVOKE ALL ON FUNCTION public.claim_notification_outbox(integer),public.settle_notification_outbox(text,text,text,text,timestamptz),
 public.requeue_notification_outbox(text) FROM PUBLIC,anon,authenticated,service_role;
COMMIT;
