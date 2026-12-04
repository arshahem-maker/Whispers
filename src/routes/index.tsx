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
      { title: CONNECTED_BACKEND ? "Whispers — Fictional public demo" : "Whispers — Share what’s happening around you" },
      { name: "description", content: CONNECTED_BACKEND
        ? "Explore Whispers using fictional information in a separate browser-only demo. Public reporting is closed; no real reports are accepted."
        : "Explore a fictional Whispers reporting demo. No live response team receives reports from this demo." },
      { property: "og:title", content: CONNECTED_BACKEND ? "Whispers — Fictional public demo" : "Whispers — Share what’s happening around you" },
      { property: "og:description", content: CONNECTED_BACKEND
        ? "Explore Whispers using fictional information in a separate browser-only demo. Public reporting is closed; no real reports are accepted."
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
          <h1 className="mt-8 text-xl">{CONNECTED_BACKEND ? tr("Explore the Whispers fictional demo") : t("home.title")}</h1>
          <p className="mt-10 text-muted-foreground text-base max-w-sm">{CONNECTED_BACKEND
            ? tr("Try the separate browser-only demo with fictional information. It is not connected to Neon and does not accept real reports. Anyone can send a report to the connected service without an account.")
            : t("home.lede")}</p>
        </div>
        <div className="mt-4 grid gap-2">
          {CONNECTED_BACKEND ? (
            <>
              <a href={PUBLIC_DEMO_URL} className="btn btn-primary btn-sm w-full">{tr("Try the fictional public demo")}</a>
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
            ? [tr("Enter a clearly fictional scenario."), tr("Explore the simulated review and receipt."), tr("Nothing is sent to a live response team.")]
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
              ? tr("The public link opens a separate, browser-only fictional demo. It is not connected to Neon and does not accept real reports. Anyone can send a report to the connected service without an account. This is not an emergency response service.")
              : t("home.privacy")}</p>
          <Link to="/help" hash="privacy" className="btn-ghost inline-flex items-center !px-0 !min-h-0 mt-1 text-sm">{t("home.privacyLink")}</Link>
        </div>
        {!DEMO_CONTROLS_ENABLED && <Link to="/partners" className="btn btn-secondary w-full mt-4">{tr("For organizations: discuss an evaluation")}</Link>}
        <p className="mt-4 hint text-sm">{t("home.notEmergency")}</p>
      </section>
    </CitizenShell>
  );
}
