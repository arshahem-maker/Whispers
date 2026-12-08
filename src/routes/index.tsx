import { tr, useTranslationVersion } from "@/lib/whispers/translation";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ShieldCheck } from "lucide-react";
import { CitizenShell } from "@/components/whispers/CitizenShell";
import { Wordmark } from "@/components/whispers/Brand";
import { t } from "@/lib/whispers/i18n";
import { CONNECTED_BACKEND, DEMO_CONTROLS_ENABLED, DEMO_ONLY_BUILD } from "@/lib/whispers/context";
import { PUBLIC_DEMO_URL } from "@/lib/whispers/public-demo";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: CONNECTED_BACKEND ? "Whispers — Public reporting" : "Whispers — Share what’s happening around you" },
      { name: "description", content: CONNECTED_BACKEND
        ? "Submit a report to Whispers without an account. Reports are stored for authorized review. Whispers is not an emergency response service."
        : "Explore a fictional Whispers reporting demo. No live response team receives reports from this demo." },
      { property: "og:title", content: CONNECTED_BACKEND ? "Whispers — Public reporting" : "Whispers — Share what’s happening around you" },
      { property: "og:description", content: CONNECTED_BACKEND
        ? "Submit a report to Whispers without an account. Reports are stored for authorized review. Whispers is not an emergency response service."
        : "Explore a fictional Whispers reporting demo. No live response team receives reports from this demo." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Home,
});

function Home() {
  useTranslationVersion();
  return (
    <CitizenShell>
      <section className="pt-4">
        <div className="flex flex-col items-center text-center py-6">
          <Wordmark large />
          <h1 className="mt-8 text-xl">{CONNECTED_BACKEND ? tr("Submit a report to Whispers") : t("home.title")}</h1>
          <p className="mt-10 text-muted-foreground text-base max-w-sm">{CONNECTED_BACKEND
            ? tr("Anyone can submit a report without an account. Reports are stored for authorized review and are not published automatically. No response is guaranteed, and this is not an emergency service.")
            : t("home.lede")}</p>
        </div>
        <div className="mt-4 grid gap-2">
          {CONNECTED_BACKEND ? (
            <>
              <Link to="/report" className="btn btn-primary btn-sm w-full">{tr("Make a report")}</Link>
              <Link to="/check" className="btn btn-secondary btn-sm w-full">{tr("Check a report with its private code")}</Link>
              <a href={PUBLIC_DEMO_URL} className="btn btn-secondary btn-sm w-full">{tr("Try the fictional browser demo")}</a>
              <Link to="/pilot" className="btn btn-secondary btn-sm w-full">{tr("Invited pilot sign-in")}</Link>
            </>
          ) : (
            <>
              <Link to="/report" className="btn btn-primary btn-sm w-full">{t("home.make")}</Link>
              <Link to="/check" className="btn btn-secondary btn-sm w-full">{t("home.check")}</Link>
            </>
          )}
        </div>
        <ol className="mt-6 grid gap-2.5 text-sm">
          {(CONNECTED_BACKEND
            ? [tr("Describe what happened without identifying people."), tr("Save the report and keep its private code."), tr("Authorized reviewers can read it; no response is guaranteed.")]
            : [t("home.step1"), t("home.step2"), t("home.step3")]).map((s, i) => (
            <li key={i} className="flex items-center gap-3">
              <span className="h-7 w-7 shrink-0 rounded-full bg-raised text-primary text-sm font-semibold flex items-center justify-center" aria-hidden>{i + 1}</span>
              <span>{s}</span>
            </li>
          ))}
        </ol>
        <div className="card mt-6 p-4 text-sm">
          <p className="flex gap-2.5"><ShieldCheck className="h-5 w-5 text-primary shrink-0" aria-hidden />{DEMO_ONLY_BUILD
            ? tr("This isolated demonstration has no connected database or staff sign-in. Use fictional information only; reports stay in this browser tab and sample roles and reviews are simulated.")
            : CONNECTED_BACKEND
              ? tr("Anyone can submit without an account. Reports are private and available to authorized reviewers. Do not include names, contact details, or exact addresses. Reports are not automatically published, no response is guaranteed, and this is not an emergency response service.")
              : t("home.privacy")}</p>
          <Link to="/help" hash="privacy" className="btn-ghost inline-flex items-center !px-0 !min-h-0 mt-1 text-sm">{t("home.privacyLink")}</Link>
        </div>
        {!DEMO_CONTROLS_ENABLED && <Link to="/partners" className="btn btn-secondary w-full mt-4">{tr("For organizations: discuss an evaluation")}</Link>}
        <p className="mt-4 hint text-sm">{t("home.notEmergency")}</p>
      </section>
    </CitizenShell>
  );
}
