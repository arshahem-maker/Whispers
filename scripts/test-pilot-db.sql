\set ON_ERROR_STOP on
BEGIN;
INSERT INTO auth.users (id, email) VALUES
 ('00000000-0000-4000-8000-000000000001','admin@example.test'),
 ('00000000-0000-4000-8000-000000000002','reviewer@example.test'),
 ('00000000-0000-4000-8000-000000000003','inactive@example.test');
INSERT INTO user_roles (user_id, role, contexts, active) VALUES
 ('00000000-0000-4000-8000-000000000001','admin',ARRAY['ua'],true),
 ('00000000-0000-4000-8000-000000000002','reviewer',ARRAY['td'],true),
 ('00000000-0000-4000-8000-000000000003','reviewer',ARRAY['td'],false);
INSERT INTO whispers_reports(id,workspace,code_hash,idempotency_key,payload_hash,body)
 VALUES ('00000000-0000-4000-8000-000000000004','ua',repeat('a',64),'fictional-db-test',repeat('b',64),'{"fictional":true,"publicSummaryPermission":true,"sensitivity":"standard"}');

DO $$
DECLARE actor uuid := '00000000-0000-4000-8000-000000000001';
        reviewer uuid := '00000000-0000-4000-8000-000000000002';
        inactive uuid := '00000000-0000-4000-8000-000000000003';
        update_id uuid;
        report_id uuid := '00000000-0000-4000-8000-000000000004';
