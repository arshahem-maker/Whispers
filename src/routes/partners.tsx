import { createFileRoute, Link } from "@tanstack/react-router";
import { CitizenShell } from "@/components/whispers/CitizenShell";
import { CONNECTED_BACKEND } from "@/lib/whispers/context";
import { PUBLIC_DEMO_URL } from "@/lib/whispers/public-demo";
import { tr } from "@/lib/whispers/translation";

export const Route = createFileRoute("/partners")({
  head: () => ({
    meta: [
      { title: "For humanitarian organizations — Whispers" },
      { name: "description", content: "Review the deployed Whispers reporting application and discuss a partner evaluation. Reports are not an emergency response service." },
      { property: "og:title", content: "For humanitarian organizations — Whispers" },
      { property: "og:description", content: "Review the deployed Whispers reporting application and discuss a partner evaluation. Reports are not an emergency response service." },
    ],
  }),
  component: Partners,
});

function Partners() {
  const subject = encodeURIComponent("Whispers partner evaluation");
  return (
    <CitizenShell>
      <h1>{"For humanitarian organizations"}</h1>
      <p className="mt-3 text-muted-foreground">
        Whispers is a deployed reporting application being prepared for evaluation with humanitarian organizations and companies. We welcome discussion about intended users, safe operating arrangements, and what a partner-led pilot would require.
      </p>

      <section className="card p-5 mt-6" aria-labelledby="status-title">
        <h2 id="status-title">Current status</h2>
        <ul className="mt-3 grid gap-2 list-disc pl-5">
          <li>This is an owner-run demonstration. The account owner is the temporary presenter and operator.</li>
          <li>The public demo accepts fictional information only. It runs separately in the browser and is not connected to Neon; refreshing or closing it clears its demo reports.</li>
          <li>Reviewer and expert roles are simulated in the owner-run demo; they do not represent independent people or real approvals.</li>
          {CONNECTED_BACKEND && <li>Anyone can submit a report without an account. Reports are stored privately for authorized review. No organization partnership, endorsement, continuous monitoring, or response commitment is in place.</li>}
          <li>No live humanitarian team monitors these demonstrations or promises a response.</li>
          <li>This is not an emergency, protection, or aid-delivery channel. Do not submit real case details, names, exact locations, photos, or urgent requests.</li>
          <li>No organization partnership or endorsement is implied.</li>
        </ul>
      </section>

      <section className="card p-5 mt-6" aria-labelledby="demo-title">
        <h2 id="demo-title">Try the public demo</h2>
        <p className="mt-2">Use only made-up information. The browser-only demonstration does not send reports to the connected pilot or a response team.</p>
        <a className="btn btn-primary w-full mt-4" href={PUBLIC_DEMO_URL}>Try the fictional public demo</a>
      </section>

      <section className="mt-6" aria-labelledby="discuss-title">
        <h2 id="discuss-title">Discuss an evaluation</h2>
        <p className="mt-2">A conversation can cover intended users, safe operating arrangements, language needs, data protection, and what evidence an organization would need before considering a pilot.</p>
        <p className="hint mt-3">Please do not include personal, case, or other sensitive information in an email.</p>
        <a className="btn btn-primary w-full mt-4" href={`mailto:arshahem@gmail.com?subject=${subject}`}>
          Email about a partner evaluation
        </a>
      </section>

      <Link to="/help" className="btn-ghost mt-5 inline-flex">Read the current privacy and safety information</Link>
    </CitizenShell>
  );
}
