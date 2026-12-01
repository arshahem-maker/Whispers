import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { CitizenShell } from "@/components/whispers/CitizenShell";
import { Button } from "@/components/ui/button";
import { CONNECTED_BACKEND } from "@/lib/whispers/context";
import { useTranslationVersion, tr } from "@/lib/whispers/translation";
import { submitPublicNeonDemo } from "@/lib/whispers/pilot.functions";

const scenarios = [
  { id: "water_point_unavailable", label: "Fictional water point unavailable" },
  { id: "clinic_service_delayed", label: "Fictional clinic service delayed" },
  { id: "shelter_damage", label: "Fictional shelter damage" },
] as const;

type Scenario = (typeof scenarios)[number]["id"];

export const Route = createFileRoute("/neon-demo")({ component: PublicNeonDemo });

function PublicNeonDemo() {
  useTranslationVersion();
  const publicTestAvailable = import.meta.env.MODE === "staging" && CONNECTED_BACKEND;
  const submit = useServerFn(submitPublicNeonDemo);
  const [scenario, setScenario] = useState<Scenario>(scenarios[0].id);
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [receipt, setReceipt] = useState("");
  const [error, setError] = useState("");

  async function send() {
    setError("");
    setReceipt("");
    if (!confirmed) {
      setError("Confirm that this is a fictional system test.");
      return;
    }
    setBusy(true);
    try {
      const saved = await submit({ data: { scenario } });
      setReceipt(saved.receipt);
      setConfirmed(false);
    } catch {
      setError("The test submission could not be saved. Please try again later.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <CitizenShell>
      <h1>{tr("Public Neon storage test")}</h1>
      {!publicTestAvailable ? (
        <p className="card p-4 mt-4">{tr("This test is available only in the connected staging environment.")}</p>
      ) : <>
        <p className="card p-4 mt-4">
          {tr("This page stores one of three predefined fictional test scenarios in a separate Neon staging table. It cannot accept a real report or any free-text, name, contact detail, exact location, or photo. Test entries are scheduled for automatic deletion after 24 hours. A temporary keyed hash of your network address is used for rate limits; the app does not save the raw address in these demo tables. This is not an emergency service and no response will be sent.")}
        </p>
        <fieldset className="grid gap-3 mt-6" disabled={busy || Boolean(receipt)}>
          <legend className="label mb-2">{tr("Choose a fictional scenario")}</legend>
          {scenarios.map((option) => (
            <label key={option.id} className="choice">
              <input
                type="radio"
                name="scenario"
                value={option.id}
                checked={scenario === option.id}
                onChange={() => setScenario(option.id)}
              />
              <span>{tr(option.label)}</span>
            </label>
          ))}
        </fieldset>
        {!receipt && <label className="flex items-start gap-3 mt-5 text-sm">
          <input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} />
          <span>{tr("I understand this sends a fictional test scenario to Neon staging, not a real report.")}</span>
        </label>}
        <div className="mt-5 grid gap-3">
          {!receipt && <Button onClick={() => void send()} disabled={busy}>
            {busy ? tr("Saving test submission…") : tr("Save test submission to Neon")}
          </Button>}
          {receipt && <p role="status" className="card p-4">
            {tr("Test submission stored in Neon staging. Reference:")} <code>{receipt}</code>
          </p>}
          {error && <p role="alert" className="text-destructive">{tr(error)}</p>}
          <Link to="/report" className="btn btn-secondary w-full">{tr("Back to reporting information")}</Link>
        </div>
      </>}
    </CitizenShell>
  );
}
