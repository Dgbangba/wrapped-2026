# Wrapped 2026: Your Year in Work

Turn your 2026 work year into a tap-through story: your numbers, your biggest win, your plot twist, your work-personality archetype, and a 2027 prediction — with a shareable link, a downloadable summary image, and a public gallery wall of everyone's year.

Built for **Netlify Unwrapped Track 2** (Year in review), powered by **Netlify AI Gateway** + **Netlify Database**.

## How it works

1. You fill a one-minute form: name, role, top wins, numbers (projects shipped, meetings survived, cups of fuel, people helped), hardest moment, lesson, 2027 goal, vibe.
2. A Netlify Function (`netlify/functions/generate.mjs`) builds a structured prompt from your facts and calls an LLM through **Netlify AI Gateway** — the OpenAI SDK is instantiated with no credentials; the gateway injects key + endpoint at runtime. Output is strict JSON, validated and clamped field-by-field, with a model fallback chain (gpt-5-mini → gpt-4o-mini → gpt-4.1-mini).
3. The story is stored in **Netlify Database** (managed Postgres, `wraps` table) and gets a permanent `/r/:id` share link. Public stories appear on the gallery wall.
4. The client plays the story as auto-advancing tap-through cards with progress bars and a confetti finale, and can render a 1080×1350 summary PNG on a canvas — no image libraries.

If the gateway is ever unreachable (it activates after a site's first production deploy), the function composes the same story structure locally from the user's own inputs — never inventing facts — so the app never hard-fails.

## Run locally

```bash
npm install
npx netlify dev          # serves the app + local Postgres
# in a second terminal, once:
npx netlify database migrations apply
```

Without a linked Netlify site the AI Gateway has no credentials to inject, so local generations use the fact-faithful local composer. To exercise the gateway path locally, point the SDK at any OpenAI-compatible endpoint:

```bash
OPENAI_BASE_URL=http://127.0.0.1:8791/v1 OPENAI_API_KEY=test npm run dev
```

## Tests

```bash
npm test                 # story-core unit tests (11)
bash test/run-e2e.sh     # full e2e under netlify dev with a stub gateway (13 checks)
```

## Deploy

Import the repo in Netlify (publish dir `public` from `netlify.toml`). The first production deploy provisions the Database, applies migrations, and activates the AI Gateway. See `SUBMISSION.md` for the full walkthrough.

## Privacy

Inputs are stored only to create the story and its share link. The public gallery is opt-in. No accounts, no tracking, nothing sold.
