# Voice and translation provider for Neon

Status: decision recorded 2 Dec 2026. Neither feature is built yet. AGENTS.md
still says both are unavailable until they are implemented and verified.

## Decision

Use **Cloudflare Workers AI** for both features:

- **Transcription:** `@cf/openai/whisper-large-v3-turbo`
- **Interface translation:** `@cf/meta/m2m100-1.2b`

Reasons:

1. **Free.** The account gets 10,000 Neurons per day at no charge, on both the
   Free and Paid Workers plans. That covers the expected volume (see below).
2. **Data handling.** Both models are listed as zero data retention. Cloudflare's
   Workers AI data-usage page says Customer Content is not used to train AI
   models or to improve Cloudflare or third-party products. Voice recordings are
   sensitive, so this matters more than price alone.
3. **Same platform.** The app already runs on Cloudflare Workers. A Workers AI
   binding needs no separate API key or vendor account. Credentials stay
   server-only by design.
4. **One vendor for both features**, so one set of terms, one quota and one bill.

## Options considered

| Option | Free allowance | Data policy | Verdict |
|---|---|---|---|
| **Cloudflare Workers AI** (Whisper, M2M100) | 10,000 Neurons/day free | Zero data retention; no training on Customer Content | **Chosen** |
| Groq hosted Whisper | Free plan: 7,200 audio seconds/hour, 28,800/day, 2,000 requests/day | Not verified (Groq policy pages did not expose the terms in this search) | Fallback for transcription if Workers AI quota is exceeded. Its translation endpoint only translates into English, so it cannot cover interface translation. |
| Google Cloud Speech-to-Text | First 60 minutes per month free | Not verified; the cheaper SKU is "with data logging" | Rejected: the free allowance is small and the data-logging default is a privacy risk for voice reports |
| Google Cloud Translation (Basic) | First 500,000 characters per month free | Not verified | Second choice for translation if M2M100 coverage fails the language check below. Needs a billing account. |
| DeepL API Free | 500,000 characters per month free | Not verified in this review | Second choice for translation. Its speech-to-text is a paid feature. |

## Cost arithmetic (approximate, verify in the Cloudflare dashboard)

- **Whisper:** $0.000513 per audio minute. Against the Neuron price of $0.011
  per 1,000 Neurons, that is roughly 47 Neurons per minute, so the 10,000
  Neuron daily allowance covers about 200 minutes of audio per day.
- **M2M100:** $0.342 per million input and output tokens. The allowance covers
  far more interface phrases than the catalogue contains. Translations are
  cached, so cost does not grow with traffic.
- Figures assume the Neuron and dollar prices map directly. Confirm the exact
  Neuron cost per call in the dashboard before relying on the numbers.

## Scope limits to check before launch

- **Language coverage for M2M100.** The app's priority list includes Oromo
  (`om`), Tigrinya (`ti`), Sorani Kurdish (`ckb`), Kinyarwanda (`rw`), Lingala
  (`ln`), Haitian Creole (`ht`) and Hausa (`ha`). I could not confirm from the
  model page that every one of these is supported. Test each language with the
  real catalogue before enabling it. If one fails, fall back to Google Cloud
  Translation for that language only.
- **Machine output.** Machine translations stay labelled as not reviewed by a
  native speaker. Human review is not required (owner decision, 2 Dec 2026).
- **Interface only.** Translation covers the allowlisted interface phrases only.
  It never receives submitted reports, messages, private codes or form values
  (AGENTS.md).
- **Voice input.** Whisper accepts a `language` hint and a `vad_filter` option.
  Set the language from the reporter's choice, and check how the model handles
  languages outside its training set before enabling voice for them.
- **Spend caps are deferred.** Until caps are added, the owner can pause voice
  and translation (AGENTS.md).

## Not verified in this review

- Groq's and DeepL's data-retention terms (the pages fetched did not show them).
- The exact Neuron cost per Whisper call and per translation call.
- M2M100 output quality and coverage for the priority languages.
- Whether the Neon Functions runtime can call Workers AI. Voice and translation
  server code may need to run inside the Cloudflare Worker, which has the AI
  binding, rather than in the Neon function.

## Implementation notes (for the build PR, not this one)

- Add an `ai` binding to the Cloudflare Worker configs in `wrangler.*.jsonc`.
- Keep all calls server-side. The browser never talks to Workers AI.
- Cache translations keyed by language and catalogue hash.
- Record the owner-only pause as a server-checked flag, not a client setting.
