-- Staff audit log: keep for 24 months, then delete
-- This function is called by the retention job to clean up old audit records
CREATE OR REPLACE FUNCTION public.whispers_cleanup_audit_logs() RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE
  deleted_count integer;
BEGIN
  -- Delete audit log entries older than 24 months
  DELETE FROM public.whispers_audit
  WHERE at < now() - interval '24 months';

  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END $$;

REVOKE ALL ON FUNCTION public.whispers_cleanup_audit_logs() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.whispers_cleanup_audit_logs() TO service_role;
