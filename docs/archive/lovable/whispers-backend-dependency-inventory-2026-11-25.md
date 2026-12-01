# Whispers: backend dependency inventory (read-only review)

Archived from the Lovable project `.lovable/plan/whispers-backend-dependency-inventory-read-only-review-2026-11-25.md` at commit `4d14db2`. Historical record only; the Neon branch on `main` supersedes it.

Scope: only what this Lovable project contains now. No Neon/staging code exists here: no Neon client, no alternative auth, no non-Supabase storage. Anything on the GitHub staging branch is unverified from here and must be checked against this list before merging.

## Cross-cutting finding (fix first)
`src/lib/whispers/pilot.server.ts` already calls `whispers_reserve_pilot_quota`, `whispers_request_removal`, `whispers_set_staff_scope` and `whispers_extend_retention`. These exist only in `drizzle/proposed/0006_pilot_release_blockers.sql`, which is not applied. **Connected-pilot submit, open, message, upload, removal, staff scope and retention-extend currently fail.** Any migration must carry 0006's semantics. Smallest step: decide whether 0006 lands on Lovable first or only in the Neon schema, then port it once.

## Prioritized inventory

| # | Area | Files | Current behaviour | Risk at cutover | Smallest safe next step |
|---|---|---|---|---|---|
| 1 | Auth / staff identity | `src/integrations/lovable/index.ts`, `src/routes/review.sign-in.tsx`, `src/routes/__root.tsx` (onAuthStateChange), `src/start.ts` (attachSupabaseAuth), `src/integrations/supabase/auth-middleware.ts` | Google/Lovable OAuth sets a Supabase session; bearer JWT checked by `requireSupabaseAuth`; `auth.uid()` drives every RLS policy and SECURITY DEFINER function | Highest. All authorisation is `auth.uid()` + RLS. A new DB without the same identity loses every policy silently; user IDs in `user_roles`, invitations, audit and updates will not match a new provider | Write an auth adapter interface (`getActor(): {userId, verifiedEmail}`) used by all server functions; keep Supabase as the only implementation until the new provider is chosen |
| 2 | Staff invitations / roles | `pilot.functions.ts` (`whispers_accept_staff_invitations` RPC), `pilot.server.ts` lines ~130-161, migration 0004 | Reads `auth.users.email_confirmed_at`; role rows in `user_roles` with `contexts[]` | Verified-email check depends on Supabase `auth.users`; porting without it lets any matching email claim access | Move the verified email into the actor passed to a plain SQL function parameter, with a test asserting unverified emails are refused |
| 3 | Report intake, receipts, messages, removal | `pilot.server.ts` (submit/open/message/removal), migrations 0001, 0003, proposed 0006 | Service-role client bypasses RLS; atomicity lives in plpgsql (`whispers_update_report`, revoke, quotas) | Moving to app-side queries would lose atomic guards; service-role equivalence means no RLS safety net | Port functions verbatim as SQL; keep the same RPC names behind a thin `db.rpc` adapter so `pilot.server.ts` is unchanged |
| 4 | Staff reads (RLS-dependent) | `pilot.server.ts` `readPilot` (uses user-scoped `client`), `translate.functions.ts` line 72 admin check | Scope filtering is done by RLS, not by code | On a DB without RLS/`auth.uid()` this returns every workspace's reports | Add explicit `.in("workspace", scopes)` filters in code before cutover (defence in depth), with a test per role |
| 5 | Photos / Storage | `pilot.server.ts` upload (~96-107), `PrivatePilotPhoto.tsx` (browser download under Storage RLS), bucket `whispers-private` | Private bucket; previews authorised by Storage RLS per user | Neon has no object storage; a replacement must not use shareable signed URLs (project rule) | Replace the browser download with an authenticated server function that streams bytes after a workspace check; storage backend stays swappable |
| 6 | Retention / cleanup | `src/lib/whispers/retention.server.ts`, `src/routes/api/public/retention.ts`, `src/integrations/supabase/cron-auth.ts` | Cron hits route with Lovable cron secret; calls `whispers_expire_private` and the media cleanup queue | Cron auth and schedule are Lovable-managed; missed runs mean expired private data persists | Replace `authenticateCronRequest` with a shared-secret check you control; keep the scheduler running on both systems during overlap (job is idempotent) |
| 7 | Voice | `src/routes/api/public/voice.ts`, `voice-challenge.ts`, `src/lib/whispers/ai/voice.server.ts` | Rate-limit RPC `reserve_voice_request`, pause flag in `voice_service_controls`; challenge HMAC keyed off `LOVABLE_API_KEY`; AI via Lovable gateway | Changing the key rotates all challenges (harmless, 5 min); losing the pause table removes the cost brake | Port the two tables + RPC; give the challenge its own secret instead of reusing the AI key |
| 8 | Interface translation | `src/lib/whispers/translate.functions.ts`, migration 0005 | Cache table, claim RPC, daily cap RPC, Lovable AI gateway; admin check via `user_roles` | Lowest data risk (no private content). Cache is keyed by a catalog hash that is already stale for Swahili | Port the table and two RPCs; cache can be rebuilt, so no data copy needed |
| 9 | Public updates | `pilot.functions.ts` `pilotPublicUpdates` | Anonymous read of `whispers_public_updates` with the publishable key | Needs a read-only view with no private fields | Recreate as a view on the new DB; anonymous access through the server only |

Not backend-dependent: local demo store (`store.ts`), private-code generation/hashing, demo data.

## Cutover risks summary
- Identity is the root dependency; everything else follows it.
- Service-role usage means the new DB must enforce workspace scope in functions, not rely on RLS.
- Private photos and expired-data deletion must not lapse during overlap.
- Live report data must not be copied until real intake is approved (currently fictional only).

## Recommended first implementation step
Resolve the unapplied 0006 mismatch, then add the auth/actor adapter (item 1) with tests. No schema or data change is needed for the adapter.

## Not verified
- Contents of the GitHub staging branch (not reachable from this review without fetching).
- Exact definition of `whispers_public_updates` and Storage policies (not in the listed tables).
