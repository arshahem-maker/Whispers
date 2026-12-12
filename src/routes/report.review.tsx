import { tr, useTranslationVersion } from "@/lib/whispers/translation";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { CitizenShell } from "@/components/whispers/CitizenShell";
import { ActionBar, StepHeader } from "@/components/whispers/Form";
import { PhotoEditor } from "@/components/whispers/PhotoEditor";
import { CONNECTED_BACKEND } from "@/lib/whispers/context";
import { useWhispers } from "@/lib/whispers/use-whispers";
import { generatePrivateCode, hashCode, randomId } from "@/lib/whispers/crypto";
import { BASIS_LABEL, CATEGORY_LABEL, IMPACT_LABEL, TIME_LABEL, t } from "@/lib/whispers/i18n";
import { decodeImage, ImageError } from "@/lib/whispers/image";
import { broadAreaLabel } from "@/lib/whispers/locations";
import { ValidationError } from "@/lib/whispers/store";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { pilotIntakeMode, submitAnonymousNeonReport, submitNeonPilotReport } from "@/lib/whispers/pilot.functions";
import { pilotReportSchema } from "@/lib/whispers/pilot-schema";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/report/review")({
  head: () => ({
    meta: [
      { title: "Check your report — Whispers" },
      { name: "description", content: CONNECTED_BACKEND ? "Review your report and the current intake notice before sending it to the connected Whispers pilot." : "Review your fictional report before saving it in the Whispers demonstration." },
      { property: "og:title", content: "Check your report — Whispers" },
      { property: "og:description", content: CONNECTED_BACKEND ? "Review your report and the current intake notice before sending it to the connected Whispers pilot." : "Review your fictional report before saving it in the Whispers demonstration." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Review,
});

function Row({ label, value, edit }: { label: string; value: string; edit: () => void }) {
  useTranslationVersion();
  return (
    <div className="py-4 border-b last:border-b-0 flex gap-3 items-start">
      <div className="flex-1 min-w-0">
        <p className="hint">{label}</p>
        <p className="mt-0.5 whitespace-pre-wrap break-words">{value}</p>
      </div>
      <button className="btn-ghost text-[0.95rem]" onClick={edit} aria-label={`${t("s3.edit")}: ${label}`}>{t("s3.edit")}</button>
    </div>
  );
}

function Review() {
  useTranslationVersion();
  const { draft, setDraft, store, submission, setSubmission } = useWhispers();
  const submitNeonConnected = useServerFn(submitNeonPilotReport);
  const submitAnonymous = useServerFn(submitAnonymousNeonReport);
  const getIntakeMode = useServerFn(pilotIntakeMode);
  const intakeMode = useQuery({ queryKey: ["pilot-intake-mode"], queryFn: () => getIntakeMode(), enabled: CONNECTED_BACKEND, retry: false, staleTime: 10_000 });
  const navigate = useNavigate();
  const [state, setState] = useState<"idle" | "sending" | "failed" | "timeout" | "offline" | "mode-changed">("idle");
  const [ackErr, setAckErr] = useState(false);
  const [fictionalErr, setFictionalErr] = useState(false);
  const [fictionalConfirmed, setFictionalConfirmed] = useState(false);
  const [photoErr, setPhotoErr] = useState<string | null>(null);
  const [editing, setEditing] = useState<ImageBitmap | null>(null);

  useEffect(() => { document.getElementById("step-title")?.focus(); }, []);
  if (draft.text.trim().length < 10 || !draft.basis) {
    return (
      <CitizenShell sensitive>
        <p className="mb-4">{tr("There’s no report draft open.")}</p>
        <Link to="/report" className="btn btn-primary w-full">{t("home.make")}</Link>
      </CitizenShell>
    );
  }

  const pick = async (f: File | undefined) => {
    setPhotoErr(null);
    if (!f) return;
    try { setEditing(await decodeImage(f)); } catch (e) { setPhotoErr(e instanceof ImageError ? e.message : "This photo couldn’t be opened."); }
  };

  const send = async () => {
    if (!draft.ack) { setAckErr(true); document.getElementById("ack")?.focus(); return; }
    if (!CONNECTED_BACKEND && !fictionalConfirmed) { setFictionalErr(true); document.getElementById("fictional-ack")?.focus(); return; }
    if (intakeMode.data?.partnerDemo && draft.photos.length > 0) {
      setPhotoErr("Remove all photos before sending a partner-demo report. Photos are disabled in this mode.");
      return;
    }
    if (typeof navigator !== "undefined" && !navigator.onLine) { setState("offline"); return; }
    setState("sending");
    if (!draft.basis) { setState("failed"); return; }
    const sub = submission ?? { code: generatePrivateCode(), idempotencyKey: randomId("idem"), accepted: false, provider: CONNECTED_BACKEND ? "pilot" as const : "demo" as const };
    if (!submission) setSubmission(sub);
    try {
      const input = {
        codeHash: await hashCode(sub.code), idempotencyKey: sub.idempotencyKey,
        payload: {
          text: draft.text, category: draft.category, knowledgeBasis: draft.basis, countryCode: draft.country ?? "not_shared",
          areaId: draft.area, timeBucket: draft.time ?? "not_sure", impacts: draft.impacts,
          publicSummaryPermission: intakeMode.data?.partnerDemo ? false : draft.publicPermission, acknowledged: draft.ack,
        },
      };
      if (sub.provider === "pilot") {
        const status = await getIntakeMode();
        if (status.mode !== intakeMode.data?.mode || status.partnerDemo !== intakeMode.data?.partnerDemo) {
          await intakeMode.refetch();
          setState("mode-changed");
          return;
        }
        const connectedInput = { ...input, payload: pilotReportSchema.parse(input.payload), fictional: status.mode === "fictional" ? true as const : false as const };
        if (!CONNECTED_BACKEND) throw new Error("Connected submission is unavailable in this browser-only demonstration.");
        // Signed-in invited testers keep the account path. Everyone else submits anonymously.
        let signedIn = false;
        try {
          const { neonAuthClient } = await import("@/integrations/neon/auth-client");
          const { data: session } = await (await neonAuthClient()).getSession();
          signedIn = Boolean(session.session?.access_token);
        } catch {
          signedIn = false;
        }
        if (signedIn) await submitNeonConnected({ data: connectedInput });
        else await submitAnonymous({ data: { ...connectedInput, quotaKey: anonymousQuotaKey() } });
      }
      else await store.submitReport(input);
      setSubmission({ ...sub, accepted: true });
      navigate({ to: "/report/sent", replace: true });
    } catch (e) {
      if (e instanceof Error && e.message === "timeout") setState("timeout");
      else if (e instanceof ValidationError && e.message === "idempotency_conflict") {
        // Draft changed after an unconfirmed attempt: start a fresh attempt with a new code.
        setSubmission(null); setState("failed");
      } else setState("failed");
    }
  };

  const go = (step: 1 | 2) => navigate({ to: "/report", search: step === 2 ? { step: 2 } : {} });
  const intakeNotice = !CONNECTED_BACKEND
    ? t("s3.safe")
    : intakeMode.data?.partnerDemo
      ? tr("Partner demo: real-information submissions are accepted only from the single currently allowlisted account and stay in private staging. Nobody is monitoring them or guaranteeing a reply. Do not include names, contact details, exact locations, other identifying details, sensitive case information, or emergency requests. Photos and public sharing are disabled.")
      : intakeMode.data?.mode === "real"
        ? tr("Anyone can submit without an account. Send only information you can share safely, and leave out names, contact details, exact addresses, and emergency requests. Reports are stored for authorized review and are not published automatically. Staff review them when available, but no response is guaranteed. This is not an emergency response service.")
        : tr("Connected pilot testing accepts fictional information only. Use no real names, locations, or case details.");

  return (
    <CitizenShell sensitive hideNav>
      <StepHeader n={3} title={t("s3.title")} />
      <div className="card px-5">
        <Row label={t("s3.description")} value={draft.text.trim()} edit={() => go(1)} />
        <Row label={t("s3.basis")} value={tr(BASIS_LABEL[draft.basis])} edit={() => go(1)} />
        <Row label={t("s3.category")} value={tr(CATEGORY_LABEL[draft.category])} edit={() => go(1)} />
        <Row label={t("s3.area")} value={draft.country ? broadAreaLabel(draft.country, draft.area) : t("common.notShared")} edit={() => go(2)} />
        <Row label={t("s3.when")} value={draft.time ? TIME_LABEL[draft.time] : t("common.notShared")} edit={() => go(2)} />
        <Row label={t("s3.affected")} value={draft.impacts.length ? draft.impacts.map((i) => IMPACT_LABEL[i]).join(", ") : t("common.notSelected")} edit={() => go(2)} />
      </div>

      <section className="mt-6" aria-labelledby="ph">
        <h2 id="ph" className="label mb-2">{t("s3.photos")}</h2>
        {draft.photos.length > 0 && (
          <ul className="grid grid-cols-3 gap-2 mb-3">
            {draft.photos.map((p, i) => (
              <li key={p.id} className="relative">
                <img src={p.url} alt={`Photo ${i + 1} (processed copy)`} className="aspect-square w-full object-cover rounded-xl border" />
                <button className="absolute top-1 right-1 h-9 w-9 rounded-full bg-background/90 flex items-center justify-center" aria-label={`Remove photo ${i + 1}`}
                  onClick={() => { URL.revokeObjectURL(p.url); setDraft((d) => ({ ...d, photos: d.photos.filter((x) => x.id !== p.id) })); }}>
                  <X className="h-4 w-4" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
        {draft.photos.length < 3 && !intakeMode.data?.partnerDemo && (
          <>
            <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" id="photo" onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              event.currentTarget.value = "";
              void pick(file);
            }} />
            <label htmlFor="photo" className="btn btn-secondary btn-sm cursor-pointer"><ImagePlus className="h-4 w-4" aria-hidden /> {t("s3.addPhoto")}</label>
          </>
        )}
        <p className="hint mt-2">{intakeMode.data?.partnerDemo
          ? tr("Photos are disabled for real-information reports in this private partner demo.")
          : tr("Up to 3 still photos (JPEG, PNG or WebP). A photo is never required.")}</p>
        {photoErr && <p role="alert" className="text-destructive mt-2">⚠ {photoErr}</p>}
      </section>

      <p className="card p-4 mt-6">{intakeNotice}</p>
      <section className="mt-5 border-y py-4">
        {!CONNECTED_BACKEND ? <>
          <label className="flex items-start gap-3 text-sm"><input id="fictional-ack" type="checkbox" checked={fictionalConfirmed} onChange={(event) => { setFictionalConfirmed(event.target.checked); setFictionalErr(false); }} />{tr("I confirm this contains only fictional test information.")}</label>
          {fictionalErr && <p role="alert" className="text-destructive">{tr("Please confirm this is fictional information.")}</p>}
          <p className="hint mt-2">{tr("This browser-only demonstration is for fictional test information. It is saved in this browser and never sent to a connected reporting service.")}</p>
        </> : <>
          <label className="flex items-start gap-3 text-sm"><input type="checkbox" checked readOnly />{intakeMode.data?.partnerDemo
            ? tr("I understand this real-information demo is private, unmonitored, and offers no response or emergency help.")
            : intakeMode.data?.mode === "real" ? tr("I understand this report contains real information and will be stored for authorized review.") : tr("I confirm this contains only fictional test information.")}</label>
          <Link to="/pilot" className="btn-ghost">{tr("Invited testers and staff: sign in")}</Link>
          <p className="hint mt-2">{intakeMode.isPending ? tr("Checking the connected intake mode…") : intakeMode.data?.partnerDemo ? tr("One invited account can use real-information intake for partner demonstrations. Submissions stay private, are not monitored, and cannot be published from this mode.") : intakeMode.data?.mode === "real" ? tr("Anyone can send a real report without an account. Reports are stored for authorized review and are not automatically published. This is not an emergency response service.") : tr("Connected staging is limited to the authorized account. Use fictional test information only; the account owner can review submissions during a demonstration.")}</p>
        </>}
        </section>

      <div className="mt-6 grid gap-3">
        <button id="ack" type="button" role="checkbox" aria-checked={draft.ack} className="choice" aria-describedby={ackErr ? "ack-err" : undefined}
          onClick={() => { setAckErr(false); setDraft((d) => ({ ...d, ack: !d.ack })); }}>
          <Box on={draft.ack} /> <span>{t("s3.ack")} <span className="hint">{tr("(required)")}</span></span>
        </button>
        <Link to="/help" hash="use" className="btn-ghost !px-0 w-fit">{t("s3.ackLink")}</Link>
        {ackErr && <p id="ack-err" role="alert" className="text-destructive">⚠ {t("s3.errAck")}</p>}
        {intakeMode.data?.partnerDemo
          ? <p id="pub-help" className="hint">{tr("Public use is disabled for all partner-demo reports.")}</p>
          : <>
            <button type="button" role="switch" aria-checked={draft.publicPermission} className="choice" aria-describedby="pub-help"
              onClick={() => setDraft((d) => ({ ...d, publicPermission: !d.publicPermission }))}>
              <Box on={draft.publicPermission} /> <span>{t("s3.public")}</span>
            </button>
            <p id="pub-help" className="hint">{t("s3.publicHelp")}</p>
          </>}
      </div>

      <div aria-live="polite" className="mt-4 mb-28">
        {state === "failed" && <p role="alert" className="text-destructive">⚠ {t("s3.failed")}</p>}
        {state === "mode-changed" && <p role="alert" className="text-warning">⚠ {tr("The intake mode changed. Review the updated notice before sending.")}</p>}
        {state === "timeout" && <p role="alert" className="text-warning">⚠ {t("s3.timeout")}</p>}
        {state === "offline" && <p role="alert" className="text-warning">⚠ {t("s3.offline")}</p>}
      </div>

      <ActionBar>
        <button className="btn btn-secondary" onClick={() => go(2)} disabled={state === "sending"}>{t("common.back")}</button>
        <Button className="flex-1 min-h-12" onClick={send} disabled={state === "sending" || (CONNECTED_BACKEND && (intakeMode.isPending || intakeMode.isError))} aria-busy={state === "sending"}>
          {state === "sending" ? t("s3.sending") : CONNECTED_BACKEND ? intakeMode.data?.partnerDemo ? tr("Submit to private staging demo") : intakeMode.data?.mode === "real" ? tr("Send report for review") : tr("Save fictional report to Cloud") : t("s3.sendDemo")}
        </Button>
      </ActionBar>

      {editing && (
        <PhotoEditor bitmap={editing}
          onCancel={() => { editing.close(); setEditing(null); }}
          onDone={(r) => { editing.close(); setEditing(null); setDraft((d) => ({ ...d, photos: [...d.photos, { id: randomId("ph"), ...r, status: "local" }] })); }} />
      )}
    </CitizenShell>
  );
}

function Box({ on }: { on: boolean }) {
  useTranslationVersion();
  return <span aria-hidden className={`h-6 w-6 shrink-0 rounded-md border flex items-center justify-center text-sm ${on ? "bg-primary text-primary-foreground border-primary" : ""}`}>{on ? "✓" : ""}</span>;
}

// A random per-browser key for the anonymous hourly quota. It is not an identity and is
// stored only in this browser.
let memoryQuotaKey: string | undefined;
function anonymousQuotaKey(): string {
  if (memoryQuotaKey) return memoryQuotaKey;
  let stored: string | null = null;
  try { stored = localStorage.getItem("whispers.quotaKey"); } catch { /* Storage can be unavailable. */ }
  if (stored && /^[0-9a-f]{64}$/.test(stored)) return stored;
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  const key = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  memoryQuotaKey = key;
  try { localStorage.setItem("whispers.quotaKey", key); } catch { /* Keep the key for this session. */ }
  return key;
}
