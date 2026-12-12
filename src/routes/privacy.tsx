import { createFileRoute } from "@tanstack/react-router";
import { CitizenShell } from "@/components/whispers/CitizenShell";
import { tr, useTranslationVersion } from "@/lib/whispers/translation";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy notice — Whispers" },
      { name: "description", content: "How Whispers handles reports, private codes, photos, retention and hosting." },
      { property: "og:title", content: "Privacy notice — Whispers" },
      { property: "og:description", content: "How Whispers handles reports, private codes, photos, retention and hosting." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PrivacyNotice,
});

const SECTIONS: { title: string; paragraphs: string[]; items?: string[] }[] = [
  {
    title: "Who is responsible for your data",
    paragraphs: [
      "Arsh Ahmed, an individual based in Milan, Italy, operates the Whispers service and is the data controller.",
      "Privacy contact: arshahem@gmail.com.",
    ],
  },
  {
    title: "What we collect when you send a report",
    paragraphs: [
      "When you send a report, we store:",
    ],
    items: [
      "the report text you write (10 to 2,000 characters);",
      "a category, how you know about the event, a country (Ukraine, Chad, other, or not shared), an area identifier (up to 60 characters), a time bucket, and optional impact tags;",
      "whether you allow a short public summary (you choose this);",
      "a confirmation that you have read this notice;",
      "a private code generated in your browser. Only a one-way SHA-256 hash of the code is stored, never the code itself.",
      "If you send a report without signing in, no account identity is attached to it. Reports are rate-limited using a random browser key and a hashed network address. The browser key is sent to the service for this limit and is stored in the database quota records. It is not stored with the report. The network address is not stored with the report.",
    ],
  },
  {
    title: "Photos",
    paragraphs: [
      "In connected reporting you can add up to three photos to a report. Photos are stored in private object storage and are read only by staff with access to that report, using short-lived access that is revoked when the page closes.",
      "Photos cannot be attached to partner-demonstration reports. What a photo shows can identify people or places, so do not upload images of people, or of anything that identifies you or someone else, unless you are sure it is safe to do so.",
    ],
  },
  {
    title: "Names and contact details",
    paragraphs: [
      "We do not ask for your name or contact details. Please do not put them in the report text or in photos.",
    ],
  },
  {
    title: "Why and on what basis we use it",
    paragraphs: [
      "Purpose: to receive, keep and review reports so that reviewed information can be published in a form that does not expose sources.",
      "Legal basis under the GDPR: legitimate interest (Article 6(1)(f)). The reasoning is set out in the legitimate interest assessment held by the controller. You may object to this processing at any time (Article 21); see “Your rights” below.",
    ],
  },
  {
    title: "Where it is kept",
    paragraphs: [
      "The application is served by Cloudflare Workers.",
      "Reports, staff records and audit records are stored in a Neon Postgres database in the Frankfurt (eu-central-1) region, in both the production and staging projects. Private photos are stored in Neon Object Storage in the same region.",
      "Staff sign in through Neon Auth.",
      "Error reports are sent to Sentry (hosted in the United States) so that faults can be fixed. Error reports contain the name of the operation that failed and the error message. They do not contain report text, photos, private codes or connection details.",
    ],
  },
  {
    title: "How long we keep it",
    paragraphs: [
      "A report is kept for 30 days after it is submitted, unless it has been extended.",
      "An administrator may extend a report once, by recording a reason and a new review date no more than 30 days ahead. A report cannot be extended a second time.",
      "When a report expires or is removed, its text, records and any photos are deleted. Photo deletion is retried until it succeeds.",
      "Removed and revoked reports keep no report text. They are deleted from the record 12 months after revocation.",
      "Audit records of staff actions are kept for 24 months.",
      "Backups and hosting logs follow the provider settings described in the Cloudflare and Neon data processing agreements linked below.",
    ],
  },
  {
    title: "Who can see it",
    paragraphs: [
      "Only staff with access to the workspace a report belongs to can read it: reviewers and experts assigned to it, and administrators of that workspace.",
      "A public update is published only after a reviewer has approved it. It includes only the approved summary, never the report text.",
    ],
  },
  {
    title: "Sharing",
    paragraphs: [
      "We do not sell your data.",
      "We do not send report text to any AI service.",
      "Hosting and infrastructure providers process data on our behalf under their data processing agreements: Cloudflare (https://www.cloudflare.com/cloudflare-customer-dpa/), Neon (https://neon.tech/dpa) and Sentry for error reports (https://sentry.io/legal/dpa/).",
    ],
  },
  {
    title: "Your rights",
    paragraphs: [
      "Under the GDPR you have the right to access your data, to have it corrected or erased, to restrict its processing, to object to processing based on legitimate interest, to receive a copy in a portable form, and to complain to a supervisory authority. In Italy that authority is the Garante per la protezione dei dati personali.",
      "To use these rights, use your private code where the service allows it (for example, to request removal), or write to arshahem@gmail.com. We may need to confirm that a request relates to your report, so we will ask for your private code.",
    ],
  },
  {
    title: "Your choices",
    paragraphs: [],
    items: [
      "You can ask for a report to be removed using your private code.",
      "You can choose whether a short summary may be published.",
      "You do not have to give a name.",
    ],
  },
  {
    title: "What this service is not",
    paragraphs: [
      "This is not an emergency service. If you are in immediate danger, contact your local emergency number. In Italy and across the EU that is 112.",
      "Reports are read by the owner and by any reviewers or experts the owner has invited to a workspace. No response time is guaranteed.",
    ],
  },
  {
    title: "Changes",
    paragraphs: [
      "Changes are published on this page with a new date. Where a change affects how existing reports are used, the existing reporter cannot be contacted; the notice will say so.",
      "Last updated: 4 December 2026.",
    ],
  },
];

function PrivacyNotice() {
  useTranslationVersion();
  return (
    <CitizenShell>
      <h1>{tr("Privacy notice")}</h1>
      <p className="hint mt-2">{tr("This notice explains what Whispers keeps, why, for how long, and who can see it. English is the authoritative version.")}</p>
      <div className="mt-6 grid min-w-0 gap-6 [overflow-wrap:anywhere]">
        {SECTIONS.map((section) => (
          <section key={section.title}>
            <h2 className="label mb-2">{tr(section.title)}</h2>
            {section.paragraphs.map((p) => (
              <p key={p} className="mt-2">{tr(p)}</p>
            ))}
            {section.items && (
              <ul className="mt-2 list-disc pl-6">
                {section.items.map((item) => (
                  <li key={item}>{tr(item)}</li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
    </CitizenShell>
  );
}
