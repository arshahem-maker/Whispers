# Privacy notice (DRAFT, NOT FOR PUBLICATION)

This draft describes what the connected Whispers service does, based on the code as of 3 December 2026. It must not be published until the owner confirms the OWNER TO CONFIRM items and a qualified legal review has been completed. This document is not a legal determination.

## Who is responsible
Operator: OWNER TO CONFIRM (legal entity). Responsible person: Arsh Ahmed.
Privacy contact: OWNER TO CONFIRM.

## What we collect when you send a report
- The report text you write (10 to 2,000 characters).
- A category, how you know about the event, a country (Ukraine, Chad, other, or not shared), an area identifier (up to 60 characters), a time bucket, and optional impact tags.
- Whether you allow a short public summary (you choose).
- A confirmation that you have read the notice.
- A private code that you use to return to your report. The code is generated in your browser. Only a one-way hash of it (SHA-256) is stored, never the code itself.

We do not collect your name or contact details through the report form. Do not put them in the text. The citizen interface does not offer photo upload in the connected build, and photos cannot be attached to partner-demo reports. The server has a photo upload path for existing reports; if that path is exposed to citizens, this notice must be updated first. Voice reporting is not available.

## Where it is kept
- The app runs on Cloudflare Workers.
- Reports, staff records and audit records are stored in a Neon Postgres database. The staging database is in the EU (Frankfurt). The production location is OWNER TO CONFIRM.
- Staff sign in through Neon Auth.

## How long we keep it
- A report expires 30 days after it is submitted, unless it has been extended.
- An administrator may extend a report once, by recording a reason and a new review date no more than 30 days ahead. A report cannot be extended a second time (migration 0015).
- Expired reports are removed by scheduled cleanup. Private files, if any, are deleted through a retry queue.
- Backups and hosting logs keep their own retention periods, which are OWNER TO CONFIRM.

## Who can see it
- Only staff with access to the workspace the report belongs to can read it: reviewers and experts assigned to it, and administrators of that workspace.
- We publish a public update only after a reviewer has approved it. Public updates do not include report text beyond the approved summary.

## Your choices
- You can ask for a report to be removed using your private code.
- You can choose whether a short summary may be published.
- You do not have to give a name.

## What we do not do
- OWNER TO CONFIRM: we do not sell your data.
- We do not use your report text with any AI service. Automated processing of reports is not part of the current service.
- We do not respond to emergencies. The platform is not an emergency service.

## Legal basis and rights
OWNER TO CONFIRM after legal review. Where data protection law applies, this section must describe the legal basis for processing and the rights available to you, and how to exercise them.

## Changes
OWNER TO CONFIRM: how and when users are told about changes.
