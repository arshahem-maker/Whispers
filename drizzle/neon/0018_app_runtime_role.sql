-- Runtime role for the Whispers backend.
--
-- The backend connects as whispers_app rather than the database owner. The role
-- cannot bypass row-level security, cannot create objects in public, and cannot
-- alter or drop tables or functions. It gets exactly the reads and writes the
-- application already makes.
--
-- Every table with row-level security gets an explicit permissive policy for this
-- role, so application behaviour is unchanged. The policies that gate reviewer and
-- expert access still apply to the signed-in database roles.
--
-- The role is created NOLOGIN here. A login and password are set outside migrations.
--
-- Migrations that add tables must also add a policy for whispers_app if the table
-- has row-level security. Default privileges below cover grants automatically.

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'whispers_app') THEN
    CREATE ROLE whispers_app NOLOGIN NOBYPASSRLS NOINHERIT;
  END IF;
END $$;

GRANT USAGE ON SCHEMA public TO whispers_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO whispers_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO whispers_app;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO whispers_app;

ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO whispers_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO whispers_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT EXECUTE ON FUNCTIONS TO whispers_app;

-- Accounts used by sign-in and staff invitations.
GRANT USAGE ON SCHEMA auth TO whispers_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON auth.users TO whispers_app;

DO $$
BEGIN
  IF to_regclass('neon_auth."user"') IS NOT NULL THEN
    EXECUTE 'GRANT USAGE ON SCHEMA neon_auth TO whispers_app';
    EXECUTE 'GRANT SELECT ON neon_auth."user" TO whispers_app';
  END IF;
END $$;

-- Explicit permissive policy on every row-level-security table in these schemas.
DO $$
DECLARE t record;
BEGIN
  FOR t IN
    SELECT schemaname, tablename
    FROM pg_tables
    WHERE schemaname IN ('public', 'auth') AND rowsecurity
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM pg_policies
      WHERE schemaname = t.schemaname AND tablename = t.tablename AND policyname = 'whispers_app_access'
    ) THEN
      EXECUTE format(
        'CREATE POLICY whispers_app_access ON %I.%I FOR ALL TO whispers_app USING (true) WITH CHECK (true)',
        t.schemaname, t.tablename
      );
    END IF;
  END LOOP;
END $$;
