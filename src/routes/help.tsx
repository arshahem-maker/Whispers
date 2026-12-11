import { tr, useTranslationVersion } from "@/lib/whispers/translation";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CitizenShell } from "@/components/whispers/CitizenShell";
import { CONNECTED_BACKEND, DEMO_CONTROLS_ENABLED, DEMO_ONLY_BUILD } from "@/lib/whispers/context";
import { t } from "@/lib/whispers/i18n";
import {
  OPERATOR,
  OPERATOR_ABOUT_NOTE,
  OPERATOR_CONTACT_LABEL,
  OPERATOR_PURPOSE_LABEL,
  OPERATOR_RECEIPT_NOTE,
} from "@/lib/whispers/operator";

export const Route = createFileRoute("/help")({
  head: () => ({
    meta: [
      { title: "Help and privacy — Whispers" },
      { name: "description", content: DEMO_ONLY_BUILD ? "How the Whispers browser-only demo works and its privacy limitations." : CONNECTED_BACKEND ? "How public Whispers reports are submitted, accessed, stored and removed." : "What the Whispers demo does, what it cannot guarantee, and how to request removal." },
      { property: "og:title", content: "Help and privacy — Whispers" },
      { property: "og:description", content: DEMO_ONLY_BUILD ? "How the Whispers browser-only demo works and its privacy limitations." : CONNECTED_BACKEND ? "How public Whispers reports are submitted, accessed, stored and removed." : "What the Whispers demo does and what it cannot guarantee." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Help,
});

const QA: { id?: string; q: string; a: string; more?: string }[] = [
  { id: "use", q: tr("Who receives my report?"), a: DEMO_ONLY_BUILD ? tr("This isolated demonstration does not send reports to anyone. Fictional reports stay in this browser tab and are cleared when the demo is reset or refreshed. No live team receives or monitors them.") : CONNECTED_BACKEND ? tr("Anyone can submit a report without an account. Submissions are stored privately in Neon and can be read by authorized reviewers. Reports are not automatically published. Staff review them when available, but no response is guaranteed and nobody is dispatched.") : tr("This browser demonstration uses fictional information only. Reports stay in this browser tab and are cleared when it is reset or refreshed. It is not continuously monitored, has no response commitment, and is not an emergency service."),
    ...(DEMO_ONLY_BUILD || !CONNECTED_BACKEND ? { more: tr(OPERATOR_RECEIPT_NOTE) } : {}) },
  { q: tr("Do I need to give my name?"), a: DEMO_ONLY_BUILD ? tr("No account or name is needed for this browser-only demo. Use fictional information. Your device, network, or hosting service may still keep technical connection records.") : tr("No account or name is required to submit a report. An optional private code lets you check your report later. Your device, network, hosting service, or report details could still identify you or someone else.") },
  { id: "privacy", q: tr("Can this app guarantee anonymity?"), a: DEMO_ONLY_BUILD ? tr("No. This is a browser-only fictional demonstration, not an anonymous reporting channel. Your device, network, or hosting service may keep connection records. Do not enter real or sensitive information.") : tr("No. A report can be sent without an account, but your network connection, device, hosting records, or report details may identify you or someone else. The service uses a temporary hashed address for rate limits. Whispers does not provide guaranteed anonymity."),
    more: DEMO_ONLY_BUILD ? tr("The report text stays in this browser tab and is not sent to the app server. The hosting service and your internet provider may still keep connection records; the demo cannot control those records.") : tr("Connections use HTTPS, which protects content in transit. The service running Whispers can read reports so that people can review them — this is not end-to-end encryption. Internet providers and hosting services may keep their own records, such as connection logs, that this app does not control.") },
  { q: tr("What should I avoid including?"), a: tr("Names, phone numbers, exact addresses, and anything that points to you or someone else. A broad area is enough.") },
  { q: tr("How do I check for a reply?"), a: DEMO_ONLY_BUILD ? tr("The demo simulates follow-up in this browser tab. No person or response team receives the report or sends a real reply.") : CONNECTED_BACKEND ? tr("Use your private code to check your report. Staff review reports when available, but no one continuously monitors submissions and no response is guaranteed.") : tr("The fictional demo simulates follow-up. It is not continuously monitored and offers no response commitment.") },
  { q: tr("What if I lose the code?"), a: tr("We cannot recover it. Anyone with the code can open your report, so keep it somewhere safe or don’t keep it at all.") },
  { q: tr("Does a report bring emergency help?"), a: tr("No. This is not an emergency response service, and nobody is dispatched because of a report.") },
  { q: tr("What happens to photos?"), a: DEMO_ONLY_BUILD ? tr("Use fictional demonstration images only. The browser-only demo does not send photos to a server.") : CONNECTED_BACKEND ? tr("The connected report form accepts up to three processed photos. Images may identify people or places. Do not upload images that could put anyone at risk.") : tr("Photos are available only for fictional demonstration data."),
    more: DEMO_ONLY_BUILD ? tr("What a photo shows can still identify people or places. Keep real-person images and sensitive details out of this demo.") : tr("Photos are reprocessed before storage, but visible content can still identify people or places. Do not upload images that could put anyone at risk.") },
  ...(!DEMO_ONLY_BUILD ? [{ q: tr("How long are Cloud test reports kept?"), a: tr("The staging database is configured to expire private reports after 30 days. An administrator can record a reason and extend access once, for up to another 30 days. Scheduled cleanup removes expired records and retries private-photo deletion after failures. This is not a complete retention policy: backups and hosting records have separate retention, and those periods still need operator review.") }] : []),
  ...(!DEMO_ONLY_BUILD ? [{ q: tr("What request information is kept?"), a: tr("Cloud submissions and private-code lookups use pseudonymous rate-limit records rather than storing raw network addresses or report codes in those records. Daily cleanup removes old limit records. Hosting services may keep their own connection records.") }] : []),
  { q: tr("How do I request removal?"), a: DEMO_ONLY_BUILD ? tr("Reports exist only in this tab’s memory. Refreshing or resetting the demo clears them; there is no server copy to request removal from.") : tr("Open your report with your code and choose “Request removal”. Your code stops working once removal is done."),
    more: DEMO_ONLY_BUILD ? tr("Any browser or network connection records are outside this app and cannot be removed from here.") : tr("Copies in backups may remain for a period, and a reviewed public summary that was already published may stay as published.") },
  { q: tr("What happens when I press Leave?"), a: t("leave.note"), more: tr("It clears your draft, code and replies from this page’s memory and shows a neutral page. It does not erase your clipboard, downloads or records kept by your device or network.") },
  { q: tr("Can I use the app with a weak connection?"), a: tr("Yes, it is kept small. If sending fails, your draft stays on the page while it is open and you can try again. Drafts are not saved to the device.") },
];

function Help() {
  useTranslationVersion();
  return (
    <CitizenShell>
      <h1>{t("help.title")}</h1>
      <div className="mt-6 grid gap-3">
        {QA.map((x) => (
          <details key={tr(x.q)} id={x.id} className="card p-5 group" open={x.id === "privacy"}>
            <summary className="cursor-pointer font-semibold list-none flex justify-between gap-3 min-h-8 items-center">
              {tr(x.q)}<span aria-hidden className="text-primary group-open:rotate-45 transition-transform">+</span>
            </summary>
            <p className="mt-3">{tr(x.a)}</p>
            {x.more && <p className="mt-2 hint">{tr(x.more)}</p>}
          </details>
        ))}
      </div>
      <p className="mt-8 hint">{tr("Don’t put yourself at risk to report. Only share what you already know and can safely provide.")}</p>
      <div className="mt-8 border-t pt-6">
        <h2 className="label mb-2">{tr("About")}</h2>
        <p className="hint">{tr(CONNECTED_BACKEND
        ? "Whispers is a reporting application with a live Neon backend. Anyone can send a report without an account. Authorized reviewers can read submissions, but no response is guaranteed. This is not an emergency response service."
          : "Whispers is an early-stage humanitarian reporting and review prototype. The browser demonstration uses fictional information only. This is not an emergency response service.")}</p>
        <p className="hint mt-2">{tr(CONNECTED_BACKEND
          ? "Whispers is operated by the project owner. The privacy notice identifies the data controller and contact details."
          : OPERATOR_ABOUT_NOTE)}</p>
        <p className="hint mt-2"><Link to="/privacy" className="underline">{tr("Read the full privacy notice")}</Link></p>
        <p className="hint mt-2">{tr(OPERATOR_PURPOSE_LABEL)} {tr(OPERATOR.purpose)}</p>
        <p className="hint mt-2">{tr(OPERATOR_CONTACT_LABEL)} <a className="underline" href={`mailto:${OPERATOR.contact}`}>{OPERATOR.contact}</a></p>
        {DEMO_CONTROLS_ENABLED && <Link to="/about" className="btn-ghost !px-0 mt-2 inline-flex">{tr("Demo controls")}</Link>}
        <Link to="/partners" className="btn-ghost !px-0 mt-2 inline-flex">{tr("For organizations")}</Link>
      </div>
    </CitizenShell>
  );
}
