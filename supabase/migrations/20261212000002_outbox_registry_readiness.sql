-- Additive bounded service-only registry projection. No phones, history writes or new public policies.
BEGIN;
SET LOCAL lock_timeout='5s';
SET LOCAL statement_timeout='30s';
CREATE FUNCTION public.notification_active_recipient_registry_v2()
RETURNS TABLE(recipient_id uuid,active boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT r.id,r.active FROM public.notification_recipient_registry r WHERE r.active ORDER BY r.id LIMIT 21
$$;
ALTER FUNCTION public.notification_active_recipient_registry_v2() OWNER TO postgres;
REVOKE ALL ON FUNCTION public.notification_active_recipient_registry_v2() FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.notification_active_recipient_registry_v2() TO service_role;
COMMIT;
