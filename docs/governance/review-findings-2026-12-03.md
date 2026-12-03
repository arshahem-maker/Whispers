# Review findings, 3 December 2026

Scope: the three governance drafts (operator record, monitoring procedure, privacy notice draft) checked against the code, plus the open problems they raised.

| # | Finding | Evidence | Resolution |
|---|---|---|---|
| 1 | The help text said a report could be extended "once", but the code allowed repeated extensions, so retention had no real limit. | `whispers_extend_retention` in migration 0006 has no extension count. Help text in `src/routes/help.tsx` and the interface catalogue. | Migration 0015 refuses a second extension, counting `extend` rows in the audit log inside the row lock. Pilot test asserts the refusal. Help text is now accurate and unchanged. |
| 2 | The privacy notice said photos are not accepted, but the server has a photo upload path for existing reports. | `handleNeonPhoto` in `src/integrations/neon/photo-upload.server.ts`. `uploadNeonPilot` blocks partner-demo reports. No citizen client calls the endpoint. | Notice now states what the build does, and that the notice must be updated before the path is exposed. Not a code change. |
| 3 | Production migration list did not include the retention change. | `scripts/migrate-neon-production.mjs` | Added 0015. Migration 0014 (public demo table) is intentionally left out of the production list, as it was before. |
| 4 | Extension limit was not tested in CI. | `scripts/test-pilot-db.sql` | Added a second-extension assertion. Run locally against Postgres 17: passes with 0015, and fails without it on exactly that assertion. |
| 5 | `test-neon-db.sh` does not apply migration 0014. | `scripts/test-neon-db.sh` loop list | Not changed here. `test-neon-import.sh` applies the full list through `migrate-neon.mjs`, so 0014 is covered there. |
| 6 | Owner facts are still missing: legal entity, privacy contact, monitoring owner and times, emergency route, backup and audit-log retention, production data location, whether sale of data is excluded. | Drafts marked OWNER TO CONFIRM | Not fixable from the code. Owner must supply. |

Local verification: all 17 migrations apply in order on Postgres 17 through `scripts/migrate-neon.mjs`. CI runs the same pilot test under Docker.
