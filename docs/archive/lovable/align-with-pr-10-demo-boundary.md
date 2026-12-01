# Align this project with the GitHub PR #10 demo boundary (review only)

Archived from the Lovable project `.lovable/plan.md` at commit `4d14db2`. Historical record only; superseded by the Neon branch on `main`.

## Verdict
This Lovable project is an outdated, separate copy. Its history does not contain commit 61265da (PR #10), and it still holds the connected-pilot build that PR #10 removed from the public demo.

## Differences found (current files vs PR #10 rule)

| Rule | This project today | Severity |
|---|---|---|
| /pilot is a static explanatory page | `src/routes/pilot.tsx` is a working connected pilot: it saves reports, uploads photos and opens private codes through server operations, and embeds the staff `PilotWorkspace` | High |
| Demo reports stay in browser-tab memory | `src/routes/report.review.tsx` and `report.sent.tsx` can send report text and photos to server operations once the fictional box is ticked ("Save fictional report to Cloud") | High |
| /review/sign-in offers only fictional demo roles, no backend query, no external sign-in | `src/routes/review.sign-in.tsx` queries the backend for the session and offers "Sign in with Google" and "Sign in with Lovable", redirecting to /pilot | High |
| Reviewer shell has no connected-pilot link | `src/components/whispers/StaffShell.tsx` line 40 links to /pilot ("Connected pilot") | Medium |
| Home/help/privacy/report wording must not imply Cloud storage | `src/routes/help.tsx` lines 29, 35, 39-41 describe Cloud saving, Cloud photos, Cloud retention and Cloud limits; `CitizenShell.tsx` shows a "Connected pilot" banner; /pilot head metadata says "Verify connected report storage" | Medium |
| Production and connected staging untouched | No changes made in this review; nothing published | n/a |

Also still present and outside the PR #10 boundary: voice processing and interface translation send requests to app services (no report text in translation), the staff invitation and pilot server code, and Cloud database migrations including the unapplied proposal.

Not checked: there is no separate privacy route here (privacy content lives in help); home page wording showed no Cloud mention in the search.

## Safe plan for later (no changes now)
1. Bring PR #10 in from GitHub as the source of truth instead of re-creating it by hand, after confirming which branch this project should follow.
2. If merging is not possible, port only these files to match PR #10: `pilot.tsx` (static page), `review.sign-in.tsx` (fictional role picker), `StaffShell.tsx` (remove link), `report.review.tsx` / `report.sent.tsx` (remove connected path), `help.tsx` and `CitizenShell.tsx` wording, and the translation catalog.
3. Leave server code, migrations and Cloud data in place but unreachable from the public demo until a decision is made; do not delete backend data or accounts.
4. Add tests: the report flow makes no server calls; the sign-in page renders no external providers; the staff shell has no /pilot link.
5. Verify in the browser signed-out, then re-check the wording on home, help and report pages before any publish.
