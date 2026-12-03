# Privacy notice (DRAFT, NOT FOR PUBLICATION)

Based on the code as of 3 December 2026. Not for publication until the OWNER TO CONFIRM items are filled in and a qualified legal review is complete. This draft is not a legal determination.

## Who is responsible for your data
Arsh Ahmed, an individual based in Milan, Italy, operates the Whispers service and is the data controller.
Privacy contact: arshahem@gmail.com.

## What we collect when you send a report
- The report text you write (10 to 2,000 characters).
- A category, how you know about the event, a country (Ukraine, Chad, other, or not shared), an area identifier (up to 60 characters), a time bucket, and optional impact tags.
- Whether you allow a short public summary. You choose this.
- A confirmation that you have read this notice.
- A private code, generated in your browser, that lets you return to your report. Only a one-way hash of the code (SHA-256) is stored, never the code itself.

We do not ask for your name or contact details. Please do not put them in the report text. The citizen interface does not offer photo upload in the connected build, and photos cannot be attached to partner-demo reports. The server has a photo upload path for existing reports; if that path is ever exposed to citizens, this notice will be updated before it is.

## Why and on what basis we use it
Purpose: to receive, keep, and review reports so that reviewed information can be published in a form that does not expose sources.
Legal basis under the GDPR: legitimate interest (Article 6(1)(f)). The reasoning is set out in the legitimate interest assessment. You may object to this processing at any time (Article 21); see Your rights below.

## Where it is kept
- The application runs on Cloudflare Workers.
- Reports, staff records and audit records are stored in a Neon Postgres database. The staging database is in the EU (Frankfurt). The production location is OWNER TO CONFIRM.
- Staff sign in through Neon Auth.

## How long we keep it
- A report expires 30 days after it is submitted, unless it has been extended.
- An administrator may extend a report once, by recording a reason and a new review date no more than 30 days ahead. A report cannot be extended a second time.
- Expired reports are removed by scheduled cleanup. Private files, if any, are deleted through a retry queue.
- Proposed, awaiting owner approval: removed reports keep no report text and are deleted from the record after 12 months; audit records are kept for 24 months. Backups and hosting logs follow the provider settings stated below, once confirmed.

## Who can see it
- Only staff with access to the workspace a report belongs to can read it: reviewers and experts assigned to it, and administrators of that workspace.
- A public update is published only after a reviewer has approved it. It includes only the approved summary, not report text.

## Sharing
- We do not sell your data.
- We do not send report text to any AI service.
- Hosting providers process data on our behalf under their data processing agreements: Cloudflare (https://www.cloudflare.com/cloudflare-customer-dpa/) and Neon (https://neon.tech/dpa).

## Your rights
Under the GDPR you have the right to access your data, to have it corrected or erased, to restrict its processing, to object to processing based on legitimate interest, to receive a copy in a portable form, and to complain to a supervisory authority. In Italy that authority is the Garante per la protezione dei dati personali.
To use these rights, use your private code where the platform allows it (for example, to request removal), or write to arshahem@gmail.com. We may need to confirm that a request relates to your report, so we will ask for your private code.

## Your choices
- You can ask for a report to be removed using your private code.
- You can choose whether a short summary may be published.
- You do not have to give a name.

## What this service is not
- It is not an emergency service. If you are in immediate danger, contact your local emergency number. In Italy and across the EU that is 112.
- Reports are read by the owner and by any reviewers or experts the owner has invited to a workspace. No response time is guaranteed.

## Changes
Changes are published on this site with a new date. Where a change affects how existing reports are used, the existing reporter cannot be contacted; the notice will say so.
