# Production intake: what is needed before real reporting opens

Status on 4 December 2026: **real public reporting is closed in production.** Nothing in this document has been done on production for intake. It lists the steps that would have to happen, in order, and who must approve each one.

## Current state (checked 4 December 2026)

- Production page `/report` says real reporting is closed (the UI build is demo-only in production: `PUBLIC_PRODUCTION_DEMO_ONLY` in `src/lib/whispers/public-demo.ts`).
- Production database: `whispers_release.live_intake = false`. Operator record aligned to "Arsh Ahmed, acting as an individual (natural person)".
- Production migrations applied through 0017 (0015 to 0017 applied on 4 December 2026 through the runner). 0014 is staging-only by design.
- Production backend `whispersapi`: deployment #6 (4 Dec 2026), running current main. `WHISPERS_LIVE_INTAKE_ENABLED` is false.
- Staging: `live_intake = false` since 4 December; backend still deployment #12 (1 Dec).

## Steps, in order

1. ~~Publish the final privacy notice~~ done on 4 December 2026 at /privacy. Still open: the owner signs off the legitimate-interest assessment (`docs/governance/legitimate-interest-assessment.md`, currently marked DRAFT).
2. ~~Apply pending migrations to production~~ done on 4 December 2026 (0015 to 0017). Intake is still closed.
3. ~~Redeploy the production backend~~ done on 4 December 2026 (deployment #6, from main, intake flag false, backend secret rotated).
4. **Replace the UI demo-only guard** with an explicit build flag, with tests, and deploy the Worker. Owner approval required.
5. **Turn the backend flag on** (`WHISPERS_LIVE_INTAKE_ENABLED=true`) in a new backend deployment. Owner approval required.
6. **Switch `live_intake` on** only after the owner types the confirmation phrase in chat. Owner approval required.
7. **Test one real submission end to end**: receipt, private code, removal. Keep `scripts/rollback-intake.mjs` ready.

## Kill switch

`node --env-file=<ignored env file> scripts/rollback-intake.mjs --target production --apply` switches `live_intake` off. It does not stop the single-account partner demo.
