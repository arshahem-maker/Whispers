-- Revoked reports: revocation already scrubs the body to {fictional, removed} and
-- deletes the records. Delete the report row 12 months after revocation, but only
-- once its private media cleanup has finished (the queue row is removed by the job).
-- Reports that only have a removal request are never deleted here: their text and
-- photos remain until an administrator revokes them.
CREATE OR REPLACE FUNCTION public.whispers_cleanup_removed_reports() RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE
  deleted_count integer;
BEGIN
  DELETE FROM public.whispers_reports r
  WHERE r.revoked_at IS NOT NULL
    AND r.revoked_at < now() - interval '12 months'
    AND NOT EXISTS (SELECT 1 FROM public.whispers_media_cleanup m WHERE m.report_id = r.id);

  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END $$;

REVOKE ALL ON FUNCTION public.whispers_cleanup_removed_reports() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.whispers_cleanup_removed_reports() TO service_role;
