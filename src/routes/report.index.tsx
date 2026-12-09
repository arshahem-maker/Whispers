import { tr, useTranslationVersion } from "@/lib/whispers/translation";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Shield, Home as HomeIcon, Droplets, Stethoscope, Radio, AlertTriangle, MoreHorizontal } from "lucide-react";
import { CitizenShell } from "@/components/whispers/CitizenShell";
import { ActionBar, MultiToggle, RadioGroup, StepHeader } from "@/components/whispers/Form";
import { useWhispers } from "@/lib/whispers/use-whispers";
import { BASIS_LABEL, CATEGORY_LABEL, IMPACT_LABEL, TIME_LABEL, t } from "@/lib/whispers/i18n";
import { PILOT_COUNTRIES } from "@/lib/whispers/locations";
import { CONNECTED_BACKEND, DEMO_ONLY_BUILD, PUBLIC_PRODUCTION_DEMO_ONLY } from "@/lib/whispers/context";
import { PUBLIC_DEMO_URL, PUBLIC_NEON_DEMO_URL } from "@/lib/whispers/public-demo";
import type { Category, Impact, KnowledgeBasis, TimeBucket } from "@/lib/whispers/types";

interface LocalSpeechResult { isFinal: boolean; 0: { transcript: string } }
interface LocalSpeechEvent { results: ArrayLike<LocalSpeechResult> }
interface LocalSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  processLocally: boolean;
  onresult: ((event: LocalSpeechEvent) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
interface LocalSpeechConstructor {
  new(): LocalSpeechRecognition;
  available?(options: { langs: string[]; processLocally: true }): Promise<string>;
  install?(options: { langs: string[]; processLocally: true }): Promise<boolean>;
}
function localSpeechConstructor(): LocalSpeechConstructor | undefined {
  const speechWindow = window as Window & { SpeechRecognition?: LocalSpeechConstructor; webkitSpeechRecognition?: LocalSpeechConstructor };
  return speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
}

export const Route = createFileRoute("/report/")({
  validateSearch: (s: Record<string, unknown>): { step?: 1 | 2 } => (s["step"] === 2 || s["step"] === "2" ? { step: 2 } : {}),
  head: () => ({
    meta: [
      { title: "Make a report — Whispers" },
      { name: "description", content: PUBLIC_PRODUCTION_DEMO_ONLY ? "Real public reporting is closed. Try the synthetic Neon storage demonstration." : DEMO_ONLY_BUILD ? "Create a fictional Whispers demo report. It stays in this browser tab." : CONNECTED_BACKEND ? "Anyone can submit a report without an account. Reports are stored for authorized review. No emergency response is provided." : "Create a fictional Whispers demonstration report." },
      { property: "og:title", content: "Make a report — Whispers" },
      { property: "og:description", content: PUBLIC_PRODUCTION_DEMO_ONLY ? "Real public reporting is closed. Try the synthetic Neon storage demonstration." : DEMO_ONLY_BUILD ? "Create a fictional Whispers demo report. It stays in this browser tab." : CONNECTED_BACKEND ? "Anyone can submit a report without an account. Reports are stored for authorized review. No emergency response is provided." : "Create a fictional Whispers demonstration report." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ReportRoute,
});

function ReportRoute() {
  if (PUBLIC_PRODUCTION_DEMO_ONLY) {
    return (
      <CitizenShell>
        <h1>{tr("Real public reporting is not open")}</h1>
        <p className="card p-4 mt-4">{tr("This page does not accept real reports. For an end-to-end storage demonstration, submit one of three predefined fictional scenarios to a separate staging Neon table. The test accepts no narrative, names, contact details, exact locations, or photos, and entries expire after 24 hours. No response will be sent; this is not an emergency service.")}</p>
        <a href={PUBLIC_NEON_DEMO_URL} className="btn btn-primary w-full mt-5">{tr("Try the public synthetic Neon test")}</a>
        <a href={PUBLIC_DEMO_URL} className="btn btn-secondary w-full mt-3">{tr("Try the fictional browser-only demo")}</a>
        <Link to="/pilot" className="btn btn-secondary w-full mt-3">{tr("Invited pilot sign-in")}</Link>
        <p className="hint mt-5">{t("home.notEmergency")}</p>
      </CitizenShell>
    );
  }
  return <ReportSteps />;
}

const CAT_ICONS: Record<Exclude<Category, "not_selected">, React.ReactNode> = {
  safety: <Shield className="h-5 w-5" />, shelter: <HomeIcon className="h-5 w-5" />, food_water: <Droplets className="h-5 w-5" />,
  health: <Stethoscope className="h-5 w-5" />, infrastructure: <Radio className="h-5 w-5" />, aid_concern: <AlertTriangle className="h-5 w-5" />,
  other: <MoreHorizontal className="h-5 w-5" />,
};

function ReportSteps() {
  useTranslationVersion();
  const { step = 1 } = Route.useSearch();
  const navigate = useNavigate();
  useEffect(() => { document.getElementById("step-title")?.focus(); }, [step]);
  return (
    <CitizenShell sensitive hideNav>
      {CONNECTED_BACKEND && <section className="card p-4 mb-5">
        <h2>{tr("Need a storage test without sending a report?")}</h2>
        <p className="mt-2">{tr("This form sends reports to production for authorized review. No response is guaranteed, and Whispers is not an emergency service. To test storage without creating a production report, use the separate public fictional test form; it stores only predefined synthetic scenarios in staging.")}</p>
        <a href={PUBLIC_NEON_DEMO_URL} className="btn btn-secondary w-full mt-3">{tr("Open the Neon storage test")}</a>
      </section>}
      {step === 1 ? <StepOne onNext={() => navigate({ to: "/report", search: { step: 2 } })} /> :
        <StepTwo onBack={() => navigate({ to: "/report", search: {} })} onNext={() => navigate({ to: "/report/review" })} />}
    </CitizenShell>
  );
}

function StepOne({ onNext }: { onNext: () => void }) {
  useTranslationVersion();
  const { draft, setDraft } = useWhispers();
  const [errors, setErrors] = useState<{ text?: string; basis?: string }>({});
  const textRef = useRef<HTMLTextAreaElement>(null);
  const [dictation, setDictation] = useState<"checking" | "available" | "downloadable" | "unsupported" | "recording" | "error">("checking");
  const [transcript, setTranscript] = useState("");
  const recognitionRef = useRef<LocalSpeechRecognition | null>(null);
  const languageRef = useRef("en-US");
  useEffect(() => {
    languageRef.current = navigator.language || "en-US";
    const Speech = localSpeechConstructor();
    if (!Speech?.available) {
      queueMicrotask(() => setDictation("unsupported"));
      return;
    }
    Speech.available({ langs: [languageRef.current], processLocally: true }).then((result) => {
      setDictation(result === "available" ? "available" : result === "downloadable" ? "downloadable" : "unsupported");
    }).catch(() => setDictation("unsupported"));
  }, []);
  useEffect(() => () => recognitionRef.current?.abort(), []);
  const startDictation = () => {
    const Speech = localSpeechConstructor();
    if (!Speech) { setDictation("unsupported"); return; }
    const recognition = new Speech();
    recognition.lang = languageRef.current;
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.processLocally = true;
    recognition.onresult = (event) => {
      const additions = Array.from(event.results).filter((result) => result.isFinal).map((result) => result[0].transcript.trim()).filter(Boolean);
      if (additions.length) setTranscript((current) => [current, ...additions].filter(Boolean).join(" "));
    };
    recognition.onerror = () => setDictation("error");
    recognition.onend = () => { recognitionRef.current = null; setDictation((state) => state === "error" ? state : "available"); };
    recognitionRef.current = recognition;
    setDictation("recording");
    try { recognition.start(); } catch { recognitionRef.current = null; setDictation("error"); }
  };
  const installSpeechLanguage = async () => {
    const Speech = localSpeechConstructor();
    if (!Speech?.install) { setDictation("unsupported"); return; }
    setDictation("checking");
    try {
      const installed = await Promise.race([
        Speech.install({ langs: [languageRef.current], processLocally: true }),
        new Promise<false>((resolve) => window.setTimeout(() => resolve(false), 20_000)),
      ]);
      setDictation(installed ? "available" : "unsupported");
    } catch { setDictation("unsupported"); }
  };
  const insertTranscript = () => {
    const combined = [draft.text.trim(), transcript.trim()].filter(Boolean).join("\n");
    if (combined.length > 2000) { setErrors({ text: t("s1.errLong") }); return; }
    setDraft((d) => ({ ...d, text: combined }));
    setTranscript("");
  };
  const len = draft.text.trim().length;
  const next = () => {
    const e: typeof errors = {};
    if (len < 10) e.text = t("s1.errShort");
    else if (len > 2000) e.text = t("s1.errLong");
    if (!draft.basis) e.basis = t("s1.errBasis");
    setErrors(e);
    if (e.text) textRef.current?.focus();
    else if (e.basis) document.getElementById("basis")?.focus();
    else onNext();
  };
  return (
    <>
      <StepHeader n={1} title={t("s1.title")} />
      <div className="mb-6">
        <label htmlFor="desc" className="label block mb-2">{t("s1.label")} <span className="hint">{tr("(required)")}</span></label>
        <p id="desc-help" className="hint mb-3">{t("s1.helper")}</p>
        <textarea id="desc" ref={textRef} rows={6} maxLength={2200} className="field min-h-40 resize-y"
          aria-invalid={!!errors.text} aria-describedby={`desc-help desc-count${errors.text ? " desc-err" : ""}`}
          value={draft.text} onChange={(e) => setDraft((d) => ({ ...d, text: e.target.value }))} />
        <section className="card p-4 mt-4" aria-label={tr("Local voice dictation")}>
          <p className="font-semibold">{tr("Dictate on this device")}</p>
          <p className="hint mt-1">{tr("Speech is processed by your browser on this device. Review the transcript before adding it to your report.")}</p>
          {dictation === "checking" && <p className="hint mt-2" role="status">{tr("Checking local speech support…")}</p>}
          {dictation === "available" && <button type="button" className="btn btn-secondary mt-3" onClick={startDictation}>{tr("Start dictation")}</button>}
          {dictation === "downloadable" && <button type="button" className="btn btn-secondary mt-3" onClick={installSpeechLanguage}>{tr("Download this device’s speech language pack")}</button>}
          {dictation === "recording" && <button type="button" className="btn btn-secondary mt-3" onClick={() => recognitionRef.current?.stop()}>{tr("Stop dictation")}</button>}
          {dictation === "unsupported" && <p className="hint mt-2">{tr("Local speech recognition is unavailable for this browser language. You can type your report.")}</p>}
          {dictation === "error" && <p className="hint mt-2" role="alert">{tr("Local dictation could not start. Check microphone permission or type your report.")}</p>}
          {transcript && <div className="mt-3">
            <label htmlFor="dictation-transcript" className="label block mb-2">{tr("Review transcript")}</label>
            <textarea id="dictation-transcript" className="field" rows={4} maxLength={2200} value={transcript} onChange={(event) => setTranscript(event.target.value)} />
            <div className="flex gap-2 mt-2">
              <button type="button" className="btn btn-primary" onClick={insertTranscript}>{tr("Add to report")}</button>
              <button type="button" className="btn btn-secondary" onClick={() => setTranscript("")}>{tr("Discard transcript")}</button>
            </div>
          </div>}
        </section>
        <p id="desc-count" className="hint mt-1 text-right">{t("s1.count", { n: len })}</p>
        {errors.text && <p id="desc-err" role="alert" className="text-destructive text-[0.95rem]">⚠ {errors.text}</p>}
      </div>
      <RadioGroup<Category> id="cat" label={t("s1.category")} columns={2} value={draft.category === "not_selected" ? null : draft.category}
        onChange={(v) => setDraft((d) => ({ ...d, category: d.category === v ? "not_selected" : v }))}
        options={(Object.keys(CAT_ICONS) as (keyof typeof CAT_ICONS)[]).map((k) => ({ value: k, label: CATEGORY_LABEL[k], icon: CAT_ICONS[k] }))} />
      {draft.category === "safety" && <p className="card p-4 -mt-3 mb-6 text-[0.98rem] border-warning/50">{t("s1.armedHelp")}</p>}
      <RadioGroup<KnowledgeBasis> id="basis" label={t("s1.basis")} value={draft.basis} error={errors.basis}
        onChange={(v) => setDraft((d) => ({ ...d, basis: v }))}
        options={(Object.keys(BASIS_LABEL) as KnowledgeBasis[]).map((k) => ({ value: k, label: BASIS_LABEL[k] }))} />
      <p className="hint mb-24">{t("draft.memory")}</p>
      <ActionBar><button className="btn btn-primary flex-1" onClick={next}>{t("common.continue")}</button></ActionBar>
    </>
  );
}

function StepTwo({ onBack, onNext }: { onBack: () => void; onNext: () => void }) {
  useTranslationVersion();
  const { draft, setDraft } = useWhispers();
  const [q, setQ] = useState("");
  const countries = [
    ...PILOT_COUNTRIES.map((c) => ({ value: c.code, label: c.name })),
    { value: "other", label: t("s2.otherCountry") },
  ].filter((c) => c.label.toLowerCase().includes(q.trim().toLowerCase()));
  const pilot = PILOT_COUNTRIES.find((c) => c.code === draft.country);
  return (
    <>
      <StepHeader n={2} title={t("s2.title")} />
      <div className="mb-3">
        <label htmlFor="csearch" className="label block mb-2">{t("s2.country")}</label>
        <input id="csearch" className="field mb-3" placeholder={t("s2.countrySearch")} value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" />
      </div>
      <RadioGroup<string> id="country" label={t("s2.country")} value={draft.country}
        onChange={(v) => setDraft((d) => ({ ...d, country: v, area: "unknown" }))}
        options={[...countries, { value: "not_shared", label: t("s2.rather") }]} />
      {pilot && (
        <div className="mb-6">
          <label htmlFor="area" className="label block mb-2">{t("s2.area")}</label>
          <p className="hint mb-3">{t("s2.areaHint")}</p>
          <select id="area" className="field" value={draft.area} onChange={(e) => setDraft((d) => ({ ...d, area: e.target.value }))}>
            <option value="unknown">{t("s2.otherArea")}</option>
            {pilot.areas.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
          <p className="hint mt-2">{t("s2.areaPartial")}</p>
        </div>
      )}
      <RadioGroup<TimeBucket> id="time" label={t("s2.when")} columns={2} value={draft.time}
        onChange={(v) => setDraft((d) => ({ ...d, time: v }))}
        options={(Object.keys(TIME_LABEL) as TimeBucket[]).map((k) => ({ value: k, label: TIME_LABEL[k] }))} />
      <div className="mb-24">
        <MultiToggle<Impact> label={t("s2.affected")} value={draft.impacts} onChange={(v) => setDraft((d) => ({ ...d, impacts: v }))}
          options={(Object.keys(IMPACT_LABEL) as Impact[]).map((k) => ({ value: k, label: IMPACT_LABEL[k] }))} />
      </div>
      <ActionBar>
        <button className="btn btn-secondary" onClick={onBack}>{t("common.back")}</button>
        <button className="btn btn-primary flex-1" onClick={onNext}>{t("common.continue")}</button>
      </ActionBar>
    </>
  );
}
