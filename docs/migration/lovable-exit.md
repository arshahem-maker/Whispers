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

## 4. Decisions (owner, 1 Dec 2026)

1. **Freeze Lovable now.** Nothing is sent to the Lovable project. The GitHub
   connection still needs disconnecting in the Lovable UI (owner action).
2. **Voice reporting and interface translation must work on Neon.** This is a
   build, not a config change. AGENTS.md currently says both stay unavailable
   until Neon-compatible paths, review requirements and bounded cost controls
   exist, and it forbids depending on Lovable's AI gateway. Open decisions are
   listed in section 5.
3. **Responsible operator for data reconciliation:** the owner for now. Once
   organisations start working with Whispers, those organisations become the
   operators.
4. **Delete the Lovable project at the end.** Deletion is irreversible, so it
   waits until Phase 3 is complete and the archive in `docs/archive/lovable/`
   is merged.

## 5. Legacy database inventory (read-only, 1 Dec 2026)

Row counts from the Lovable Supabase project, taken before freezing or deleting it:

| Table | Rows | Note |
|---|---|---|
| `whispers_reports`, `whispers_records`, `whispers_updates` | 0 | No report content to migrate |
| `whispers_expert_*`, `whispers_media_cleanup`, `whispers_release_reviews` | 0 | Empty |
| `storage.objects` | 0 | No private photos to migrate |
| `whispers_audit` | 0 (was 11) | The 11 legacy test-era rows were deleted on 2 Dec 2026 after checking that nothing on Neon reads them |
| `user_roles` | 1 | Maps an identity; check before migrating |
| `whispers_staff_invitations` | 1 | Contains an email; check before migrating |
| `voice_request_limits` | 10 | Cost/rate records, not reports |
| `voice_service_controls` | 1 | Pause flag, not needed on Neon |
| `whispers_daily_ai_usage` | 6 | Cost records, not needed on Neon |
| `whispers_interface_translations` | 8 | Cache; can be rebuilt |
| `whispers_release`, `buckets` | 1 each | Configuration |

The database holds no report or photo content. Phase 3 is therefore small, but
the audit rows and the one staff invitation still need a reviewed decision.

## 6. Decisions for voice and translation on Neon (2 Dec 2026)

1. **AI providers:** Cloudflare Workers AI for transcription (Whisper; free
   allowance covers about 214 audio minutes a day; zero data retention) and Google
   Cloud Translation for interface translation (free up to 500,000 characters a
   month; covers all 24 priority languages). See
   [voice-translation-provider.md](voice-translation-provider.md) for the research
   and open checks.
2. **Spend caps:** none for now, to be added later. Only the owner can pause the
   service.
3. **Human review of machine translation:** not required. Output stays labelled
   as machine-translated and not reviewed by a native speaker.
4. **Voice upload:** no consent gating or moderation required before launch.
5. **AGENTS.md:** updated to match. Both features stay marked unavailable until
   they are built and verified.

## 7. Completion record (3 December 2026)

- **Lovable project deleted.** Its ID `845256d6-…` now returns `404 project_not_found`, and the workspace lists no project for "whispers". The owner also deleted the Lovable account and app.
- **Lovable database deleted with the project.** Before deletion, the 11 legacy audit rows were removed after checking that nothing on Neon reads them. The remaining staff invitation and `user_roles` row went with the project, at the owner's decision.
- **GitHub connection:** no longer applicable, since the project is gone.
- **Archive:** the two Lovable planning documents are kept in `docs/archive/lovable/`.
- **Supabase:** no longer running, since it belonged to the deleted Lovable project. Any Supabase project outside Lovable should be checked separately.

Lovable exit is complete. The remaining work is intake opening and the Google Cloud billing controls, recorded in section 8.

## 8. Remaining work

1. **Open real intake** (owner decision required; see the PR that withdrew the review requirements). Still needed before opening: the monitoring and response owner, the privacy notice and legal operator from the roadmap, and the explicit flag and switch.
2. **Google Cloud billing controls** for translation: a budget alert and an API quota limit, set in the Google Cloud console by the owner.
