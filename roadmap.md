# Whispers release roadmap

**Current status reviewed 9 December 2026.** This roadmap's current section is refreshed against the maintained GitHub `main` branch and live production/staging services. The detailed dated material below is retained as historical evidence and must not be used as current operational guidance. For the full deployment ledger and work history, see [progress.md](progress.md); the project README contains the concise live status.

## Current state — 9 December 2026

- GitHub `main` is synchronized with `origin/main`; the working tree is clean. Cloudflare production Worker `102e7056-cd20-4faa-a270-71ad401c254d`, built from application source commit `3ac949d7c5a15398b9652676c486096216014660`, serves 100% of traffic. Production Neon `whispersapi` deployment #16 is active, and the saved software-verification report lookup returned “Received.”
- Production `/report` accepts anonymous reports into Neon for authorized review. Reports are not automatically published, no response is guaranteed, and Whispers is not an emergency service. A separate public staging page stores only predefined fictional test scenarios with 24-hour expiry.
- `/sitemap.xml` returns 200 as XML and is declared in `robots.txt`. The response has `Cache-Control: no-store` and one `X-Robots-Tag: noindex, nofollow`; `/`, `/report`, `/robots.txt`, and `/sitemap.xml` all returned 200 after deploy. Search indexing remains disabled.
- Voice reporting and interface translation remain unavailable in Neon mode. The two voice API routes return HTTP 503; there is no microphone/recording UI, audio upload, transcription path, or Workers AI binding. See [the provider and voice readiness plan](docs/migration/voice-translation-provider.md).
- Human testing by an independent person, a custom domain, and search indexing remain future work. The staging synthetic submission was confirmed stored on 9 December and expires automatically.

## Historical snapshot — 26 November 2026 (superseded)

