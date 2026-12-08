import { tr, useTranslationVersion } from "@/lib/whispers/translation";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CitizenShell } from "@/components/whispers/CitizenShell";
import { CONNECTED_BACKEND, DEMO_CONTROLS_ENABLED } from "@/lib/whispers/context";
import { useWhispers } from "@/lib/whispers/use-whispers";
import { groupCode } from "@/lib/whispers/crypto";
import { FIXTURE_CODES } from "@/lib/whispers/demo-data";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About Whispers" },
      { name: "description", content: "About the deployed Whispers reporting application and its current operating limits." },
      { property: "og:title", content: "About Whispers" },
      { property: "og:description", content: "About the deployed Whispers reporting application and its current operating limits." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: About,
});

function About() {
  useTranslationVersion();
  const { store } = useWhispers();
  if (!DEMO_CONTROLS_ENABLED) return <CitizenShell><h1>{tr("About Whispers")}</h1><p className="mt-3">{tr(CONNECTED_BACKEND
    ? "Whispers is a live application connected to Neon database and authentication services. Anyone can send a report without an account; the report form shows whether the current intake mode accepts fictional or real information. This is not an emergency response service."
    : "Whispers is an owner-run demonstration. Reports in this build stay in the browser. This is not an emergency or response service.")}</p><Link className="btn btn-secondary mt-5" to="/partners">{tr("For organizations")}</Link></CitizenShell>;
  const me = store.staff(store.actorId);
  return (
    <CitizenShell>
      <h1>{tr("Demo controls")}</h1>
      <p className="mt-2 text-muted-foreground">{tr("For presenters. Switch fictional roles and simulate conditions. This panel exists only with the synthetic demo provider; a connected build has no client-side role switch.")}</p>
      <p className="card p-4 mt-4">Temporary demonstration operator: you, the Whispers project owner. All sample people, staff, reports, expert responses, and outcomes are fictional. Switching roles simulates workflows; it does not represent independent reviewers or completed release approvals.</p>

      <section className="card p-5 mt-6">
        <h2 className="mb-3">{tr("Role")}</h2>
        <p className="hint mb-3">{tr("Current:")}{me ? me.name : "Citizen (no staff role)"}</p>
        <div className="grid gap-2">
          <button className="choice" aria-pressed={!me} onClick={() => store.setDemoActor(null)}>{tr("Citizen (no staff role)")}</button>
          {store.state.staff.map((s) => (
            <button key={s.id} className="choice" aria-pressed={store.actorId === s.id} onClick={() => store.setDemoActor(s.id)}>
              <span className="flex-1">{s.name}</span><span className="chip">{s.roles.join("+")} · {s.contexts.join(",")}</span>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2 mt-4">
          <Link to="/review/reports" className="btn btn-secondary btn-sm">{tr("Open review workspace")}</Link>
          <Link to="/expert/assignments" className="btn btn-secondary btn-sm">{tr("Open expert workspace")}</Link>
        </div>
      </section>

      <section className="card p-5 mt-4">
        <h2 className="mb-3">{tr("Simulate conditions")}</h2>
        <div className="grid gap-2">
          {([["normal", "Normal sending"], ["fail", "Next send fails (draft kept)"], ["timeout_after_accept", "Next send times out after the server accepted it"]] as const).map(([v, l]) => (
            <button key={v} className="choice" aria-pressed={store.network === v} onClick={() => store.setNetworkSimulation(v)}>{l}</button>
          ))}
          <button className="choice" aria-pressed={store.photoSim === "fail_next"} onClick={() => store.toggleNextPhotoFailure()}>
            {tr("Next photo fails processing")}</button>
        </div>
      </section>

      <section className="card p-5 mt-4">
        <h2 className="mb-2">{tr("Fictional fixture codes")}</h2>
        <p className="hint mb-3">{tr("Private codes for two example reports, so presenters can open them. Real codes are never displayed anywhere but to the person who sent the report.")}</p>
        <p className="label">{tr("Awaiting a contributor reply")}</p>
        <p className="font-mono break-all mb-3">{groupCode(FIXTURE_CODES["rp-03"]!)}</p>
        <p className="label">{tr("Removal requested")}</p>
        <p className="font-mono break-all">{groupCode(FIXTURE_CODES["rp-11"]!)}</p>
      </section>

      <section className="card p-5 mt-4">
        <h2 className="mb-2">{tr("Reset")}</h2>
        <p className="hint mb-3">{tr("Demo data is held in this tab’s memory. Refreshing the page or pressing reset restores the original fictional dataset and discards new reports.")}</p>
        <button className="btn btn-secondary btn-sm" onClick={() => window.location.assign("/about")}>{tr("Reset demo")}</button>
      </section>
    </CitizenShell>
  );
}
