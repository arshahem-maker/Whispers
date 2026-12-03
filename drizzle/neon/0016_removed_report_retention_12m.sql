-- Removed and revoked reports: keep the record without text for 12 months, then delete
-- This function is called by the retention job to clean up old removed reports
CREATE OR REPLACE FUNCTION public.whispers_cleanup_removed_reports() RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE
  deleted_count integer;
BEGIN
  -- Delete removed/revoked reports older than 12 months
  DELETE FROM public.whispers_reports
  WHERE (revoked_at IS NOT NULL OR removal_requested_at IS NOT NULL)
    AND (revoked_at < now() - interval '12 months' OR removal_requested_at < now() - interval '12 months');

  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END $$;

REVOKE ALL ON FUNCTION public.whispers_cleanup_removed_reports() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.whispers_cleanup_removed_reports() TO service_role;
