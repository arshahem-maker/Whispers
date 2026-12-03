-- A private report may be extended at most once, matching the published help text
-- and the retention policy in docs/governance/privacy-notice-draft.md. The count uses
-- the append-only audit trail inside the row lock taken below, so concurrent
-- extensions cannot both pass.
CREATE INDEX IF NOT EXISTS whispers_audit_target_action_idx ON public.whispers_audit (target_id, action);

CREATE OR REPLACE FUNCTION public.whispers_extend_retention(p_id uuid, p_actor uuid, p_until timestamptz, p_reason text) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE r public.whispers_reports; BEGIN
 IF p_until IS NULL OR length(btrim(coalesce(p_reason,''))) < 1 OR length(p_reason) > 2000 OR p_until <= now() OR p_until > now() + interval '30 days' THEN RAISE EXCEPTION 'Provide an extension reason and next review within 30 days'; END IF;
 SELECT * INTO r FROM public.whispers_reports WHERE id=p_id FOR UPDATE;
 IF NOT FOUND OR NOT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=p_actor AND role='admin' AND active AND r.workspace=ANY(contexts)) THEN RAISE EXCEPTION 'Access required'; END IF;
 IF r.revoked_at IS NOT NULL OR r.expires_at <= now() OR r.removal_requested_at IS NOT NULL THEN RAISE EXCEPTION 'Report is not active'; END IF;
 IF EXISTS(SELECT 1 FROM public.whispers_audit WHERE target_id=r.id AND action='extend') THEN RAISE EXCEPTION 'Report has already been extended once'; END IF;
 UPDATE public.whispers_reports SET expires_at=p_until, version=version+1,
  body = body || jsonb_build_object('extension', jsonb_build_object('owner',p_actor,'reason',p_reason,'nextReview',p_until)) WHERE id=p_id;
 INSERT INTO public.whispers_audit(actor_id,action,workspace,target_id) VALUES(p_actor,'extend',r.workspace,r.id);
 RETURN true; END $$;
REVOKE ALL ON FUNCTION public.whispers_extend_retention(uuid,uuid,timestamptz,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.whispers_extend_retention(uuid,uuid,timestamptz,text) TO service_role;
