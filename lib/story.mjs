// Wrapped 2026 — story generation core.
// Builds the AI Gateway prompt, validates/parses model output, and provides
// a deterministic local generator used only if the gateway is unreachable
// (e.g. before the site's first production deploy activates it). The local
// generator composes from the user's own inputs — no invented facts.

export function cleanInput(raw = {}) {
  const text = (v, max) => String(v ?? "").trim().slice(0, max);
  const num = (v) => {
    const n = Number(v);
    return Number.isFinite(n) && n >= 0 ? Math.min(Math.floor(n), 1_000_000) : null;
  };
  const wins = [raw.win1, raw.win2, raw.win3].map((w) => text(w, 180)).filter(Boolean);
  return {
    name: text(raw.name, 40),
    role: text(raw.role, 60),
    wins,
    projects: num(raw.projects),
    meetings: num(raw.meetings),
    coffees: num(raw.coffees),
    peopleHelped: num(raw.peopleHelped),
    hardest: text(raw.hardest, 240),
    lesson: text(raw.lesson, 240),
    goal: text(raw.goal, 180),
    vibe: ["Bold", "Warm", "Funny", "Reflective"].includes(raw.vibe) ? raw.vibe : "Warm",
    public: raw.public !== false,
  };
}

export function validateInput(input) {
  if (!input.name) return "Please add your name.";
  if (!input.role) return "Please add your role (e.g. Product designer, Founder, Student).";
  if (input.wins.length === 0) return "Add at least one win from your year.";
  return null;
}

export function buildPrompt(input) {
  const facts = [
    `Name: ${input.name}`,
    `Role: ${input.role}`,
    `Wins: ${input.wins.map((w, i) => `${i + 1}. ${w}`).join(" | ")}`,
    input.projects != null ? `Projects shipped: ${input.projects}` : null,
    input.meetings != null ? `Meetings survived: ${input.meetings}` : null,
    input.coffees != null ? `Coffees/teas: ${input.coffees}` : null,
    input.peopleHelped != null ? `People helped: ${input.peopleHelped}` : null,
    input.hardest ? `Hardest moment: ${input.hardest}` : null,
    input.lesson ? `Biggest lesson: ${input.lesson}` : null,
    input.goal ? `2027 goal: ${input.goal}` : null,
  ].filter(Boolean).join("\n");

  return `You are the writer behind "Wrapped 2026", a joyful year-in-review story generator in the style of a music streaming Wrapped: punchy, warm, specific, never generic.

Tone: ${input.vibe}. Write in second person ("you"). Use ONLY the facts below — never invent employers, awards, or numbers that are not given. You may compute playful comparisons from given numbers (e.g. coffees to bathtubs).

Facts:
${facts}

Return ONLY a JSON object (no markdown fences, no commentary) with exactly this shape:
{
  "title": "a short story title, max 60 chars",
  "subtitle": "one warm line under the title, max 110 chars",
  "numbers": [ { "value": "12", "label": "projects shipped", "quip": "one playful line, max 80 chars" } ],
  "biggestWin": { "headline": "max 70 chars", "body": "2-3 sentences retelling their top win with energy" },
  "plotTwist": { "headline": "max 70 chars", "body": "2-3 sentences about the hardest moment and what it taught them; if no hardest moment given, write about a win that almost didn't happen" },
  "lesson": { "headline": "max 70 chars", "body": "2 sentences on their lesson; if none given, infer one honestly from their wins" },
  "personality": { "name": "a work archetype like 'The Quiet Shipper', max 40 chars", "blurb": "2 sentences", "traits": ["3 short traits"] },
  "prediction": { "headline": "max 70 chars", "body": "2 sentences: a bold-but-kind 2027 prediction tied to their goal if given" },
  "shareText": "one social-post-ready line, max 180 chars, no hashtags"
}

Rules: numbers array must have 3-4 entries built from their given numbers (skip any not given; if fewer than 3 numbers given, derive entries from wins count and role). Keep every string within its limit.`;
}

export function parseStory(text) {
  if (!text || typeof text !== "string") return null;
  let jsonText = text.trim();
  const fence = jsonText.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fence) jsonText = fence[1].trim();
  const start = jsonText.indexOf("{");
  const end = jsonText.lastIndexOf("}");
  if (start === -1 || end <= start) return null;
  let obj;
  try {
    obj = JSON.parse(jsonText.slice(start, end + 1));
  } catch {
    return null;
  }
  return normalizeStory(obj);
}

const clamp = (v, max, fallback = "") => {
  const s = String(v ?? "").trim();
  return (s || fallback).slice(0, max);
};

export function normalizeStory(obj) {
  if (!obj || typeof obj !== "object") return null;
  const story = {
    title: clamp(obj.title, 60, "Your 2026, Wrapped"),
    subtitle: clamp(obj.subtitle, 110, "A year worth replaying."),
    numbers: Array.isArray(obj.numbers)
      ? obj.numbers.slice(0, 4).map((n) => ({
          value: clamp(n?.value, 12, "—"),
          label: clamp(n?.label, 40, "moments"),
          quip: clamp(n?.quip, 80, ""),
        }))
      : [],
    biggestWin: {
      headline: clamp(obj.biggestWin?.headline, 70, "Your biggest win"),
      body: clamp(obj.biggestWin?.body, 420, ""),
    },
    plotTwist: {
      headline: clamp(obj.plotTwist?.headline, 70, "The plot twist"),
      body: clamp(obj.plotTwist?.body, 420, ""),
    },
    lesson: {
      headline: clamp(obj.lesson?.headline, 70, "What 2026 taught you"),
      body: clamp(obj.lesson?.body, 320, ""),
    },
    personality: {
      name: clamp(obj.personality?.name, 40, "The Steady Builder"),
      blurb: clamp(obj.personality?.blurb, 320, ""),
      traits: Array.isArray(obj.personality?.traits)
        ? obj.personality.traits.slice(0, 3).map((t) => clamp(t, 30)).filter(Boolean)
        : [],
    },
    prediction: {
      headline: clamp(obj.prediction?.headline, 70, "2027 is loading…"),
      body: clamp(obj.prediction?.body, 320, ""),
    },
    shareText: clamp(obj.shareText, 180, "My 2026, Wrapped — a year worth replaying."),
  };
  if (!story.biggestWin.body || story.numbers.length === 0) return null;
  return story;
}