- The Neon implementation from `staging/neon` was merged into GitHub `main` via PR #2 on 26 November 2026 (merge commit `43d890b`). On 26 November, the staging preview was refreshed from the connected-build candidate and served Cloudflare version `1103ea61`; its route and header checks are recorded in `TESTING-RESULTS.md`. The separate production Worker was not changed.
- Owner-run demo safeguards were later merged from `staging/neon` via [PR #8](https://github.com/arshahem-maker/Whispers/pull/8) as `988e1cd`; GitHub Verify passed on the merge commit in [run 45802150296](https://github.com/arshahem-maker/Whispers/actions/runs/45802150296). The isolated preview is built from source revision `2d2976c` and does not deploy production.
- GitHub Verify passed on the earlier application revision `c26ca44` in runs [45788162408](https://github.com/arshahem-maker/Whispers/actions/runs/45788162408) and [45788154662](https://github.com/arshahem-maker/Whispers/actions/runs/45788154662). The connected-build refresh is merged as `fbbea2e`; both GitHub Verify runs passed in [45820730292](https://github.com/arshahem-maker/Whispers/actions/runs/45820730292) and [45820739893](https://github.com/arshahem-maker/Whispers/actions/runs/45820739893).
- The Cloudflare staging preview is public to anyone who has the URL and is marked `noindex`; the site itself is not access-controlled. The connected build now defaults to Neon rather than its browser-only fictional path. The partner-demo real-information flag is on only for the one verified, allowlisted account; it keeps reports private, blocks photos and public sharing, and does not provide monitoring or response. Other visitors cannot submit.
- The project owner is the temporary operator and presenter for synthetic demonstrations. The separate owner-run preview is at <https://owner-demo-whispers-neon-pilot.whispers-by-arsh.workers.dev>; it has a dedicated build without Neon bindings or secrets, cannot select cloud submission, and keeps demo records in browser memory.
- The owner-run preview passed a synthetic report-to-review flow in one browser tab, including assignment and an internal note that explicitly says no evidence review occurred. This does not prove connected staging submission, response, removal, private-photo authorization, retention, or recovery flows.
- Full release intake remains gated, and production intake is unchanged. A synthetic connected submission-to-removal flow passed, but no real case data was used. Staging is not anonymous public intake, and private-media and response workflows remain unavailable.
- Cloudflare Worker HTML now uses per-response CSP nonces for script tags; `/`, `/partners`, `/help`, `/report`, and `/pilot` were checked for matching header/body nonces. Inline styles remain allowed. This is a security hardening step, not an independent security review.
- A separate older Cloudflare **production** Worker remains publicly reachable at `whispers-neon-pilot.whispers-by-arsh.workers.dev`. It presents the fictional demo; `/partners` returns 404; checked HTML responses lacked CSP, `X-Robots-Tag`, and `Cache-Control`. Its unauthenticated reviewer API returned 401/no-store. This live deployment is not the current staging revision, and there is no reviewed production release configuration or deployment workflow in the repository. Do not invite real reports through it.
- Lovable remains an unpublished legacy copy with its managed Supabase database enabled. It is not the source of truth for this Neon branch. Do not disable it until remaining configuration and historical metadata have a reviewed disposition.
- Translation preparation and voice are unavailable in the Neon app path. Realtime is provisioned but not used by the app. Do not advertise these as available.

## Historical backlog — 26 November 2026 (superseded)

The following lists were part of the 26 November plan. Some items have since
been completed or changed; do not treat them as the current backlog without
checking `progress.md` and the live environment.

### Work that can be completed in code

1. Keep user-facing language accurate for each mode: the owner-run browser demo, one-account restricted real-information staging, and any future organization-backed release.
2. Add partner-evaluation information that does not invite the public to submit cases or collect sensitive details.
3. Privacy notice drafted in `docs/governance/privacy-notice-draft.md` (responsible: Arsh Ahmed). It stays unpublished until the production database region is confirmed, the retention defaults are approved, the legitimate interest assessment is signed, and a qualified legal review is complete.
4. Add a narrow Content Security Policy and remove inline-script allowances when the framework supports safe per-response nonces.
5. Add isolated synthetic end-to-end checks for submission, reviewer scoping, removal, scheduled expiry, and restore. Never use real case information as test data.
6. Keep CI and test results tied to the exact current commit. Distinguish the owner-run synthetic browser flow from the Neon-backed staging service; do not describe staging as open public or organization-backed operations.

### Work requiring a responsible human or external account

1. Legal operator confirmed by the owner (3 December 2026): Arsh Ahmed, an individual based in Milan, Italy, responsible for the service. Recorded in `docs/governance/operator-and-responsibility.md`. Privacy contact confirmed (arshahem@gmail.com, owner-approved for now). Legal basis: legitimate interest, assessed and signed in `docs/governance/legitimate-interest-assessment.md` (3 December 2026). Processor agreements: Cloudflare and Neon, accepted by the owner. Production database region confirmed: eu-central-1 (Frankfurt), same as staging. Legal review of privacy notice: completed (3 December 2026). Still open: the retention defaults in `docs/governance/retention-defaults.md`, which need owner approval and implementation.
2. Monitoring and response described as it actually runs (3 December 2026): the owner and invited reviewers and experts read reports when they are able to, with no response-time promise. The published text must say so, and say that the platform is not an emergency service. Recorded in `docs/governance/monitoring-and-response.md`. Staging is not open for other people to submit.
3. Owner decision, 3 December 2026: independent legal/privacy, safeguarding, security and operational reviews, the named-operator requirement and the two-independent-reviewer requirement are no longer needed before real intake. Machine translation of the interface needs no human review. The release gate in `src/integrations/neon/live-intake.server.ts` now requires only the server enable flag and an administrator's switch. Intake stays closed by default because the flag is off in `neon.ts`.
4. Decide whether the product requires verified accounts, anonymous intake, or organization-managed access. Build and test the selected model before expanding the tester allowlist.
5. Rotate the Google OAuth client secret that was shared in conversation history, update the Neon Auth provider, and confirm sign-in still works. Credential entry and final submission must be completed by the account owner in Google/Neon settings.
6. Configure and test production OAuth and production services separately. Do not use staging verification as production approval.
7. Complete a recovery rehearsal for database data and private objects, and set alerts for retention failures and service limits.
8. Reconcile the legacy Lovable/Supabase project and its remaining metadata/settings before retirement.

## Humanitarian data-responsibility reference

For partner evaluation, use the current [OCHA Data Responsibility Guidelines](https://centre.humdata.org/data-policy/) and the [ICRC Handbook on Data Protection in Humanitarian Action](https://www.icrc.org/en/data-protection-humanitarian-action). They emphasize understanding data flows, potential harms, sensitivity, sharing safeguards, incident handling, and accountability. Where GDPR applies, its Articles 5 and 13 cover processing principles and information to provide when collecting personal data ([official EUR-Lex text](https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng/)). Applicability and the actual notice must be determined by the responsible operator with qualified advice; this roadmap is not a legal determination.
