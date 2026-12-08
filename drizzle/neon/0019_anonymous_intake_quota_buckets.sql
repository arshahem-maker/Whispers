-- Public anonymous submissions reserve three quota buckets before inserting a
-- report. The original validator only allowed the signed-in pilot prefixes,
-- so every anonymous submission failed with "Invalid quota" before it could
-- be saved. Preserve the existing prefixes and allow only the two anonymous
-- namespaces used by neon-citizen.server.ts.
CREATE OR REPLACE FUNCTION public.whispers_reserve_pilot_quota(
  p_bucket text,
  p_limit integer,
  p_window_seconds integer
) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE n integer;
BEGIN
  IF p_limit < 1 OR p_window_seconds < 1
    OR p_bucket !~ '^(intake|receipt|message|removal|upload|anon|anon-ip):' THEN
    RAISE EXCEPTION 'Invalid quota';
  END IF;

  INSERT INTO public.whispers_pilot_limits(bucket, requests)
  VALUES (p_bucket, 1)
  ON CONFLICT (bucket) DO UPDATE SET
    requests = CASE
      WHEN whispers_pilot_limits.started_at < now() - make_interval(secs => p_window_seconds) THEN 1
      ELSE whispers_pilot_limits.requests + 1
    END,
    started_at = CASE
      WHEN whispers_pilot_limits.started_at < now() - make_interval(secs => p_window_seconds) THEN now()
      ELSE whispers_pilot_limits.started_at
    END
  RETURNING requests INTO n;
  RETURN n <= p_limit;
END $$;
