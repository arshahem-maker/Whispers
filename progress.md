# Whispers project progress and current-state record

**Last reviewed:** 9 December 2026
**Repository:** [`arshahem-maker/Whispers`](https://github.com/arshahem-maker/Whispers)  
**Purpose:** One detailed, dated account of the maintained source, deployed experiences, work completed, evidence, known limits, and deliberately deferred work.  
**Source of truth:** The GitHub repository and the deployment records listed below. Old dated paragraphs in other documents are historical snapshots; when they conflict with this file's current-state section, use the newer snapshot and verify the live deployment before acting.

## 1. Executive summary

**Reviewed 9 December 2026.** GitHub `main` is synchronized with `origin/main` and clean. The production site accepts anonymous submissions and its Neon release row has `live_intake = true`. Initially, production submissions failed because the quota function rejected the `anon:` and `anon-ip:` bucket names used by anonymous intake. Migration `0019_anonymous_intake_quota_buckets.sql` was applied through the guarded migration runner to staging and production. On staging, a transaction test accepted the two anonymous prefixes and the pre-existing `intake:` prefix, then rolled back.

After the production migration, one truthful software-verification report was submitted. It explicitly states that no humanitarian incident is being reported and no assistance or emergency response is requested. The production receipt confirmed acceptance, and the private-code lookup displayed the saved report. The private code was supplied to the owner in chat and is not recorded in this public repository. No sensitive details, location, or attachments were included.

Production submissions are stored in Neon and available to authorized reviewers. Contributors receive a private code to check their report. Staff review reports when available. They are not automatically published, no response is guaranteed, and Whispers is not an emergency response service. Unauthenticated access to the reviewer API returns `401`. After the final 8 December deployment, the previously stored software-verification report was retrieved again from `/check` with its private code and showed status “Received”; no second report was submitted.

The owner demo remains browser-only and uses fictional information. Dedicated staging is a separate Worker. Its `/neon-demo` endpoint stores one of three fixed fictional scenarios in a staging table with a 24-hour expiry. The staging `live_intake` switch was temporarily enabled for diagnosis and restored to `false`; its public write still failed because the staging backend's server-side enable flag is closed. No staging report row was created by that attempt. The November preview hostname is stale and returns 404; use `whispers-neon-pilot-staging.whispers-by-arsh.workers.dev`.

Before the 9 December sitemap deployment, Cloudflare production Worker `7abc13b3-1f81-4dae-a7a8-eaee3c49d2dc` served 100% of traffic after the 8 December redeploy. See the deployment ledger below for the newer release. Production Neon Function `whispersapi` is at deployment #16. PR #113 merged the copy, missing-release fail-closed, quota transaction rollback, migration, and dependency-audit fixes. PR #114 made the production intake build flag explicit and added a deploy-time check to prevent a closed-mode build. PR #115 clarified the production and staging paths, PR #116 recorded the deployment, and PR #117 consolidated five Dependabot updates while retaining the fixed minimatch version. All five older Dependabot PRs were closed as superseded. GitHub has no open PRs or issues. The form now explains that the adjacent fictional Neon storage test writes only to staging, while production reports go to production Neon for authorized review.

The dated sections below preserve historical evidence. When a historical statement conflicts with this 9 December snapshot, use the snapshot and verify the live environment before acting.

On 9 December, the existing production verification report was retrieved again and still showed “Received”; no second production report was created. A predefined fictional scenario was saved through the isolated staging test and is set to expire after 24 hours. The public sitemap endpoint now responds successfully while the workers.dev no-index policy remains active. Voice is still disabled: the public API routes return 503 and no recording/upload/transcription path or Workers AI binding is deployed. See the roadmap and `docs/migration/voice-translation-provider.md` for current status and the implementation checklist.

## Corrections — 4 December 2026

These records were wrong or overstated and have been corrected:

- **"Production intake opened" (commit eedde60 and PRODUCTION_INTAKE_OPENED.md) was false.** The live-intake switch was turned on in the staging database at 21:56 Milan time on 3 December. Production was not changed. The document is deleted; the commit message stays in history.
- **Migration 0015 was applied to staging by hand** on 3 December. On 4 December the runner verified its ledger row, and 0016 and 0017 were applied through the runner.
- **The 3 December audit entry overstated the work.** The vitest path change was cosmetic. The database pool and prepare change was reverted on 4 December without measurement evidence. Error logging was never connected to an error tracker.
- **The two production cron schedules did nothing.** They were removed by deploying Worker version 4e1bc76d on 4 December; the schedules API now returns an empty list.
- **The load test had never run successfully** before 4 December. The first run is recorded in docs/load-testing.md.
- **Sentry was not installed until 4 December.** It is now installed with two projects under zeta-ax (whispers-backend, production; whispers-backend-staging) and an email alert on each. The backends were redeployed from main on 4 December so they use the shared sender.
- **Ten commits reached main without a pull request** after PR #70 (7a75983, f3accbb, eedde60, a7c24e1, e5acf4a, 23944b6, 98280e1, 32b71d4, c73adb8, 767276a). From 4 December a GitHub ruleset requires a pull request and the "checks" status for main.
- **The earlier check-wait loop could not see results** (it compared the wrong field), so its "all checks passed" message was not a real check.
- **Operator identity** in the production record is now "Arsh Ahmed, acting as an individual (natural person)", matching governance.
- **Neon branch protection for production could not be enabled.** The plan allows no protected branches (the account has two projects and neither has one), so the limit is the plan, not a key restriction. No spend was made or needed.
- **The backend secret was rotated twice on 4 December** (second time to add Sentry). Both backends and the Worker use the current value; the earlier env files were deleted after each deploy. The staging partner-demo tester was removed by the first redeploy and restored by the second, to the only staging Neon Auth user (the owner account).
- **The staging preview was rebuilt on 4 December** with the staging Neon Auth URL, so it now serves /privacy.
- **AGENTS.md was corrected on 4 December** (owner-authorised): the Lovable project is deleted, and the legacy-service bullet no longer says it remains.
- **Worker error reporting to Sentry: confirmed live (5 December).** The live test found the cause: the Worker's fetch context is not passed to the server module (the lazy service wrapper passes only the request), so the send was never registered with waitUntil and was dropped when the response returned. The reporter now registers the send on the request's waitUntil. The confirmed event is WHISPERS-BACKEND-2 (logger whispers-worker, operation worker_fetch, level error) in project whispers-backend. The self-test route and secret are removed; production is on Worker 9b43351a. Earlier attempts (4 December) are superseded.
- **Worker error reporting to Sentry was tested live (4 December).** A temporary self-test route, enabled for one request by a secret, made the production Worker throw inside its error path. The Worker returned the error page and ran the reporter. Sentry accepted the envelope (no rejection was logged). The Sentry lookup tools in this session could not read the new issue back, so confirm "Whispers Worker self-test (safe to ignore)" in the Sentry dashboard, project whispers-backend. The test route and its secret were removed afterwards. Two fixes came out of the test: the reporter now runs under ctx.waitUntil, and send failures and parse or setup errors are logged.
- **Final state of open items (4 December).** Production Worker 8f33ed21; separate staging Worker e3651d87 (https://whispers-neon-pilot-staging.whispers-by-arsh.workers.dev), deployed by `npm run deploy:staging`. Staging storage credential rotated: the printed credential was revoked and replaced on the staging Worker only. The old staging preview hostname (staging-neon-whispers-neon-pilot) cannot be retired: Cloudflare pins preview URLs to their version, and it still runs the old production-secret build. Nothing current links to it. Worker error reporting to Sentry is covered by unit tests of the shared sender; a live Worker error has not been triggered. Production branch protection remains unavailable on the current Neon plan; the runtime role and the GitHub ruleset are the controls in place.
- **Staging is now a separate Worker (4 December).** The staging preview shared the production Worker's secrets, so it forwarded to production and its review step failed. A new Worker, whispers-neon-pilot-staging (https://whispers-neon-pilot-staging.whispers-by-arsh.workers.dev), has its own secrets and points only at the staging backend, storage (a staging storage credential), and Neon Auth. Its review step works. The old staging preview URL (staging-neon-whispers-neon-pilot) is still served by the production Worker script and shares production secrets; it should not be used for testing.
- **Anonymous reports now have a per-address limit (10 per hour, one-way hash).** The Worker passes the visitor's address to the backend in a header only the Worker can send. Production Worker 83461db0 (later 55306e13 was superseded for the Worker code); production backend and Worker secrets rotated again on 4 December.
- **Anonymous public submission is live on production (4 December 2026, owner instruction).** Anyone can send a report without an account (PR #90, #91). Signed-in invited testers keep the account path; other signed-in accounts also submit anonymously. Real anonymous reports need the database intake switch on; the partner-demo flag cannot open them. Anonymous reports attach no identity and are limited per browser (3 per hour, random key stored only in that browser) and per day across the service (500). Production Worker 55306e13 (copy fix); backend secret and runtime passwords rotated again on 4 December so both backends and the Worker match. No real report was sent during testing. Staging: the preview's review button stays disabled because its intake-mode check fails, so staging could not be used to test the anonymous send; production was checked up to the review step, with the send button enabled.
- **Real intake opened for invited pilot accounts on production (4 December 2026, owner instruction).** Steps: the UI demo-only guard now depends on the build flag VITE_WHISPERS_REAL_INTAKE_OPEN (PR #88); Worker e19b166e deployed with the flag; backend #10 deployed with WHISPERS_LIVE_INTAKE_ENABLED=true and a rotated backend secret; live_intake set to true in production whispers_release. The public /report page now offers the real form, but the send step still requires a signed-in invited pilot account. No test report was sent; the test draft stayed in the browser. Rollback: set live_intake to false in whispers_release (scripts/rollback-intake.mjs, production target), then redeploy the backend with WHISPERS_LIVE_INTAKE_ENABLED=false.
- **Runtime database role is live on production and staging (4 December).** Migration 0018 is applied through the runner on both. whispers_app has no RLS bypass and no DDL rights; each RLS table has an explicit whispers_app policy, so behaviour is unchanged. The backends connect as whispers_app, the Worker's DATABASE_URL secret is the production runtime URL, and the public updates page renders through that role. The owner role remains for migrations only. The earlier rehearsal note below is superseded.
- **Restricted database role rehearsed on 4 December (local Postgres 17, not deployed).** A non-owner app role with ordinary grants sees 0 reports and no whispers_release row, because row-level security hides everything without a signed-in session. The app relies on the owner role, which bypasses RLS. A production restricted role therefore needs either BYPASSRLS (not grantable to the Neon owner role here) or rewritten policies and queries. Decision: keep the current controls (GitHub ruleset, guarded deploy script, migration runner acknowledgement) until a paid plan allows protected branches.
- **Production migrations 0015 to 0017 were applied on 4 December** through the runner after a dry run; production ledger ends at 0017 and production intake stays closed.
- **Database tests were run locally in Docker on 4 December:** test-pilot-db.sh, test-neon-db.sh and test-neon-import.sh all pass.

## Historical deployment ledger (4 December 2026; superseded by current snapshot above)

| Component | Environment | Version or deployment | Date | Source commit |
|---|---|---|---|---|
| Worker whispers-neon-pilot | production | 4e1bc76d | 4 Dec 2026 | 2981557 |
| Worker staging preview | staging | rebuilt on the same Worker script (shares production secrets, including SENTRY_DSN, which is the production project) | 4 Dec 2026 | c0c055b |
| Worker production | production | 8ebd6c95 (privacy page, Worker Sentry reporting) | 4 Dec 2026 | c0c055b |
| whispersapi | production | #9 | 4 Dec 2026 20:05 UTC | main at 04d0689; connects as whispers_app (runtime role); backend secret rotated (fourth time) |
| whispersapi | production (superseded) | #8 | 4 Dec 2026 18:56 UTC | main at c029092 (includes the shared Sentry sender); backend secret rotated (third time); SENTRY_DSN set |
| whispersapi | staging | #16 | 4 Dec 2026 19:28 UTC | main at 04d0689; connects as whispers_app (runtime role); 20:00 retention run succeeded on the runtime role |
| whispersapi | staging (superseded) | #15 | 4 Dec 2026 18:56 UTC | main at c029092; backend secret rotated (third time); SENTRY_DSN set; partner tester is the owner account |
| Migrations | staging | through 0017 | 4 Dec 2026 | 2981557 |
| Migrations | production | through 0013 | unchanged | n/a |

## 2. Historical repository and deployment snapshot (30 November; superseded)

### 2.1 GitHub state

| Item | Current value |
| --- | --- |
| `main` and `staging/neon` | Synthetic Neon demo and production-page entry point merged on both branches through PRs #54 and #55 |
| Tree comparison | `main` and `staging/neon` had identical tracked file trees at the latest fetch |
| Working tree | Feature branch `codex/acaps-synthetic-demo-entry`; deployment notes refreshed after merge |
| Open PRs / issues | PRs #54 and #55 are merged; other repository issues were not re-audited here |
| Latest application PRs | [#54 main merge](https://github.com/arshahem-maker/Whispers/pull/54); [#55 staging sync](https://github.com/arshahem-maker/Whispers/pull/55) |
| CI | Required checks passed for PRs #54 and #55 before merge |

The `staging/neon` Git branch is a GitHub source branch. It is not the same thing as a branch inside a Neon project. The app source is maintained in GitHub. The old Lovable editor/project is a divergent legacy copy and is not the source of truth for the current Neon code.

### 2.2 Live URLs and deployment identifiers

| Experience | Stable URL | Current evidence |
| --- | --- | --- |
| Production public site | <https://whispers-neon-pilot.whispers-by-arsh.workers.dev> | Worker version `d8880b3c-d201-4132-af38-a95d892f10ca`; `/report` links to the synthetic-only staging Neon test; real reports remain closed |
| Public owner-demo | <https://owner-demo-whispers-neon-pilot.whispers-by-arsh.workers.dev> | Updated by `npm run deploy:demo`; unique deployment URL <https://5d4b1603-whispers-neon-pilot.whispers-by-arsh.workers.dev> |
| Connected staging Preview | <https://staging-neon-whispers-neon-pilot.whispers-by-arsh.workers.dev> | Updated 1 December 2026; latest unique deployment URL <https://aa00182a-whispers-neon-pilot.whispers-by-arsh.workers.dev> |

The production, demo, and staging Workers have different build purposes and configuration. A preview deployment is not a production deployment. A GitHub merge alone does not update Cloudflare; each deployment command is a separate operation. The 30 November work explicitly deployed production, the owner-demo preview, and the staging preview.

## 3. Historical public and connected reporting snapshot (30 November; superseded)

| Surface | What visitors can do | Where submissions go | Current boundary |
| --- | --- | --- | --- |
| Production home `/` | Read project information and open the public demo or invited sign-in | No report submission from the home page | Clearly describes the fictional public demo and closed public reporting |
| Production `/report` | Read the closed-intake notice and navigate to the public fictional demo | No form is rendered in production mode | Public real-report intake remains closed |
| Owner-demo `/report` | Submit an explicitly fictional scenario and complete the simulated receipt/follow-up flow | Current browser tab memory only | No Neon binding; not a response channel; reload/close clears local demo state |
| Production `/pilot` | See the connected pilot explanation and Google sign-in button | No report submission until invited authentication and the connected flow authorize it | Reviewer workspace access is account-gated; public visitors cannot submit by visiting the URL |
| Staging Preview `/neon-demo` | Choose one of three fixed fictional scenarios and submit without signing in | Separate `whispers_public_demo_submissions` table in staging Neon | No free text, names, contacts, exact locations, photos, or report content; five submissions per IP per hour, 100 total per hour; scheduled deletion after 24 hours |
| Staging Preview `/pilot` | See the connected pilot explanation and Google sign-in button | Connected staging services after authorized sign-in | Preview URL is intentionally public; application authorization remains account-gated |
| Staging citizen flow | Accessible only in the documented one-account partner-demo configuration | Private staging Neon for an authorized account | Not anonymous intake; not continuously monitored; no response commitment; photos and public sharing are disabled in partner-demo mode |

The words “public intake” can refer to two different things. The fictional owner-demo and the fixed-choice Neon test are public demonstrations. Real public reporting is not open. Do not describe the test route as accepting public reports.

The production report route uses `PUBLIC_PRODUCTION_DEMO_ONLY`, which is true for a production-mode build. That branch returns the closed-report explanation and demo link before rendering the connected report steps. The connected form also checks the current intake mode before any connected send. Server-side authorization and the Neon intake gate remain separate controls; public route visibility alone must never be treated as permission to write to Neon.

No copy change can turn a prototype into a response organization. The public partner page continues to describe Whispers as an early-stage prototype, and help/safety content says it is not an emergency service. I did not replace those accurate statements with an emergency-service claim: that could lead someone to rely on a response that nobody is committed to provide. The Core Humanitarian Standard 2024 calls for safe, appropriate ways to report concerns and for concerns to be addressed or referred; ICRC protection standards emphasize safety, context, and monitoring. Those references support the operational boundary but are not legal determinations.

## 4. Historical work completed on 30 November (archive)

### Copy and live deployment

1. Inspected the live production `/pilot` page. It showed stale copy (“Connected fictional pilot” and the demo-only caution banner) even though current GitHub source already had newer connected-pilot copy and suppressed the banner on `/pilot`.
2. Deployed the current `main` source to production. The page now reads “Connected Whispers pilot”, presents the current connected-service and invited-account explanation, and offers Google sign-in after it loads. The stale heading and `/pilot` banner are absent.
3. Replaced the exact browser-demo banner copy in `src/lib/whispers/i18n.ts` with “Browser-only demonstration.” and updated the matching static translation allowlist in `src/lib/whispers/interface-catalog.json`.
4. Merged the copy change in [PR #39](https://github.com/arshahem-maker/Whispers/pull/39), then synchronized `staging/neon` through [PR #40](https://github.com/arshahem-maker/Whispers/pull/40). Both PRs passed their required GitHub checks.
5. Deployed the updated source to production, the separate public fictional demo, and the connected staging Preview. The public demo home visibly shows “Browser-only demonstration.” The connected pilot pages show “Connected Whispers pilot.”
6. Updated this `progress.md` request and the README's top-level live status. The README's dated 29 November release material is now labeled as historical rather than current.

### Verification performed

- Browser inspection of production `/pilot` confirmed the new page title and heading, an invited Google sign-in button, and no old phrases.
- Browser inspection of production `/report` confirmed “Public reporting is not open”, no report form, a link to the fictional public demo, and an invited pilot sign-in link.
- Browser inspection of production `/` confirmed the fictional-only public-demo explanation and the explicit closed-public-reporting banner.
- Browser inspection of `/partners` confirmed owner-run demonstration language, simulated roles, no implied organization endorsement, no request for sensitive case details by email, and a direct demo link.
- Browser inspection of the owner-demo home confirmed the banner now says “Browser-only demonstration.” and the body still says to use fictional information, explains its browser-only storage, and states that there is no emergency response service.
- Browser inspection of staging `/pilot` confirmed the connected heading, invited-account explanation, and Google sign-in button. No sign-in or report action was attempted.
- Read-only HTTP checks returned `200` for the production home, `/report`, `/partners`, the owner-demo home, and staging home. The unauthenticated production reviewer API returned `401`.
- Local `npm run typecheck` and `npm run lint` passed. The interface catalog parsed as valid JSON. `git diff --check` passed. Both GitHub checks passed for each of PR #39 and #40.
- The production, demo, and staging deploy commands completed successfully. No local test suite was run for this two-string wording update. Prior recorded checks are in [`TESTING-RESULTS.md`](TESTING-RESULTS.md).
- A final Git diff between `origin/main` and `origin/staging/neon` showed no file-tree differences. Exact old wording is absent from maintained source and docs checked during this update.

No report was created, updated, opened, or deleted during this work. No Neon database, Neon Auth setting, worker secret, allowlist, public-report switch, photo setting, or legacy Supabase data was modified.

## 5. Product architecture and code map (repository snapshot; verify current deploy)

### Runtime and hosting

- Front end and server rendering: React 19, TypeScript, TanStack Start/Router, Vite 8, Tailwind CSS, and Nitro.
- Hosting: Cloudflare Workers with HTML assets and SSR. The deploy scripts separate the production Worker, the connected staging Preview, and the isolated owner-demo Preview.
- Data services: Neon Postgres, Neon Auth, Neon Functions, Neon Object Storage (S3-compatible), Realtime, and AI Gateway resources have been provisioned. Provisioning a service does not mean every UI feature uses it. Realtime, voice, and translation are not presented as working Neon features.
- Primary code paths: `src/routes/`, `src/components/whispers/`, `src/lib/whispers/`, and `src/integrations/neon/`.
- Migrations and data import/reconciliation: `drizzle/` and `scripts/`. Use the ordered migration runner; do not apply migration SQL by hand to production.
- Worker configuration: `wrangler.production.jsonc`, `wrangler.preview.jsonc`, and `wrangler.demo.jsonc`.

### Important code areas

| File / directory | Responsibility |
| --- | --- |
| `src/lib/whispers/context.tsx` | Selects connected Neon, demo, and production-only route behavior from build-time settings |
| `src/lib/whispers/public-demo.ts` | Public demo URL and production public-demo-only route guard |
| `src/lib/whispers/store.ts` | Browser-memory demo store, including local demo receipts and in-tab lifecycle |
| `src/routes/report.index.tsx` | Production public intake closure and report-step routing |
| `src/routes/report.review.tsx` | Review-before-send step, explicit demo confirmation, connected intake-mode check, and disabled partner-demo photo/public-share behavior |
| `src/routes/pilot.tsx` | Public connected-pilot entry and authenticated reviewer-workspace handoff |
| `src/components/whispers/NeonReviewerWorkspace.tsx` | Neon reviewer workspace entry and sign-in flow |
| `src/lib/whispers/pilot.functions.ts` | Typed function calls for connected submission, receipt, and intake-mode operations |
| `src/lib/whispers/neon-citizen.server.ts` and `src/integrations/neon/` | Server-side Neon authorization, submission, reviewer, and private-object handling |
| `src/components/whispers/CitizenShell.tsx` | Shared citizen layout, mode banner, top actions, and navigation |
| `src/lib/whispers/i18n.ts`, `translation.ts`, `interface-catalog.json` | English citizen strings and static allowlist used by translation preparation |
| `src/server.ts` | Worker SSR entry and response security headers, CSP nonce, `no-store`, and `workers.dev` no-index behavior |

### Data and access safeguards recorded in the codebase

- Connected report and reviewer operations are expected to derive identity from verified Neon Auth claims and trusted database roles; client-side role labels are not server authority.
- Private report codes are generated using browser cryptographic randomness. The codebase stores a hash rather than the raw report code and avoids placing codes or report content in URLs and logs.
- Partner-demo mode blocks public sharing and photos and limits connected real-information testing to the allowlisted account documented in the release files.
- Reviewer report and private-photo access is workspace-scoped and server-authorized. Temporary photo URLs are revoked when the UI closes or unmounts.
- Database transitions enforce quotas and publication/removal eligibility. Private-media deletion uses a durable cleanup queue so a failed object deletion does not silently restore report access.
- Neon-mode translation is limited to static UI strings; submitted reports, messages, codes, and form values are not sent for machine translation. The live connected path is currently English-only.
- Voice endpoints remain unavailable in Neon mode until a supported, bounded, reviewed transcription/moderation path exists.
- Server routes use request-body caps, no-store handling for sensitive responses, baseline browser security headers, and a per-response nonce for HTML scripts/styles on Cloudflare Workers. The CSP still allows inline styles and should receive focused review before a sensitive operational launch.

This is a repository-level description, not a claim that every control has undergone independent security review. Always inspect the current code and deployed configuration before relying on a behavior described here.

## 6. Work history at a glance

The detailed chronological evidence is maintained in [`TESTING-RESULTS.md`](TESTING-RESULTS.md). The following is a compact index of the major themes and milestones.

### Early migration and product separation

- The initial application used Lovable/Supabase-era services and contained demo, reporting, reviewer, translation, voice, and historical import paths.
- Neon was selected as the migration target. A separate staging project was used because a safe database branch could not be created from the legacy production role.
- Neon schema migrations, Auth, Functions, Object Storage, Realtime, and AI Gateway were provisioned; the app gradually moved to the Neon server-authorized path.
- The `staging/neon` Git branch was established. It is distinct from a Neon project branch.
- An isolated owner-demo build was added so visitors could see a complete simulated report/review flow without Neon bindings or secrets.
- The team separated fictional in-browser demonstrations from connected staging and production, and made the distinction explicit on routes, metadata, help pages, and partner information.

### Backend, access, data, and release hardening

- Connected submission and receipt paths were moved to Neon Functions and server-side authorization. The exact account allowlist, private reviewer workspace, content limits, and intake-mode checks were progressively tightened.
- An owner-run browser demo was separated from the connected app. Simulated roles, reports, and review decisions are not independent reviewers or real response outcomes.
- Production `/report` was closed for anonymous public use. Public home and partner pages route visitors to the fictional demo.
- Google OAuth/Neon Auth and invited account access were configured and exercised in earlier recorded checks. Those historical checks do not replace a current production sign-in test for each new deployment.
- Private report deletion, retention, scheduled cleanup, backup/restore rehearsals, rate limits, authorization, and private-object cleanup received implementation and verification work. See the dated entries in `TESTING-RESULTS.md` for the precise scope of each rehearsal.
- Historical demo rows and photo copies explicitly identified by the owner as fictional were removed from the old Lovable/Supabase source and staging copy. Other accounts, settings, metadata, or service configuration in that legacy project were not proven empty, so the legacy service has not been disabled.
- PR #20 removed legacy Supabase/Lovable runtime paths and direct package dependencies from the maintained app. Historical migration/import artifacts and a transitive auth dependency are not evidence that the live app still uses Supabase as its runtime database.
- Cloudflare Worker SSR security headers and per-response nonce handling were added. The public `workers.dev` surfaces use `X-Robots-Tag: noindex, nofollow`; this limits search indexing and does not make the URL private.
- Weekly dependency update automation, GitHub verification, and repository documentation were maintained.

### 25–30 November 2026 release and copy work

- **25 November:** recorded Neon Auth/OAuth work, build hardening, early CI verification, and local Neon checks.
- **26 November:** separated owner-demo and connected staging, tested a synthetic staging submit/remove path, added/refined access checks, retention, body caps, migration checksums, CSP nonce behavior, and legacy-data cleanup. The full record differentiates what was actually exercised from route-only checks.
- **28 November:** applied and checked production database migrations 0012/0013, resulting in the documented 15-entry production ledger; verified an hourly Neon retention trigger; disabled a duplicate Cloudflare cron path after its CPU-limit failure; and deployed earlier production revisions. These older deployment IDs are not current.
- **29 November:** merged PR #33 and #34 to route public visitors to the fictional demo and correct status wording; refreshed production, owner-demo, and staging routes. Documentation and staging source-sync PRs #35–#38 followed. This was the source of the now-superseded version `4ace4004`.
- **30 November:** detected that production still served stale `/pilot` copy, deployed the current GitHub source (`d9a8c951`), replaced the demo-only banner with “Browser-only demonstration.” in PR #39, merged PR #40 to sync staging, and refreshed all three deployments. Browser inspection confirmed current text and the closed public-report route.
- **1 December:** merged PR #54 and staging sync #55, then deployed production Worker `d8880b3c-d201-4132-af38-a95d892f10ca`. Production `/report` now links directly to the staging synthetic Neon test while keeping real reports closed; browser verification confirmed the linked test page, and no production database or intake gate was changed.
- **3 December:** completed comprehensive system audit addressing 18 findings across 4 priority levels (2 CRITICAL, 2 HIGH, 10 MEDIUM, 4 LOW). Key improvements: increased database connection pool from 3 to 25, enabled prepared statements, added structured error logging with retry logic (exponential backoff), environment variable validation at startup, pre-deploy health checks, rollback automation, dynamic hostname detection, Vite 6+ compatibility fixes. Created operational documentation: `PRODUCTION_READINESS_CHECKLIST.md`, `LOAD_TESTING_INSTRUCTIONS.md`, `LOAD_TEST_TROUBLESHOOTING.md`, `AUDIT_COMPLETION_SUMMARY.md`. Fixed k6 load test script default port from localhost:3000 to localhost:5174 (Vite actual default). All changes tested: 58 tests passing, 0 TypeScript errors, 0 ESLint violations, clean build.

## 7. Verification ledger and interpretation

### 30 November checks (historical)

- Local typecheck: passed.
- Local lint: passed.
- Interface catalog JSON parse: passed.
- `git diff --check`: passed.
- Production build/deploy: completed; Worker version `d9a8c951-f212-467f-972d-914aba23acc6`.
- Owner-demo build/deploy: completed; Preview deployment URL `5d4b1603-...`.
- Staging build/deploy: completed; Preview deployment URL `9dbad8bc-...`.
- PR #39 and PR #40 GitHub checks: passed.
- Read-only HTTP route checks: production `/`, `/report`, `/partners`, owner-demo `/`, and staging `/` returned `200`.
- Read-only unauthenticated reviewer API check: `401`, as expected without a verified account.
- Browser check: `/pilot` headings and auth buttons rendered; production `/report` rendered the closed notice and no report form; owner-demo rendered the new banner and fictional-only safety copy.
- Data integrity boundary: no sign-in, report creation, update, deletion, database query, retention run, or service configuration change occurred in this update.

### Previously recorded checks

Earlier repository work recorded local TypeScript checks, ESLint, a 40-test Vitest suite across 11 files, production and demo builds, Bun dependency audit with no known vulnerabilities on that lockfile snapshot, and disposable PostgreSQL migration/authorization/import-rehearsal scripts. The exact code revision and results for these are recorded in `TESTING-RESULTS.md`. Do not read those results as proving every current authenticated workflow, private-photo flow, restore, alert, or operational response.

### What a `200` does and does not prove

A successful route response proves that a route returned a page at the time checked. It does not prove that Google login succeeds, that a specific account is allowlisted, that an authenticated submission is authorized, that reports are monitored, that alerts work, that backups can be restored, or that anyone will respond. An unauthenticated API `401` is evidence of one access boundary, not a complete security assessment.

## 8. Current feature availability — verified 9 December 2026

| Feature | Public demo | Connected Neon path | Notes |
| --- | --- | --- | --- |
| Report form | Yes, fictional | Yes | Anonymous production submissions are open and stored in Neon; authorized reviewers can access them |
| Database persistence | No | Neon | Production reports persist in production Neon; browser demo uses tab memory only |
| Reviewer workspace | Simulated roles | Authenticated authorized staff | Connected roles are server-authorized; unauthenticated reviewer API returns 401 |
| Public sharing | Simulated sample states only | Disabled in restricted partner-demo mode | Never treat a demo state as a real approval |
| Photos | Fictional/sample only | Separate authorization and upload path | Do not send real/private imagery through the browser demo |
| Voice | Not an operational connected feature | Disabled/unavailable | Requires reviewed recording, upload, transcription, moderation, and cost controls |
| Translation | Demo/static interface preparation only | English-only active connected UI | Machine output would require review; report content must not be machine-translated by the app |
| Realtime | Not required for demo | Resource provisioned; app feature not advertised as live | Provisioning does not prove connected realtime behavior |
| Emergency response | No | No | No dispatch, monitoring promise, or emergency workflow |

Availability can vary by build. Check the deployed version and active configuration rather than relying on this table after a future change.

## 9. Deferred work and remaining operational gaps — reviewed 9 December 2026

These are genuine future work items, not claims that a current public emergency service exists.

### Deferred by the project owner for now

1. **Custom domain and search indexing:** remain deferred. Current direct `workers.dev` URLs and `noindex` behavior are acceptable for current direct-link demonstrations. Revisit if discoverability, branding, or public indexing becomes a project goal.
2. **Preview access restriction:** the project owner has accepted an openly reachable staging Preview URL for now. It is not considered private. If it later contains material that must be restricted, configure Cloudflare Access before sharing or adding sensitive Preview data. Cloudflare states that Worker Preview URLs may be public and describes Access as an access-control option; see References.
3. **Partner organization and staffed response process:** deferred for future operational planning. There is no named organization or team committed to monitor, triage, or answer public reports.
4. **Independent human review:** deferred because additional reviewers/testers are not currently available. Simulated role workflows are not substitutes for independent review.
5. **Emergency-service positioning:** deferred and not applied to current site copy. Do not call the current product an emergency service. Such a claim would need to match an actual accountable operator, reliable monitoring/coverage, clearly scoped response commitments, escalation/referral arrangements, and a validated safety process. A copy-only change would mislead people about help they can rely on.
6. **Voice reporting:** unavailable. Both public voice endpoints return 503; no browser capture/upload/transcription flow or Workers AI binding is deployed. The voice migration note lists the implementation work.

### Technical, operational, and service gaps before broader organization-backed use

- Name the legal and operational service owner, privacy contact, safeguarding lead, incident owner, and people with authority to change intake settings.
- Define operating hours, accepted content, expected review times, response limits, escalation/referral paths, out-of-hours behavior, and what happens when the system is unavailable. If there is no response coverage, do not collect reports in a way that implies they will be handled.
- Complete and publish an accurate data notice: operator/controller, purposes, legal basis where applicable, processors, storage locations/transfers, data types, retention for active records/backups/logs/photos, rights, contact, complaint path, and safety limits.
- Assess likely harms from collecting incident narratives, location/time details, identities, media, and account/device metadata. Decide what is necessary, minimize granularity, and confirm safe storage, access, disclosure, and retention in the operating context.
- Establish incident response for unauthorized access, data loss, false or harmful submissions, threats to sources, and provider outages. Add practical monitoring and tested escalation; do not rely only on application logs.
- Independently review server authorization, report-code entropy and recovery, rate limits/abuse handling, retention/deletion and media-cleanup queues, database/object restore, OAuth origins, CSP, and deployment rollback.
- Test the complete connected public/organization workflows with synthetic data and qualified independent reviewers. Test accessibility, screen readers, language comprehension, low bandwidth, device constraints, abuse cases, and safe exit behavior with appropriate safeguards.
- Review native-language translations with qualified speakers and the intended communities. The connected production path is English-only today.
- Keep voice unavailable until consent, data flow, audio limits, abuse/cost controls, transcript review, and failure handling are implemented and tested.
- Verify production retention health and restore procedures at the configured database, object store, and provider-log layers. A scheduled job existing is not evidence that an operator is watching failures.
- The Lovable project and Supabase database were deleted on 2 December 2026; see `docs/migration/lovable-exit.md`.
- Decide if a public, searchable custom-domain site is appropriate only after the operator, notices, safety copy, public reporting boundary, and discoverability trade-offs are settled.

### Demonstration improvements that can be done without opening real intake

- Continue improving the fictional-only demo and show it clearly as a simulation.
- Keep demo and connected environments visually distinguishable.
- Preserve a no-submission investor walkthrough, including the browser-only report, simulated receipt, simulated review, and simulated update.
- Add accessibility and responsive checks to release workflows, and ensure the demo never silently writes to connected services.
- Keep a deployment ledger and attach checks to exact commits and Worker versions.
- Review public text and screenshots to remove ambiguous labels that imply real responders, real evidence checks, or organizational endorsements.

## 10. Things to do later

Added 4 December: 1. **Production branch protection (needs a paid Neon plan).** The current plan allows no protected branches. Until then the controls are the GitHub ruleset on main, the guarded production deploy, and the restricted runtime role that blocks schema changes from the app. The owner login still has full control in the Neon console.

These are deferred tasks that do not block deployment but improve production observability and operational safety:

1. **Error tracking: installed, with alerts.** Backend and Worker errors go to Sentry. Alert rules (6456718 production, 6456719 staging) email the owner on a first-seen error or a regression, at most every 30 minutes.
2. **Repeat the load test** against staging after any backend change. A staging baseline exists in docs/load-testing.md; production has not been tested and needs owner approval.
3. **Review incident runbook** — `docs/runbook-incidents.md` documents P1-P4 response procedures. Recommended reading for operators.
4. **Write a staging intake walkthrough** from the real code. The earlier guide (INTAKE_TESTING_GUIDE.md) had wrong field names and was deleted.

## 11. Current boundaries and work not completed

- Anonymous public production intake is enabled. A truthful software-verification report was submitted and retrieved as described above; it did not describe a humanitarian incident.
- The site was not relabeled as an emergency service.
- No safety disclaimer or “not an emergency response service” text was removed.
- No organization response process, independent human review, or user testing was represented as complete.
- No Cloudflare Access policy, custom domain, or search indexing configuration was changed; public staging Preview URLs are acceptable for now by the project owner's direction.
- No sensitive humanitarian case information or attachments were used in the verification report.
- This sitemap/documentation task made no Neon data, intake flag, credential, OAuth, allowlist, role, or Worker-secret changes. It added no report rows.
- No credentials, OAuth settings, allowlists, roles, or Worker secrets were read or changed in this task.
- No Lovable credits were consumed. This work used the GitHub source and existing Cloudflare deployment access; no plugin or extra skill installation was required.

## 12. Project history and deeper source records

Use these files for details omitted from this current-state summary:

- [`README.md`](README.md) — setup, Neon configuration, current release snapshot, and dated operational notes.
- [`TESTING-RESULTS.md`](TESTING-RESULTS.md) — dated local/hosted verification, what passed, what failed, and exact evidence boundaries.
- [`RELEASE-READINESS.md`](RELEASE-READINESS.md) — risk register and decision framework. Its older deployment identifiers should be read as historical where superseded by this 30 November update.
- [`roadmap.md`](roadmap.md) — earlier roadmap snapshot and work requiring an accountable operator or outside organization.
- [`AGENTS.md`](AGENTS.md) — repository instructions for migrations, data boundaries, auth, generated files, and secret handling.

Important historical data notes:

- The old Lovable project and Supabase database were deleted on 2 December 2026, as recorded in `docs/migration/lovable-exit.md`.
- Five rows explicitly confirmed as fictional and their three related photo copies were removed from the legacy source and staging copy at the project owner's direction. The Lovable project and Supabase database were subsequently deleted on 2 December 2026; see `docs/migration/lovable-exit.md`.
- Production migrations 0012 and 0013 were previously applied to the production Neon database, and the recorded ledger has 15 migrations. Staging is separately configured. The currently connected reports and storage were not inspected as part of the 30 November copy request.
- No reports were created by the 30 November text/deployment task. This does not assert that the connected Neon databases have no existing report rows from earlier work.

## 13. Humanitarian and operational references

These are reference materials for a future responsible operator and partner; they are not a certification, legal opinion, or proof that Whispers complies with them.

- [Core Humanitarian Standard 2024 — Commitment 5](https://handbook.corehumanitarianstandard.org/en/chs/2024): safe and appropriate feedback/complaint channels, people understanding how concerns are addressed, and management or referral of concerns. This supports the design conclusion that intake should not imply a response unless there is a real process to address or refer it.
- [ICRC Professional Standards for Protection Work, fourth edition (2024)](https://www.icrc.org/en/article/professional-standards-protection-work-fourth-edition): minimum standards for safe and effective protection work, including context, risk, engagement, accountability, and monitoring.
- [ICRC tip sheet on confidential digital dialogue in humanitarian emergencies](https://www.icrc.org/en/publication/4481-tip-sheet-maintaining-confidential-digital-dialogue-during-humanitarian-emergencies): explains that confidentiality and secure digital transfer matter because mishandling can create risks for affected people and humanitarian workers.
- [OCHA/UNDAC situation handbook](https://knowledge.base.unocha.org/wiki/spaces/UNDAC/pages/4695785490): describes information management, assessment, analysis, and communication as planned components of operational situational awareness.
- [Cloudflare Worker Previews](https://developers.cloudflare.com/workers/previews/): Preview URL behavior, public reachability, deployment-specific settings, and Access options. The current staging Preview is intentionally public by project-owner direction.
- [Cloudflare Preview setup](https://developers.cloudflare.com/workers/previews/get-started/): stable Preview URL versus unique deployment URL and Preview configuration.

The conclusion that a project without monitoring or response should not be advertised as an emergency service is an operational safety judgment informed by these standards and the app's actual capability—not a legal determination.

