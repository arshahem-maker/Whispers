# Lovable exit plan

Status: draft for review. Owner decisions are listed at the end; no step below
has been executed except the read-only reconciliation summarised in section 1.

## 1. Current state (read-only reconciliation, 1 Dec 2026)

- **GitHub `main`** is the Neon codebase and the migration target.
- **Lovable project** `845256d6-1e3e-43c5-8e6c-5090b086612b` (workspace
  "Arsh's Lovable", unpublished) is the legacy Supabase copy. Its latest commit
  `4d14db2` is not in GitHub history, so the two histories have diverged.
- **Lovable's connected-pilot code is already broken.** `pilot.server.ts` calls
  `whispers_reserve_pilot_quota`, `whispers_request_removal`,
  `whispers_set_staff_scope` and `whispers_extend_retention`. These exist only in
  `drizzle/proposed/0006_pilot_release_blockers.sql`, which Lovable never applied.
  Submit, open, message, upload, removal, staff scope and retention-extend fail.
- **33 files exist only in Lovable.** Most are Supabase or Lovable-specific code
  replaced on `main` by Neon equivalents. Two are planning documents with
  analysis not present on `main`:
  - `.lovable/plan/whispers-backend-dependency-inventory-read-only-review-2026-11-25.md`
  - `.lovable/plan.md`
- **Lovable's tree includes a tracked `.env`.** It was not read for this plan.
  Do not import it; remove it when the project is retired.
- Lovable still depends on `@supabase/supabase-js`, `@lovable.dev/cloud-auth-js`
  and `@ai-sdk/openai` (the Lovable AI gateway). None of these belong on Neon.

## 2. Principles (from AGENTS.md)

- Neon is the only active backend. Keep production and staging on Neon.
- Do not disable the Lovable Supabase service, or activate imported report rows,
  until source content, counts, private files, identity mapping and restore have
  been reconciled by a responsible operator.
- Never rewrite published history. Never put secrets in the repository.

## 3. Phases

### Phase 0: Freeze Lovable (owner action)
- Stop sending messages to the Lovable project so no new edits land.
- Confirm the GitHub connection in the Lovable project settings. Disconnect it
  once `main` is confirmed canonical, so a Lovable sync cannot overwrite Neon code.

### Phase 1: Preserve what only Lovable holds
- Copy the two `.lovable/plan*` documents into `docs/archive/lovable/`.
- Confirm `drizzle/proposed/0006_pilot_release_blockers.sql` is superseded by
  `drizzle/neon/0006_pilot_release_blockers.sql` on `main`, then archive it.
- Record the Lovable commit list for the audit trail (no history rewrite).
- Do not copy `.env` or any Lovable-only Supabase config.

### Phase 2: Confirm every backend dependency has a Neon replacement
Map each row of the Lovable dependency inventory to `main`:

| Area | Lovable dependency | Neon replacement on `main` | Verified |
|---|---|---|---|
| Auth and staff identity | Supabase Auth, `auth.uid()`, RLS | Neon Auth bearer tokens and server checks | to check |
| Staff invitations | `auth.users.email_confirmed_at` | Authenticated transactional invitation function (0009) | to check |
| Report intake, messages, removal | Service-role client plus plpgsql RPCs | `src/integrations/neon/`, migrations 0006–0008 | to check |
| Staff reads | RLS scoping | Explicit workspace filters in code, with tests | to check |
| Photos | Supabase Storage, private bucket | Neon Object Storage, bearer-authorised reads, no shareable URLs | to check |
| Retention | Lovable cron secret | `runNeonRetention`, shared-secret check, durable cleanup queue | to check |
| Voice | Lovable AI gateway, Supabase tables | Disabled in Neon mode (AGENTS.md) | decision needed |
| Interface translation | Lovable AI gateway, cache table | Unavailable on Neon (AGENTS.md) | decision needed |
| Public updates | Anonymous read via publishable key | Server-only read with no private fields | to check |

Each "to check" needs a test or a documented reason before Phase 4.

### Phase 3: Data reconciliation (operator-owned)
- Use the existing scripts `scripts/store-neon-legacy-snapshot.mjs`,
  `scripts/import-neon-legacy.mjs` and `scripts/copy-neon-legacy-photos.mjs`.
- Compare source row counts, private-file counts and identity mapping against
  the Lovable Supabase project.
- Rehearse a restore. Imported report rows stay inactive until a responsible
  operator signs off.

### Phase 4: Retire the Lovable project
Only after phases 0–3 are signed off:
- Remove the Lovable Supabase service, after the operator confirms nothing
  remaining depends on it.
- Archive or delete the Lovable project. Deletion is irreversible and needs
  explicit owner confirmation.

## 4. Owner decisions needed

1. Approve freezing Lovable now (Phase 0). This is your action in Lovable.
2. Are voice reporting and interface translation required on Neon? Both are
   currently disabled there, so exiting Lovable removes them unless they are
   ported later.
3. Who is the responsible operator for data reconciliation (Phase 3)?
4. Keep the Lovable project as a read-only archive, or delete it at the end?