// ------------------------------------------------------- local fallback ---

function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const PERSONALITIES = [
  { name: "The Quiet Shipper", traits: ["Ships without fanfare", "Calm under deadlines", "Lets results talk"] },
  { name: "The Relentless Builder", traits: ["Always one more iteration", "Turns chaos into checklists", "Finishes what they start"] },
  { name: "The People Magnet", traits: ["Makes rooms warmer", "Connects the dots (and people)", "Wins by lifting others"] },
  { name: "The Comeback Artist", traits: ["Bends, never breaks", "Learns in public", "Strongest in the final stretch"] },
  { name: "The Deep Diver", traits: ["Goes all-in on hard problems", "Reads the manual for fun", "Quality over noise"] },
];

export function fallbackStory(input) {
  const seed = hashSeed(input.name + input.wins.join("|"));
  const pick = (arr) => arr[seed % arr.length];
  const firstName = input.name.split(" ")[0];

  const numbers = [];
  if (input.projects != null) {
    numbers.push({
      value: String(input.projects),
      label: "projects shipped",
      quip: input.projects >= 10 ? "That's a release cadence most teams envy." : "Every one of them shipped. That's the hard part.",
    });
  }
  if (input.meetings != null) {
    const hours = Math.round(input.meetings * 0.75);
    numbers.push({
      value: String(input.meetings),
      label: "meetings survived",
      quip: `Roughly ${hours} hours of your life — and you still got the work done.`,
    });
  }
  if (input.coffees != null) {
    const litres = Math.round(input.coffees * 0.25);
    numbers.push({
      value: String(input.coffees),
      label: "cups of fuel",
      quip: `About ${litres} litres of pure momentum.`,
    });
  }
  if (input.peopleHelped != null) {
    numbers.push({
      value: String(input.peopleHelped),
      label: "people helped",
      quip: "That's not a metric. That's a legacy in progress.",
    });
  }
  numbers.push({
    value: String(input.wins.length),
    label: input.wins.length === 1 ? "headline win" : "headline wins",
    quip: "The ones you'll still be telling stories about in 2030.",
  });
  numbers.push({
    value: "365",
    label: "days of showing up",
    quip: "Consistency: the most underrated superpower.",
  });

  const personality = pick(PERSONALITIES);
  const topWin = input.wins[0];
  const story = {
    title: `${firstName}'s 2026, Wrapped`,
    subtitle: `A ${input.role.toLowerCase()}'s year of shipping, learning, and coming back stronger.`,
    numbers: numbers.slice(0, 4),
    biggestWin: {
      headline: "The win that defined your year",
      body: `${topWin} — that's the headline, but the real story is everything it took to get there: the early mornings, the false starts, and the moment you decided it was happening no matter what. ${input.wins[1] ? `And it wasn't a fluke — ${input.wins[1].charAt(0).toLowerCase()}${input.wins[1].slice(1)} proved the pattern.` : "One win like that can carry a whole year. Yours did."}`,
    },
    plotTwist: {
      headline: "Every great year has a plot twist",
      body: input.hardest
        ? `${input.hardest} — that was the moment 2026 could have gone sideways. Instead it became the turning point: the setback that sharpened your judgement and made the wins after it mean more.`
        : `Somewhere in the middle of the year, the plan met reality — and reality won a few rounds. You adjusted, kept moving, and the wins on this page are what came out the other side.`,
    },
    lesson: {
      headline: "What 2026 taught you",
      body: input.lesson
        ? `${input.lesson} That's not a quote for a poster — it's scar tissue turned into strategy, and it's the edge you carry into 2027.`
        : `Progress compounds quietly. The work that looked small in March became the foundation everything else stood on by December.`,
    },
    personality: {
      name: personality.name,
      blurb: `As a ${input.role.toLowerCase()}, your 2026 had a signature: ${personality.traits[0].toLowerCase()}, and it showed in every win on this page. The people who worked with you this year would recognise that instantly.`,
      traits: personality.traits,
    },
    prediction: {
      headline: "2027 is loading…",
      body: input.goal
        ? `Next up: ${input.goal.charAt(0).toLowerCase()}${input.goal.slice(1)}. Based on this year's trajectory, the bold prediction is simple — you won't just reach it, you'll make it look inevitable.`
        : `Based on this year's trajectory, the bold prediction is simple: the wins get bigger, the lessons get cheaper, and by December 2027 this page will look like a warm-up.`,
    },
    shareText: `My 2026, Wrapped: ${input.wins.length} headline win${input.wins.length === 1 ? "" : "s"}, one plot twist, zero regrets. Here's my year in work.`,
  };
  return story;
}
