\set ON_ERROR_STOP on
BEGIN;
SET ROLE whispers_app;

-- The application's normal reads and writes must work as the runtime role.
SELECT count(*) FROM whispers_release;
INSERT INTO whispers_reports(id,workspace,code_hash,idempotency_key,payload_hash,body)
  VALUES (gen_random_uuid(),'ua',repeat('9',64),'app-role-smoke',repeat('8',64),'{"fictional":true}');
SELECT count(*) FROM whispers_reports;
SELECT whispers_expire_private();

-- The runtime role must not be able to change the schema.
DO $$
BEGIN
  BEGIN
    EXECUTE 'DROP TABLE public.whispers_reports';
    RAISE EXCEPTION 'runtime role dropped a table';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    EXECUTE 'CREATE TABLE public.app_role_should_not_exist (id int)';
    RAISE EXCEPTION 'runtime role created a table';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    EXECUTE 'ALTER TABLE public.whispers_reports ADD COLUMN app_role_should_not_exist int';
    RAISE EXCEPTION 'runtime role altered a table';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    EXECUTE 'DROP FUNCTION public.whispers_expire_private()';
    RAISE EXCEPTION 'runtime role dropped a function';
  EXCEPTION WHEN insufficient_privilege OR undefined_function THEN NULL;
  END;
END $$;

RESET ROLE;
ROLLBACK;