BEGIN
 IF NOT whispers_reserve_pilot_quota('upload:test',1,3600)
    OR whispers_reserve_pilot_quota('upload:test',1,3600)
    OR NOT whispers_reserve_pilot_quota('receipt:test',1,3600)
    OR EXISTS (SELECT 1 FROM voice_request_limits) THEN
   RAISE EXCEPTION 'Pilot quotas are not isolated';
 END IF;
 IF whispers_set_staff_scope(actor,reviewer,'reviewer',ARRAY['ua'],true) <> ARRAY['td','ua']
    OR whispers_set_staff_scope(actor,reviewer,'reviewer',ARRAY['ua'],false) <> ARRAY['td'] THEN
   RAISE EXCEPTION 'Scoped change did not preserve the other workspace';
 END IF;
 IF whispers_set_staff_scope(actor,inactive,'reviewer',ARRAY['ua'],true) <> ARRAY['ua'] THEN
   RAISE EXCEPTION 'Unrelated inactive access was restored';
 END IF;
 PERFORM whispers_set_staff_scope(actor, reviewer, 'reviewer', ARRAY['ua'], true);
 PERFORM whispers_set_staff_scope(actor, inactive, 'expert', ARRAY['ua'], true);
 DECLARE first_request uuid; BEGIN
   first_request := whispers_create_expert_request(report_id, reviewer, '{"claim":"Fictional claim"}');
   IF first_request <> whispers_create_expert_request(report_id, reviewer, '{"claim":"Fictional claim"}')
      OR (SELECT count(*) FROM whispers_expert_assignments WHERE request_id=first_request) <> 1 THEN
     RAISE EXCEPTION 'Expert request or assignment was duplicated or lost';
   END IF;
   IF NOT whispers_resolve_expert_request(first_request, inactive, 'expert_response', 'Fictional assessment', 'consistent') THEN
     RAISE EXCEPTION 'Assigned expert could not respond';
   END IF;
   IF NOT whispers_resolve_expert_request(first_request, reviewer, 'interpret', 'Fictional interpretation', NULL) THEN
     RAISE EXCEPTION 'Reviewer could not close request';
   END IF;
   IF NOT whispers_resolve_expert_request(first_request, inactive, 'expert_response', 'Fictional assessment', 'consistent')
      OR whispers_resolve_expert_request(first_request, inactive, 'expert_response', 'Changed assessment', 'conflicting')
      OR (SELECT count(*) FROM whispers_audit WHERE action='expert_response' AND target_id=first_request) <> 1 THEN
     RAISE EXCEPTION 'Closed request mishandled an expert response or retry';
   END IF;
 END;
 BEGIN
   PERFORM whispers_set_staff_scope(actor,reviewer,'reviewer',ARRAY['td'],false);
   RAISE EXCEPTION 'Expected an out-of-scope change to fail';
 EXCEPTION WHEN raise_exception THEN
   IF SQLERRM <> 'Select an authorised workspace' THEN RAISE; END IF;
 END;
 PERFORM whispers_set_staff_scope(actor, inactive, 'publisher', ARRAY['ua'], true);
 INSERT INTO whispers_updates(workspace, source_report_ids, body, author_id)
   VALUES('ua', ARRAY[report_id], '{"title":"Fictional update"}', reviewer) RETURNING id INTO update_id;
 PERFORM whispers_publication_transition(update_id, reviewer, 'submit_update');
 PERFORM whispers_publication_transition(update_id, inactive, 'disclosure');
 PERFORM whispers_publication_transition(update_id, inactive, 'approve');
 PERFORM whispers_publication_transition(update_id, inactive, 'publish');
 IF NOT EXISTS (SELECT 1 FROM whispers_public_updates WHERE id=update_id AND NOT withdrawn) THEN
   RAISE EXCEPTION 'Approved fictional update was not visible';
 END IF;
 IF NOT whispers_extend_retention(report_id,actor,now()+interval '5 days','Fictional test') THEN
   RAISE EXCEPTION 'First retention extension was not recorded';
 END IF;
 BEGIN
   PERFORM whispers_extend_retention(report_id,actor,now()+interval '10 days','Second extension');
   RAISE EXCEPTION 'Expected a second extension to be refused';
 EXCEPTION WHEN raise_exception THEN
   IF SQLERRM <> 'Report has already been extended once' THEN RAISE; END IF;
 END;
 IF NOT whispers_request_removal(report_id) OR NOT whispers_request_removal(report_id) THEN
   RAISE EXCEPTION 'Retention or removal did not record the expected outcome';
 END IF;
 IF (SELECT count(*) FROM whispers_audit WHERE action='removal_requested' AND target_id=report_id) <> 1 THEN
   RAISE EXCEPTION 'Removal was audited more than once';
 END IF;
 BEGIN
   PERFORM whispers_extend_retention(report_id,actor,now()+interval '5 days','Fictional test');
   RAISE EXCEPTION 'Expected a pending removal to block extension';
 EXCEPTION WHEN raise_exception THEN
   IF SQLERRM <> 'Report is not active' THEN RAISE; END IF;
 END;
 IF NOT whispers_revoke_private(report_id) OR whispers_request_removal(report_id) THEN
   RAISE EXCEPTION 'Revoked report remained actionable';
 END IF;
 IF NOT EXISTS (SELECT 1 FROM whispers_public_updates WHERE id=update_id AND withdrawn AND summary IS NULL)
    OR EXISTS (SELECT 1 FROM whispers_expert_requests WHERE report_id=ANY(report_ids)) THEN
   RAISE EXCEPTION 'Revocation did not scrub derived records';
 END IF;

 -- Test retention cleanup functions
 DECLARE old_report_id uuid; cleanup_count integer;
 BEGIN
   -- Insert a report and mark it as revoked 13 months ago (should be deleted)
   old_report_id := gen_random_uuid();
   INSERT INTO whispers_reports(id,workspace,code_hash,idempotency_key,payload_hash,body,revoked_at)
     VALUES (old_report_id,'ua',repeat('c',64),'old-report-test',repeat('d',64),'{"fictional":true}', now() - interval '13 months');

   -- Insert an audit log entry 25 months ago (should be deleted)
   INSERT INTO whispers_audit(actor_id,action,workspace,target_id,at)
     VALUES (actor,'extend','ua',old_report_id, now() - interval '25 months');

   -- Verify entries exist before cleanup
   IF NOT EXISTS(SELECT 1 FROM whispers_reports WHERE id=old_report_id AND revoked_at IS NOT NULL)
      OR NOT EXISTS(SELECT 1 FROM whispers_audit WHERE at < now() - interval '24 months') THEN
     RAISE EXCEPTION 'Failed to insert old records for cleanup test';
   END IF;

   -- Run cleanup functions
   cleanup_count := whispers_cleanup_removed_reports();
   IF cleanup_count < 1 THEN
     RAISE EXCEPTION 'whispers_cleanup_removed_reports did not delete old revoked reports';
   END IF;

   cleanup_count := whispers_cleanup_audit_logs();
   IF cleanup_count < 1 THEN
     RAISE EXCEPTION 'whispers_cleanup_audit_logs did not delete old audit entries';
   END IF;

   -- Verify old entries were deleted
   IF EXISTS(SELECT 1 FROM whispers_reports WHERE id=old_report_id)
      OR EXISTS(SELECT 1 FROM whispers_audit WHERE at < now() - interval '24 months') THEN
     RAISE EXCEPTION 'Cleanup functions did not delete old records';
   END IF;
 END;

 -- 12-month and 24-month retention cases that must be kept
 DECLARE kept_pending uuid; kept_request uuid; kept_recent uuid;
 BEGIN
   kept_pending := gen_random_uuid();
   INSERT INTO whispers_reports(id,workspace,code_hash,idempotency_key,payload_hash,body,revoked_at)
     VALUES (kept_pending,'ua',repeat('e',64),'pending-cleanup-test',repeat('f',64),'{"fictional":true}', now() - interval '13 months');
   INSERT INTO whispers_media_cleanup(report_id) VALUES (kept_pending);

   kept_request := gen_random_uuid();
   INSERT INTO whispers_reports(id,workspace,code_hash,idempotency_key,payload_hash,body,removal_requested_at)
     VALUES (kept_request,'ua',repeat('1',64),'request-only-test',repeat('3',64),'{"fictional":true}', now() - interval '13 months');

   kept_recent := gen_random_uuid();
   INSERT INTO whispers_reports(id,workspace,code_hash,idempotency_key,payload_hash,body,revoked_at)
     VALUES (kept_recent,'ua',repeat('2',64),'recent-revoke-test',repeat('4',64),'{"fictional":true}', now() - interval '1 month');
   INSERT INTO whispers_audit(actor_id,action,workspace,target_id,at)
     VALUES (actor,'extend','ua',kept_recent, now() - interval '1 month');

   PERFORM whispers_cleanup_removed_reports();
   PERFORM whispers_cleanup_audit_logs();

   IF NOT EXISTS(SELECT 1 FROM whispers_reports WHERE id=kept_pending)
      OR NOT EXISTS(SELECT 1 FROM whispers_reports WHERE id=kept_request)
      OR NOT EXISTS(SELECT 1 FROM whispers_reports WHERE id=kept_recent)
      OR NOT EXISTS(SELECT 1 FROM whispers_audit WHERE target_id=kept_recent) THEN
     RAISE EXCEPTION 'Retention deleted a report or audit row it should keep';
   END IF;
 END;
END $$;
ROLLBACK;
