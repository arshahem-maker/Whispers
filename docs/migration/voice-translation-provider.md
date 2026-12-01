# Voice and translation providers for Neon

Status: decision recorded 3 Dec 2026, replacing the 2 Dec draft. Neither feature
is built yet. AGENTS.md still says both are unavailable until they are
implemented and verified.

## Decision

| Feature | Provider | Model | Free allowance | Languages covered |
|---|---|---|---|---|
| Transcription (voice reports) | Cloudflare Workers AI | `@cf/openai/whisper-large-v3-turbo` | 10,000 Neurons/day | 19 of 24 priority languages (see below) |
| Interface translation | Google Cloud Translation (Basic) | NMT | 500,000 characters/month | All 24 priority languages |

Voice is text-only for the five languages Whisper does not support: Oromo,
Tigrinya, Sorani Kurdish, Kurmanji Kurdish, and Kinyarwanda.

## Why these two

**Transcription: Whisper on Workers AI.**
- Verified cost: 46.63 Neurons per audio minute (Cloudflare pricing page). The
  10,000 Neuron daily allowance covers about **214 minutes of audio per day**,
  well above the expected volume.
- Listed as zero data retention, and Cloudflare states Customer Content is not
  used to train models. Voice reports are the most sensitive data in the
  product, so this matters.
- The app already runs on Cloudflare Workers, so the AI binding needs no
  separate API key or vendor.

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

## Whisper language coverage

Checked against Whisper's official tokenizer language list.

- **Supported (19):** Amharic, Arabic, Bengali, Burmese, English, French,
  Hausa, Haitian Creole, Hebrew, Lingala, Persian, Pashto, Portuguese, Russian,
  Somali, Spanish, Swahili, Ukrainian, Urdu.
- **Not supported (5), text-only:** Oromo (`om`), Tigrinya (`ti`), Sorani
  Kurdish (`ckb`), Kurmanji Kurdish (`ku`), Kinyarwanda (`rw`).

Whisper's accuracy on low-resource languages such as Lingala, Hausa, Somali and
Pashto is lower than on major languages. Show the reporter the transcript and
let them edit it before submitting. This is the reporter's own check, not a
human review requirement.

## Options rejected

| Option | Reason |
|---|---|
| M2M100 on Workers AI for translation | Misses five priority languages (above) |
| Groq hosted Whisper | Same Whisper language list, so no extra coverage. Its free tier is a request and audio-second quota, not a second source of languages. Groq's data terms were not confirmed in this review. |
| Google Cloud Speech-to-Text | Only 60 free minutes per month. Its cheaper pricing depends on data logging, which is a privacy risk for voice reports. |
| DeepL API Free | Free tier of 500,000 characters per month. Third-party commentary says API Free terms allow content to be stored indefinitely, which the translation of this product does not need. Not used. |

## Verified numbers

- Workers AI free allocation: 10,000 Neurons per day, reset daily at 00:00 UTC.
  Going over fails requests with an error, so the voice path needs a clear
  "temporarily unavailable" state. Adding a spend cap is deferred.
- Whisper large-v3-turbo: 46.63 Neurons per audio minute.
- Google Cloud Translation Basic: first 500,000 characters per month free.

## Open checks before enabling

1. **Google Cloud data terms: closed.** Google's Cloud Translation data-usage
   FAQ states that Google does not use submitted content to train or improve
   Translation features, and that text is held in memory only while translating.
   Covered by the Cloud Data Processing Addendum.
2. **Google billing account.** Google requires a billing account, even for free
   use. Set a budget alert and an API quota limit on the project. Without them,
   an accidental overage would bill.
3. **Workers AI runtime.** The voice upload route lives in the TanStack server
   routes (`src/routes/api/public/voice.ts`), which build into the Cloudflare
   Worker (`wrangler.*.jsonc` main is `.output/server/index.mjs`). The AI binding
   must be added to those configs. Confirm the binding works on a staging deploy
   before relying on it.
4. **Neuron cost per real call.** The 46.63 figure is the published rate. Confirm
   the actual usage in the Workers AI dashboard after the first staging run.

## Implementation notes (build PR, not this one)

- Add an `ai` binding to the Cloudflare Worker configs.
- Keep every call server-side. The browser never calls either provider.
- Google credentials live in the Cloudflare Worker secret store, never in Git.
- Cache translations by language and catalogue hash, so a catalogue change only
  retranslates the changed strings.
- Store the owner-only pause as a server-checked flag, not a client setting.
