# Voice and translation providers for Neon

Status: provider decision recorded 3 Dec 2026; pricing and implementation state
checked 9 Dec 2026. Neither feature is built yet. The public voice and voice-
challenge API routes are explicit HTTP 503 stubs; there is no microphone UI,
recording, upload, transcription, or Workers AI binding in the deployed app.
AGENTS.md correctly says not to advertise voice or translation as available.

## Decision

| Feature | Provider | Model | Free allowance | Languages covered |
|---|---|---|---|---|
| Transcription (voice reports) | Cloudflare Workers AI | `@cf/openai/whisper-large-v3-turbo` | 10,000 Neurons/day shared account allocation; $0.000513/audio minute published unit price | Whisper is multilingual; test the product's priority languages before claiming coverage |
| Interface translation | Google Cloud Translation (Basic) | NMT | 500,000 characters/month | All 24 priority languages |

The 24-language product matrix must be checked against the exact hosted model
and real sample recordings before saying which languages support voice. A
tokenizer's language list is not an accuracy guarantee. Text reporting must
remain available in every language.

## Why these two

**Transcription: Whisper on Workers AI.**
- The current Cloudflare model page lists zero data retention and a published
  rate of $0.000513 per audio minute. Cloudflare's Workers AI pricing page says
  the first 10,000 Neurons per account per day are free. At the listed rate,
  that is roughly 214 audio minutes per day. On the Free Workers plan, requests
  fail after the daily allowance; usage above it requires Workers Paid. Paid
  usage above the free allocation is billed. Recheck pricing before launch.
- The app already runs on Cloudflare Workers. The native AI binding requires no
  separate provider API key, but every inference is processed remotely by
  Cloudflare; local Wrangler development also invokes the remote service and
  counts toward usage.
- Zero data retention is a provider property, not permission to hide the
  processing from reporters. Explain the audio transfer before recording and
  transcription, and never store the raw audio in the app unless a separately
  reviewed product requirement is added.

**Interface translation: Google Cloud Translation, not M2M100.**
- M2M100 (`@cf/meta/m2m100-1.2b`, 31,050 Neurons per million tokens) does not
  support Oromo, Tigrinya, Sorani, Kurmanji or Kinyarwanda. Those five are
  priority languages for this product, so M2M100 alone cannot serve them.
- Google's NMT list includes all 24 priority languages.
- The catalogue is 278 strings and about 5,800 characters per language. A full
  pass across 24 languages is roughly 140,000 characters, well within the
  500,000 character monthly free tier. Translations are cached, so cost does
  not grow with traffic.
- Only allowlisted static interface strings go to Google. Reports, messages,
  codes and form values never do (AGENTS.md), so Google's data terms carry much
  less risk here than they would for report content.

## Language and accuracy checks

The official hosted-model page accepts a language parameter but does not give
the app a language-by-language accuracy guarantee. Before enabling the voice
button, test short, consented, synthetic recordings in every language the UI
would offer, including dialects/noisy conditions where relevant. Do not infer
coverage from Whisper's broader tokenizer list. Show the transcript as machine
generated, let the reporter edit it, and keep typing available.

## Options rejected

| Option | Reason |
|---|---|
| M2M100 on Workers AI for translation | Misses five priority languages (above) |
| Groq hosted Whisper | Same Whisper language list, so no extra coverage. Its free tier is a request and audio-second quota, not a second source of languages. Groq's data terms were not confirmed in this review. |
| Google Cloud Speech-to-Text | Only 60 free minutes per month. Its cheaper pricing depends on data logging, which is a privacy risk for voice reports. |
| DeepL API Free | Free tier of 500,000 characters per month. Third-party commentary says API Free terms allow content to be stored indefinitely, which the translation of this product does not need. Not used. |

## Verified pricing and limits (checked 9 Dec 2026)

- Workers AI free allocation: 10,000 Neurons per account per day, resetting at
  00:00 UTC. On Workers Free, requests fail after that allocation; Workers Paid
  is required to continue, and usage above the free allocation is charged.
- Whisper large-v3-turbo: $0.000513 per audio minute on the model page. This is
  about 46.6 Neurons/minute at the published $0.011/1,000-Neuron rate.
- Google Cloud Translation Basic: first 500,000 characters per month free.

## Open checks before enabling

1. **Worker binding.** Add `{ "ai": { "binding": "AI" } }` to production and
   staging Wrangler configs, regenerate Worker types, and deploy staging first.
   Keep the owner-only demo without AI access.
2. **Reporter UI and privacy.** Build an accessible record/stop/redo flow using
   browser microphone permission. Explain that audio is sent to Cloudflare for
   transcription. Do not start recording or upload until the reporter chooses
   to; let them discard audio and edit the transcript before it enters the report.
3. **Real endpoint.** Replace both current 503 stubs with a server-only
   challenge/upload/transcription path. Validate challenge freshness/replay,
   request origin, audio MIME/codec, maximum byte size, actual duration, and
   empty or malformed recordings. Keep audio in memory and do not log it.
4. **Cost and abuse limits.** Current source has no call sites for the legacy
   `reserve_voice_request` RPC. Do not treat its old request-count cap as a
   working voice budget: separate pilot operations from voice, reserve quota
   before inference, enforce both per-visitor and account-wide daily limits,
   cap actual audio duration, fail closed when quota storage is unavailable,
   and show a useful temporary-limit message. Workers AI inference in local
   Wrangler also consumes remote usage.
5. **Staging verification.** Test short synthetic audio on staging for supported
   codecs, language quality, timeout/429/invalid-file behavior, quota exhaustion,
   and deletion/no-retention. Verify dashboard usage after only a small test.
   Deploy production only after the staging path works end to end.
6. **Keep typed reporting available** in every state, including denied mic
   permission, unsupported browser, unsupported language, provider outage, and
   daily quota exhaustion.

No separate provider API key or plugin is needed for Cloudflare Workers AI.
Before production use, confirm the account can run Workers AI within its free
daily allowance. Production voice is not enabled by merely adding the binding;
the UI, server validation, verified quota path, and staging test still need to
be built.

## Implementation notes (build PR, not this one)

- Add an `ai` binding only to the production and staging Cloudflare Worker configs.
- Keep every call server-side. The browser never calls either provider.
- Google credentials live in the Cloudflare Worker secret store, never in Git.
- Cache translations by language and catalogue hash, so a catalogue change only
  retranslates the changed strings.
- Keep any owner pause and usage budget server enforced, never as a client switch.
