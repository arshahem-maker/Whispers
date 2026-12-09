# Whispers

Whispers is a deployed humanitarian reporting and review application. It is not an emergency service and does not promise a response.

## Current status — 9 December 2026

- **Production:** [whispers-neon-pilot](https://whispers-neon-pilot.whispers-by-arsh.workers.dev). `/report` accepts anonymous submissions. The production Neon `live_intake` setting is enabled. On 8 December, an explicitly labeled software-verification report (no humanitarian incident) was saved and then retrieved through `/check` with its private code.
- **Reports:** submissions are stored in Neon for authorized review. They are not published automatically. Contributors can retrieve their own report with its private code. Staff access requires sign-in and an authorized role. Reports are not continuously monitored, no response is guaranteed, and Whispers is not an emergency response service.
- **Public quota fix:** production submissions initially failed because the database quota function rejected the `anon:` and `anon-ip:` bucket names used by anonymous intake. Migration `0019_anonymous_intake_quota_buckets.sql` is applied to staging and production. A transaction test on staging accepted both new prefixes and the existing signed-in prefix, then rolled back. The migration does not switch intake on or bypass intake gates.
- **Production Worker:** Cloudflare version `102e7056-cd20-4faa-a270-71ad401c254d` is deployed to 100% of production traffic from GitHub main commit `3ac949d7c5a15398b9652676c486096216014660`. The sitemap, robots directive, and public routes were checked after deployment.
- **Staging:** [staging report form](https://whispers-neon-pilot-staging.whispers-by-arsh.workers.dev/report) and [fixed-scenario Neon test](https://whispers-neon-pilot-staging.whispers-by-arsh.workers.dev/neon-demo). The public test stores one of three fictional scenarios in a separate staging table with 24-hour expiry.
- **Sitemap and indexing:** `/sitemap.xml` lists public information pages and is declared in `robots.txt`. It returns 200 with XML, `no-store`, and one `X-Robots-Tag: noindex, nofollow`; site indexing remains disabled.
- **Voice:** unavailable in Neon mode. Both public voice API routes return `503`; no browser recording, audio upload, transcription path, or Workers AI binding is deployed. See [the voice readiness and provider plan](docs/migration/voice-translation-provider.md).
- **Browser demonstration:** [owner demo](https://owner-demo-whispers-neon-pilot.whispers-by-arsh.workers.dev/report) stores fictional reports in browser memory only.
- **Repository:** GitHub `main` is synchronized with `origin/main`. PRs #113–#122 include the intake fixes, build guard, documentation refresh, sitemap, and sitemap-header correction. There are no open PRs or issues.
- **Production verification:** the already stored software-verification report was opened again after the latest deployment using its private code. The receipt lookup returned the saved report with status “Received.” No second report was submitted.
- **Backend deployment:** production Neon Function `whispersapi` was updated to deployment #16 on 8 December; existing environment variables were preserved.

The form labels the staging-only fictional storage test separately from production reporting. Dated sections below are historical snapshots and may be superseded by this current status.

## Historical status — 1 December 2026 (superseded)

- Production is at <https://whispers-neon-pilot.whispers-by-arsh.workers.dev>.
  Its public home and partner pages lead to the separate fictional browser demo;
  `/report` says public real-report intake is closed and links to the
  staging-only synthetic Neon test. `/pilot` is the connected account sign-in
  page. This is the 1 December historical state, not the current behavior.
- The public demo is at
  <https://owner-demo-whispers-neon-pilot.whispers-by-arsh.workers.dev>.
  It has no Neon binding, keeps synthetic reports in the current browser tab,
  and clears them when the tab is refreshed or closed. Its banner now says
  “Browser-only demonstration.”
- Staging is at
  <https://whispers-neon-pilot-staging.whispers-by-arsh.workers.dev>.
  The Preview is intentionally public by URL; the connected reviewer workspace
  still requires an invited Google account. Its new `/neon-demo` page accepts
  only three predefined fictional scenarios and stores them in a separate
  staging-only Neon table. It accepts no report narrative, names, exact
  locations, contacts, or photos; entries are scheduled for deletion after
  24 hours. Staging and production are different Workers/configurations. Do not
  use staging as a public real-report channel.
- Production Worker version is
  version was `d8880b3c-d201-4132-af38-a95d892f10ca`; the latest public demo
  Preview deployment URL was
  <https://5d4b1603-whispers-neon-pilot.whispers-by-arsh.workers.dev>; the
  refreshed staging Preview URL is
  <https://aa00182a-whispers-neon-pilot.whispers-by-arsh.workers.dev>.
- The public synthetic Neon demo was merged to `main` and `staging/neon` through
  PRs #49 and #48 respectively. PRs #54 and #55 add its direct link from
  production `/report`; all passed required checks. A successful synthetic
  staging submission was verified in Neon after deployment. Production public
  intake was enabled later; see the current progress record.
- Public fictional demo intake is open. Public synthetic Neon write testing is
  available on the staging Preview at `/neon-demo`; it is not report intake.
  Anonymous production reporting is open; submissions are stored in Neon and
  can be accessed by authorized reviewers. No response is guaranteed, and
  neither production nor staging is an emergency response service.
- This release uses a direct public `workers.dev` URL and is marked `noindex`. The
  sitemap is served for route discovery but does not override the no-index policy.
  Search indexing and a custom domain are not being pursued now. The staging
  Preview is public as explicitly accepted for the current demonstration.

See [`progress.md`](progress.md) for a detailed account of the architecture,
work history, validation, operational boundary, and deferred items. Older
release snapshots later in this README are historical and are not the current
deployment record.

## Historical release notes — 29 November 2026 (superseded by the live status above)

- The production homepage and partner page route public visitors to a separate
  fictional-only browser demo at
  <https://owner-demo-whispers-neon-pilot.whispers-by-arsh.workers.dev>.
  Production `/report` explicitly says public reporting is closed; the
  connected pilot remains on its invited-account path. No public form sends
  reports to Neon. Demo submissions stay in browser memory and clear when the
  tab is refreshed or closed. Production intake controls and stored data were
  not changed.
- Production app code is `main` merge commit `f609d45` (PRs #33 and #34). The
  later docs-only PR #35 and source-sync PR #36 leave `main` (`551d3f7`) and
  `staging/neon` (`0e60b62`) with identical trees. Cloudflare Worker version
  `4ace4004-fce8-4f7a-aea0-d21124d95a94` is live at
  <https://whispers-neon-pilot.whispers-by-arsh.workers.dev>. Both the
  production site and owner-demo Preview are publicly reachable; `noindex` is
  not access control.

- `main` and `staging/neon` are synced at merge commit `791c626`. PR #20 removed
  the legacy Supabase/Lovable application runtime and direct dependencies;
  GitHub Verify passed on the PR and on both synced branches. The staging
  Preview now runs that source at version
  <https://89a8a8ee-whispers-neon-pilot.whispers-by-arsh.workers.dev>. The
  separate production Worker was not changed. GitHub source merges do not
  automatically deploy either branch. The production Neon project remains
  separate.
  A second Free-plan project, `Whispers Staging`,
  provides the app schema and Neon services. The restricted migration snapshot
  and its three private photo copies were deleted from staging at the owner's
  direction. No legacy report rows were activated in app tables. Later-created
  staging reports are present; their contents have not been inspected or changed
  during the runtime cleanup. The local
  `.neon` and `.env.local` still point to production; use the ignored
  `.env.staging.local` for staging-only work.
- The initial owner-run, fictional-only demo safeguards and presenter flow
  were merged by [PR #8](https://github.com/arshahem-maker/Whispers/pull/8)
  and later refined by PR #10. The separate owner-demo preview was last
  confirmed built from app revision `2d2976c`; repository updates do not
  automatically redeploy that preview.
- The Lovable project is not published, and its managed Supabase database is
  still enabled. All five source reports were explicitly marked fictional and
  have been deleted with their three private photo objects. Verification found
  zero report rows and zero objects in `whispers-private`; no report content was
  inspected. A read-only source comparison on 26 November found that its latest
  internal commit changed only a Lovable planning file, there were no pending
  drafts, and its file tree lacks many Neon/backend files present in this
  repository. GitHub is the current code source; this repository sync did not
  bring the Lovable editor or preview up to date. Do not disable the database
  until remaining app dependencies and configuration have been reconciled.
- Full release intake remains disabled. The restricted staging partner-demo
  mode is enabled only for the one verified, allowlisted account; it stores
  real-information submissions privately, blocks photos and public sharing,
  and offers no monitoring or response. The preview URL itself is public, but
  submission still requires that authorized account. This is not anonymous
  public intake. The separate owner-demo build keeps fictional reports in
  browser memory. The full release gate still requires independent operational,
  privacy, safeguarding, language, and security work before public use. The hosted
  `workers.dev` site is a
  public staging preview at
  <https://whispers-neon-pilot-staging.whispers-by-arsh.workers.dev>.
  Its latest version URL is
  <https://89a8a8ee-whispers-neon-pilot.whispers-by-arsh.workers.dev>.
  Cloudflare marks it `noindex`; anyone with the URL can visit it. On this
  revision, `/`, `/pilot`, `/report`, `/report/review`, `/help`, `/about`,
  `/partners`, and `/updates` returned HTTP 200. The unauthenticated reviewer
  API and retention endpoint returned HTTP 401; the retired voice endpoints
  returned HTTP 503. The root response had nonce-based script CSP, `no-store`,
  `noindex`, `nosniff`, and `DENY` headers. These checks did not open report
  records or verify an authenticated report workflow.
  The owner-run demo preview is separately built without Neon bindings or
  secrets at
  <https://owner-demo-whispers-neon-pilot.whispers-by-arsh.workers.dev>. Its
  report form cannot switch to connected submission; reports stay in browser
  memory and reset on refresh. It was tested through fictional report save,
  role simulation, review assignment, and an internal note that states no
  evidence review occurred.
- A **For organizations** page supports partner-evaluation conversations. It
  uses a mail link rather than a form and asks people not to email sensitive
  case details. Organizations still cannot submit reports through staging.
- The project owner is the temporary operator for demonstrations. The legal
  operator and legal form for a future operational service have not been
  confirmed, so the app does not claim a registered company or present its FAQ
  as a complete legal privacy notice.
- The maintained staging Worker adds baseline browser security headers, does
  not cache HTML, marks `workers.dev` responses `noindex`, and applies a fresh
  response nonce to every script and style tag. Its `script-src` policy does
  not allow inline scripts. Inline style allowances still need a separate
  production review.
- Cloudflare also has a separate, older **production** Worker deployment at
  <https://whispers-neon-pilot.whispers-by-arsh.workers.dev>. It is publicly
  reachable, still presents the fictional demo, and has no `/partners` page
  (that route returns 404). On 26 November 2026, the root, report, help, and
  `/pilot` routes returned HTTP 200; the unauthenticated Neon reviewer API
  returned 401. The checked HTML responses had no CSP, `X-Robots-Tag`, or
  `Cache-Control` header. This is not the current staging build and must not be
  treated as the production launch. The current repo has no reviewed production
  release configuration or deployment workflow; do not point real reporters
  to this Worker.
- The runtime cleanup removed legacy Supabase reviewer/authentication,
  voice-AI, and translation providers from the app code and direct dependencies.
  The database schema and migration/import scripts remain as archival and
  reconciliation material; the old Lovable project and database remain enabled
  until their metadata and configuration are reconciled. Neon Auth currently
  brings `@supabase/auth-js` in transitively; the app does not directly call
  Supabase. This code cleanup did not disable or modify either database.
- Neon Function submission and receipt bodies are capped at 64 KiB before JSON
  parsing. The migration runner now stores SHA-256 checksums and rejects future
  edits to recorded migration files. Existing staging migration records have
  been pinned to checksums; this records the current file contents and cannot
  independently prove what historical contents were first applied.
- The dependency lock includes the merged Dependabot updates through PR #11.
  GitHub Verify's Bun audit found no known vulnerabilities on that revision.
  Weekly Dependabot updates for Bun and GitHub Actions are configured.

## Local development

```sh
git clone <this-repository-url>
cd <repository-name>
npx bun@1.4.5 install --frozen-lockfile
npm run dev
```

## Built with

- TanStack Start
- TypeScript
- React
- Tailwind CSS

### Neon setup and staging safeguards

> **Historical operational notes below are superseded as of 9 December 2026.**
> **Current status (9 December 2026):** production anonymous intake is open;
> production submissions use Neon; the Lovable project and Supabase database
> were deleted on 2 December. `progress.md` is the current evidence record.
> Everything below this notice is retained operational history and may be
> superseded; verify current environment state before following it.

The Git branch `staging/neon` is not a Neon database branch. The production
Neon project has only `production`; its `.neon` link and `.env.local` remain
unchanged. A separate Free-plan `Whispers Staging` project has its own `main`
branch, and the 15 ordered migrations have been applied there. Its Auth,
Object Storage, Functions, Realtime, and AI Gateway are provisioned. Schema-only
branch creation was rejected for the production project's legacy database
role, so staging was isolated in a separate project. A restricted source
snapshot was copied there for preflight. Its five unrecognized reports and
three associated photo copies were later deleted from staging. The Lovable
project and its Supabase database were deleted on 2 December 2026; see
`docs/migration/lovable-exit.md`.

Staging credentials are in the ignored `.env.staging.local`; do not replace the
production `.neon` or `.env.local` link for routine staging work. The staging
migrations were applied with `node --env-file=.env.staging.local
scripts/migrate-neon.mjs`. Use a disposable database for
`bash scripts/test-neon-db.sh`. Run
`bash scripts/test-neon-import.sh` to rehearse missing-file rejection, atomic
rollback, repeat activation, and PostgreSQL dump and restore with fictional
rows and loopback storage. Rehearse private object recovery separately.

Build with `VITE_WHISPERS_REVIEWER_BACKEND=neon` and `VITE_NEON_AUTH_URL` set to
the selected branch's Auth base URL. Set `WHISPERS_PILOT_BACKEND=neon` on the
server. This selects the Neon public feed. Translation and voice are unavailable;
their old Lovable-backed paths were removed and need a reviewed, supported
replacement before they can return.
Keep `DATABASE_URL`, `AWS_ACCESS_KEY_ID`, and `AWS_SECRET_ACCESS_KEY`
server-only.
The server also needs `NEON_AUTH_BASE_URL`, `NEON_AUTH_JWKS_URL`,
`AWS_ENDPOINT_URL_S3` and `AWS_REGION`. When using a Node host, build with
`NITRO_PRESET=node-server` and start with `node .output/server/index.mjs`.
The checked-in Render Blueprint is for the earlier pilot and does not describe
the current Cloudflare/Neon staging deployment.

Hosted staff sign-in requires the host's exact trusted origin in Neon Auth.
The staging branch has a Whispers-owned Google OAuth Web client configured with
the exact Neon Auth callback (`<Auth base URL>/callback/google`), and one
authorized test account has signed in successfully. Production uses a separate
Neon project with its own OAuth provider configuration. Verify the configured
callback and trusted origin before changing sign-in settings. Keep client secrets in Neon Auth provider settings; do
not put them in Git or the browser bundle.

Administrators with all three workspaces can record completed human reviews
under **Manage staff invitations → Release reviews** on the pilot. The
record stores the review type, reference, recording administrator and date.
The release-review workflow described here is retained historical context and
is not the current production intake gate. Anonymous production reporting is
currently open and writes to production Neon. The separate staging pilot
remains constrained; it does not imply monitoring or response. Production
reports are available to authorized reviewers, but no response is guaranteed.
Invited staff sign in with the matching verified Google account and select
**Accept staff invitations** on `/pilot`. The reviewer page supports workspace
scoped reports, private photos, private notes, status changes, and replies.
Workspace administrators can manage invitations, staff roles, and private
report retention. Editorial workflows include redacted expert requests,
assigned assessments, moderator interpretation, and independent publication
review. Hidden updates expose only a withdrawal record in the public feed.
Voice remains unavailable: both public voice API routes return 503, and there is
no recording/upload/transcription UI or Workers AI binding. See
`docs/migration/voice-translation-provider.md` for the implementation checklist.
Public intake is open; staffed response arrangements remain future work.

The Cloudflare staging pilot delegates staff operations, connected submission,
and receipt actions and uploads to the `whispersapi` Neon Function. The staging
Function is deployed to the staging branch with the exact preview URL as
`WHISPERS_APP_ORIGIN`; Neon Auth trusts that same origin. The Worker forwards
through server-only `WHISPERS_BACKEND_URL` and `WHISPERS_BACKEND_SECRET`
settings. The function still verifies the user's Neon Auth session and
workspace permissions. These settings apply to staging only; production
configuration remains untouched. The preview URL is public. Its connected
staging workspace accepts real-information submissions from one allowlisted
account in a private, unmonitored mode. Other visitors cannot submit.

Connected staging route checks returned HTTP 200 for `/`, `/report`, `/help`,
`/about`, `/partners`, and `/pilot`. The protected intake-status endpoint
reports `mode=real` and `partnerDemo=true`. The connected UI defaults to Neon
and accurately describes its one-account limits. A signed-in synthetic report
was submitted and removed end to end; the refreshed reviewer workspace showed
no remaining reports. No real case information or photos were used. The separate owner-run preview passed a
fictional report-to-review workflow in one browser tab; that in-memory result
does not prove connected staging behavior. See `TESTING-RESULTS.md`.

Translation preparation is not enabled on the Neon path. Staging has no
current-hash Swahili cache: the eight legacy rows are stale and excluded from
import. Do not promise non-English UI until reviewed translations and their
Neon-serving path are implemented.

`neon.ts` schedules hourly cleanup through the authenticated Neon Function
Trigger on `/scheduled-retention`. For local or alternate hosts,
`POST /api/public/retention` accepts the server-only
`WHISPERS_RETENTION_SECRET` as a bearer token. The deployed Function records the latest attempt and latest success separately
for manual and scheduled runs in `public.whispers_retention_status`. Compare
the two timestamps to detect a failed attempt and check that scheduled
successes continue hourly. The table contains no report IDs or text.
Verify that successful runs are monitored before any broader release.

Historical cleanup note: five fictional reports and three photo copies were
deleted during migration work. The Lovable project and its Supabase database
were subsequently deleted on 2 December 2026; see
`docs/migration/lovable-exit.md`. Do not re-import the deleted reports.
