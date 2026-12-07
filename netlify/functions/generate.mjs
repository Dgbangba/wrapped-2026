// POST /api/generate — creates a Wrapped 2026 story.
// Core primitive: Netlify AI Gateway. The OpenAI SDK is instantiated with
// NO credentials — on Netlify, the AI Gateway injects the key and base URL
// automatically (OPENAI_API_KEY / OPENAI_BASE_URL). The story is then
// persisted in Netlify Database so it gets a shareable link and can join
// the public gallery wall.
import OpenAI from "openai";
import { getDatabase } from "@netlify/database";
import { cleanInput, validateInput, buildPrompt, parseStory, fallbackStory } from "../../lib/story.mjs";

export const config = { path: "/api/generate" };

const MODELS = ["gpt-5-mini", "gpt-4o-mini", "gpt-4.1-mini"];

function newId() {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let id = "";
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  for (const b of bytes) id += chars[b % chars.length];
  return id;
}

async function generateWithGateway(input) {
  // Zero-config: AI Gateway supplies credentials + endpoint at runtime.
  const client = new OpenAI();
  const prompt = buildPrompt(input);
  let lastError = null;
  for (const model of MODELS) {
    try {
      const res = await client.chat.completions.create(
        {
          model,
          messages: [{ role: "user", content: prompt }],
          response_format: { type: "json_object" },
          max_completion_tokens: 1200,
        },
        { timeout: 20_000 },
      );
      const story = parseStory(res.choices?.[0]?.message?.content ?? "");
      if (story) return { story, source: "ai-gateway", model };
      lastError = new Error(`unparseable output from ${model}`);
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError ?? new Error("AI Gateway unavailable");
}

export default async (req) => {
  if (req.method !== "POST") {
    return Response.json({ error: "Method not allowed" }, { status: 405 });
  }
  const rawText = await req.text();
  if (rawText.length > 8192) {
    return Response.json({ error: "Submission too large." }, { status: 413 });
  }
  let raw;
  try {
    raw = JSON.parse(rawText);
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }

  const input = cleanInput(raw);
  const problem = validateInput(input);
  if (problem) return Response.json({ error: problem }, { status: 400 });

  let story;
  let source;
  try {
    ({ story, source } = await generateWithGateway(input));
  } catch (err) {
    // The gateway activates after the site's first production deploy; until
    // then (and on any transient failure) compose locally from the user's
    // own inputs so the app never hard-fails.
    console.error("AI Gateway generation failed, using local fallback:", err?.message);
    story = fallbackStory(input);
    source = "local";
  }

  const id = newId();
  const db = getDatabase();
  await db.sql`
    INSERT INTO wraps (id, name, role, title, payload, public)
    VALUES (${id}, ${input.name}, ${input.role}, ${story.title},
            ${JSON.stringify({ story, input: { ...input, public: undefined } })}, ${input.public})
  `;

  return Response.json({ id, story, name: input.name, role: input.role, source });
};
