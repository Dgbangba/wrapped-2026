# Wrapped 2026: Your Year in Work — Netlify Unwrapped Track 2 submission pack

**Track:** 2 — Work tools / Year in review
**Deadline:** Tue 15 Dec 2026, 08:59 Lagos (Mon 14 Dec 23:59 PT). Window opens Tue 8 Dec 09:00 Lagos — deploy and submit inside the window.
**Featured primitives:** Netlify AI Gateway (primary) + Netlify Database (supporting)

## The app

**Wrapped 2026** turns anyone's work year into a Spotify-Wrapped-style tap-through story. You fill a one-minute form (name, role, your top wins, your numbers — projects shipped, meetings survived, cups of fuel, people helped — your hardest moment, your lesson, your 2027 goal, and a vibe). An AI writes your story: title card, by-the-numbers cards with playful comparisons, your biggest win retold with energy, the plot twist, the lesson, your work-personality archetype, and a 2027 prediction — ending with a confetti finale, a shareable link, copy-ready post text, and a downloadable 1080×1350 summary image. Every public story joins a live gallery wall ("The 2026 wall") that anyone can browse and tap to watch.

## How the featured primitives are core (not decoration)

- **AI Gateway is the product.** The story text — the entire value of the app — is generated at runtime by a Netlify Function (`netlify/functions/generate.mjs`) that instantiates the OpenAI SDK with **zero credentials**. Netlify's AI Gateway injects the API key and endpoint automatically; there is no key anywhere in the code or config. The function builds a structured prompt from the user's own facts (`lib/story.mjs`), asks for strict JSON, validates and clamps every field, and retries across a model fallback chain (gpt-5-mini → gpt-4o-mini → gpt-4.1-mini). Remove the gateway and the app has no stories to tell.
- **Netlify Database makes it shareable.** Every generated story is stored in a managed Postgres table (`wraps`, provisioned automatically because `@netlify/database` is a dependency; schema in `netlify/database/migrations/`). That storage powers the permanent `/r/:id` share links and the public gallery wall — the two features that turn a one-off generation into a social, year-end ritual.
- Resilience note: the AI Gateway activates after a site's first production deploy. So the app can never hard-fail for a visitor, the function falls back to a local composer that builds the same story structure strictly from the user's own inputs (no invented facts) if the gateway is unreachable. In production the gateway path is primary.

## Test evidence (7 Dec 2026, local)

- `node --test test/story.test.mjs` — **11/11 pass**: input cleaning/validation, prompt construction, JSON parsing (clean, fenced, garbage, overlong), fallback completeness/determinism.
- `bash test/run-e2e.sh` — **13/13 pass** under real `netlify dev` with a stubbed gateway and local Postgres: migration applied, home serves, generate returns a gateway-written story, story persists and refetches by id, unknown id 404s, empty submission 400s, garbage model output falls back to a fact-faithful local story, gallery lists public stories, `/r/:id` share links serve the app.

## Deploy steps (for Abdulhafeez — ~10 minutes)

Route A — GitHub import (recommended, zero config):

1. Sign in at **app.netlify.com** (create the free account if needed — new accounts are on the credit-based free plan, which this app needs).
2. **Add new site → Import an existing project → GitHub**, pick the `wrapped-2026` repo, leave build settings as detected (publish dir `public` comes from `netlify.toml`), and deploy. Netlify automatically provisions the Database and applies the migration during this first deploy.
3. Open the live URL. **Generate one test Wrapped** with sample details — this confirms the AI Gateway path is live (it activates after the first production deploy). Tap through the story, open the share link in a private window, check the gallery wall shows your story.
4. If the first generation ever looks templated rather than AI-written, wait a minute and generate again — gateway activation can lag the very first deploy slightly.

Route B — Netlify CLI (alternative): `npm i -g netlify-cli@latest`, then in this folder `netlify login`, `netlify init`, `netlify deploy --prod`.

**Important:** after the Tue 15 Dec 08:59 Lagos deadline, make **no new production deploys** until winners are announced (18 Dec) — entries are judged on the last production deploy before the deadline. Keep the site live and free through 31 Dec 2026.

## Submission form text (paste-ready)

- **App name:** Wrapped 2026: Your Year in Work
- **Live URL:** *(your Netlify URL)*
- **Track / theme:** Track 2 — Year in review
- **Featured primitive:** AI Gateway (with Netlify Database)
- **Team slug:** *(your Netlify team slug — shown in your Netlify dashboard URL)*
- **Code link:** *(GitHub repo URL — optional, but include it)*

**How the featured primitive powers a core feature:**
Wrapped 2026 turns a one-minute form about your work year into a tap-through story — title card, by-the-numbers cards, your biggest win, the plot twist, the lesson, a work-personality archetype, and a 2027 prediction. The story itself is written at runtime by a Netlify Function calling an LLM through Netlify AI Gateway: the OpenAI SDK is created with no credentials at all, and the gateway injects the key and endpoint. The function builds a structured prompt from the user's own facts, requests strict JSON, validates every field, and retries across a model fallback chain. Netlify Database stores each generated story in Postgres, powering permanent shareable /r/:id links and a public gallery wall of everyone's 2026. Without the AI Gateway there is no story; without the Database there is nothing to share.

**One-line pitch:** Your 2026 work year, retold as a tap-through story — AI-written from your real wins, numbers, plot twists, and lessons, with a shareable link and a public wall of everyone's year.

## Rules notes

- Nigeria is eligible (Rules §2). Solo entry, one Netlify account. Entries in English.
- App created 7 Dec 2026 (after the 1 Dec cutoff), deployed free on Netlify, publicly accessible through 31 Dec 2026. No login required to use it.
- Data disclosure: the form states that inputs are stored only to create the story and share link; the public gallery is opt-in via a checkbox (checked by default, clearly labelled). No accounts, no tracking, nothing sold.
- Prizes: per-track top-3 $1,000 / $750 / $500 + credits; grand prizes $3,000 / $1,500 / $1,000 across both tracks. One prize per person. Cash via Netlify's rewards platform ~60 days after verification; W-8BEN required; up to 30% US withholding possible.
- Judging: pass/fail gate (theme fit, meaningful primitive use, rules), then creativity / primitive use / polish scored equally. Winners Fri 18 Dec 2026.
