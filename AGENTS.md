<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This repository was once connected to Lovable. The Lovable project was deleted on
> 2 December 2026 (see docs/migration/lovable-exit.md). Avoid rewriting published git
> history: force pushing, or rebasing/amending/squashing commits that are already
> pushed, rewrites the record the project depends on.

## External services and data

The active backend is Neon. The Lovable project and its Supabase database were
deleted on 2 December 2026; do not recreate them or treat them as a backend.

- **Neon schema.** `drizzle/neon/` contains Neon-specific migrations. The ordered
  runner also applies the shared baseline SQL in `drizzle/migrations/0000`–`0005`;
  use `scripts/migrate-neon.mjs` rather than applying any migration manually.
  Never run migrations against `production` during routine development; verify
  the isolated staging project and branch first.
- **Runtime role.** The backend connects as `whispers_app` (no bypass of row-level
  security, no DDL). A migration that adds a table with row-level security must also
  add a `whispers_app_access` permissive policy for `whispers_app`. Grants on new
  tables and functions are default privileges and need no extra step. See migration 0018.
- **Legacy services.** None remain. Production and staging run on Neon only.
  Imported legacy data, if ever restored, must be reconciled by a responsible
  operator before any report row is activated.
- **AI services.** Neon-mode features must not depend on Lovable's AI gateway.
  Translation and voice are not yet available on Neon. Once implemented and
  verified, interface translation uses Google Cloud Translation, and transcription
  uses Cloudflare Workers AI `@cf/openai/whisper-large-v3-turbo` (zero data
  retention, not used for training). Voice is offered only in the languages
  Whisper supports; the others are text-only. Human review of machine translation
  is not required. Spend caps are deferred; until they are added, only the owner
  may pause these services. Keep all credentials server-only and out of Git. See
  `docs/migration/voice-translation-provider.md`.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **Secrets.** Keep all credentials in the relevant service's secret store or
  ignored local environment files. Never put secret values in the repository.
<!-- LOVABLE:END -->

## Whispers architecture
- Demo data goes through `src/lib/whispers/store.ts`; connected fictional-pilot data goes through the Neon server operations in `src/lib/whispers/neon-citizen.server.ts` and `src/integrations/neon/`. Every operation authorises from verified Neon Auth identity and trusted staff records, never UI state.
- Private codes are generated client-side (CSPRNG, 160 bits) and only their SHA-256 hash is stored; never put codes or report content in URLs, storage or logs.
- Citizen strings go through `t()`; other app-owned interface phrases use `tr()` with a bundled static allowlist. Translate only this allowlist server-side, never submitted reports, messages, private codes or form values; label machine output unreviewed and keep English available.
- Main citizen submission may use the local fictional demo or the separately gated connected path. Staging currently permits a narrow real-information partner demonstration for exactly one allowlisted account; it is private, unmonitored, and not a response service. Never serialise or trust a browser store snapshot as server authority.
- Real intake is closed by a server-side gate in `src/integrations/neon/live-intake.server.ts`. It opens only when the server enable flag `WHISPERS_LIVE_INTAKE_ENABLED` is `true` and an administrator switches intake on. Operator details and review records are optional and do not gate intake (owner decision, 3 December 2026; see `roadmap.md`). Do not set the flag or switch intake on without the owner's explicit instruction.
- Atomic database transitions enforce photo quotas, report revocation and publication eligibility; retry private media deletion through a durable cleanup queue so storage failures cannot restore access.
- Voice reporting remains disabled in Neon mode. Do not imply it works on the active deployment until its upload and transcription path has been ported and verified. Voice upload does not require consent gating or moderation before launch. Only the owner may pause voice reporting.
- Staff invitations grant only reviewer/expert access for their selected workspace after a verified-email match in an authenticated transactional function; sharing a generic sign-in link is not an access credential.
- Private pilot photo reads use Neon Auth bearer tokens and a server-side workspace/report permission check before fetching from private Neon Object Storage. Revoke temporary object URLs on close/unmount; never issue shareable photo URLs.
