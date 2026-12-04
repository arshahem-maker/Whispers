# Production intake: what is needed before real reporting opens

Status on 4 December 2026: **real public reporting is closed in production.** Nothing in this document has been done on production for intake. It lists the steps that would have to happen, in order, and who must approve each one.

## Current state (checked 4 December 2026)

- Production page `/report` says real reporting is closed (the UI build is demo-only in production: `PUBLIC_PRODUCTION_DEMO_ONLY` in `src/lib/whispers/public-demo.ts`).
- Production database: `whispers_release.live_intake = false`. Operator record aligned to "Arsh Ahmed, acting as an individual (natural person)".
- Production migrations applied through 0013. 0014 is staging-only by design. 0015, 0016 and 0017 are not applied to production.
- Production backend `whispersapi`: deployment #5 (25 Nov 2026). Its environment has no `WHISPERS_LIVE_INTAKE_ENABLED`, so the backend gate is closed.
- Staging: `live_intake = false` since 4 December; backend still deployment #12 (1 Dec).

## Steps, in order

1. **Publish the final privacy notice** with one operator identity. The draft is `docs/governance/privacy-notice-draft.md` and must not be published as is.
2. **Apply pending migrations to production** through `scripts/migrate-neon-production.mjs` only, after a dry run, with the production branch acknowledgement. Owner approval required.
3. **Redeploy the production backend** from `main` with the env file the owner provides. The env file must contain `WHISPERS_LIVE_INTAKE_ENABLED=false` for this step. Owner approval required. Neon deploys to a protected branch need an explicit flag.
4. **Replace the UI demo-only guard** with an explicit build flag, with tests, and deploy the Worker. Owner approval required.
5. **Turn the backend flag on** (`WHISPERS_LIVE_INTAKE_ENABLED=true`) in a new backend deployment. Owner approval required.
6. **Switch `live_intake` on** only after the owner types the confirmation phrase in chat. Owner approval required.
7. **Test one real submission end to end**: receipt, private code, removal. Keep `scripts/rollback-intake.mjs` ready.

## Kill switch

`node --env-file=<ignored env file> scripts/rollback-intake.mjs --target production --apply` switches `live_intake` off. It does not stop the single-account partner demo.
