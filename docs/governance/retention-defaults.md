# Retention defaults (PROPOSED, awaiting owner approval)

Each row shows what the code does today, what is proposed, and whether the proposal is implemented. Nothing here takes effect until the owner approves it.

| Data | Current behaviour (code) | Proposed default | Implemented |
|---|---|---|---|
| Report text and form fields | Expires 30 days after submission (migration 0001). Expired reports are removed by scheduled cleanup. | Keep as is. | Yes |
| Extension of a report | One extension, up to 30 days ahead, with a recorded reason (migration 0015). | Keep as is. | Yes |
| Removed or revoked reports | The text is replaced with a removed marker; the record remains. | Keep the record without any report text for 12 months, then delete. | No (text removal yes; the 12-month deletion of the record is not) |
| Private photos (if ever enabled) | Deleted through a retry queue when a report is removed or expires. | Keep as is. | Yes |
| Staff audit log | Kept with no time limit. Contains actor, action and record identifiers, no report text. | Keep for 24 months, then delete. | No |
| Demo submissions (public staging demo only) | Expire after 24 hours (migration 0014). | Keep as is. | Yes |
| Neon backups | Governed by the Neon plan's restore window. Expired reports could be restored from a backup inside that window. | Accept the plan's restore window; state it in the notice once known. | Not applicable |
| Cloudflare request logs | Governed by Cloudflare's own settings. The application writes no report text to logs (no logging calls in server code). | Accept Cloudflare's default; state it in the notice once known. | Not applicable |

Approval: OWNER TO APPROVE. Once approved, the "No" rows become build items.
