-- Staff audit log: keep 24 months, then delete. The extension rule in 0015 reads
-- 'extend' rows only for reports that are still active. An extension can reach at
-- most 30 days past its own date, so an audit row older than 24 months always belongs
-- to a report that has long expired and cannot be extended again.
CREATE OR REPLACE FUNCTION public.whispers_cleanup_audit_logs() RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE
  deleted_count integer;
BEGIN
  DELETE FROM public.whispers_audit
  WHERE at < now() - interval '24 months';

  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END $$;

REVOKE ALL ON FUNCTION public.whispers_cleanup_audit_logs() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.whispers_cleanup_audit_logs() TO service_role;
