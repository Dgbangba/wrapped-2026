// Unit tests for the Wrapped 2026 story core. Run: node --test test/story.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanInput, validateInput, buildPrompt, parseStory, fallbackStory } from "../lib/story.mjs";

const sample = {
  name: "Adaeze Okafor",
  role: "Product designer",
  win1: "Shipped our app to 10,000 users",
  win2: "Promoted to senior designer",
  win3: "Mentored two juniors",
  projects: 12,
  meetings: 240,
  coffees: 365,
  peopleHelped: 40,
  hardest: "Our biggest client churned in March",
  lesson: "Ship small, ship often",
  goal: "Launch my own studio",
  vibe: "Bold",
  public: true,
};

test("cleanInput trims, clamps and filters wins", () => {
  const input = cleanInput({ ...sample, name: "  Ada  ", win2: "   ", projects: -5, coffees: "99999999" });
  assert.equal(input.name, "Ada");
  assert.equal(input.wins.length, 2);
  assert.equal(input.projects, null);
  assert.equal(input.coffees, 1_000_000);
});

test("cleanInput defaults vibe and public", () => {
  const input = cleanInput({ name: "X", role: "Y", win1: "Z", vibe: "Nope" });
  assert.equal(input.vibe, "Warm");
  assert.equal(input.public, true);
});

test("validateInput catches missing required fields", () => {
  assert.match(validateInput(cleanInput({})), /name/i);
  assert.match(validateInput(cleanInput({ name: "A" })), /role/i);
  assert.match(validateInput(cleanInput({ name: "A", role: "B" })), /win/i);
  assert.equal(validateInput(cleanInput(sample)), null);
});

test("buildPrompt includes facts and forbids invention", () => {
  const prompt = buildPrompt(cleanInput(sample));
  assert.match(prompt, /Adaeze Okafor/);
  assert.match(prompt, /10,000 users/);
  assert.match(prompt, /never invent/i);
  assert.match(prompt, /"shareText"/);
});

test("parseStory accepts clean JSON", () => {
  const story = parseStory(JSON.stringify(fallbackStory(cleanInput(sample))));
  assert.ok(story);
  assert.ok(story.title.length <= 60);
  assert.ok(story.numbers.length >= 1);
});

test("parseStory accepts fenced JSON with prose around it", () => {
  const inner = JSON.stringify(fallbackStory(cleanInput(sample)));
  const story = parseStory(`Here is your story!\n\`\`\`json\n${inner}\n\`\`\`\nEnjoy!`);
  assert.ok(story);
  assert.equal(story.biggestWin.headline, "The win that defined your year");
});

test("parseStory rejects garbage and empty stories", () => {
  assert.equal(parseStory("no json here"), null);
  assert.equal(parseStory(""), null);
  assert.equal(parseStory(null), null);
  assert.equal(parseStory(JSON.stringify({ title: "x" })), null); // no numbers/body
});

test("parseStory clamps overlong fields", () => {
  const obj = fallbackStory(cleanInput(sample));
  obj.title = "T".repeat(200);
  obj.shareText = "S".repeat(400);
  const story = parseStory(JSON.stringify(obj));
  assert.equal(story.title.length, 60);
  assert.equal(story.shareText.length, 180);
});

test("fallbackStory is complete and uses only given facts", () => {
  const story = fallbackStory(cleanInput(sample));
  assert.match(story.title, /Adaeze/);
  assert.match(story.biggestWin.body, /10,000 users/);
  assert.match(story.plotTwist.body, /churned in March/);
  assert.match(story.lesson.body, /Ship small/);
  assert.match(story.prediction.body, /studio/);
  assert.equal(story.numbers.length, 4);
  assert.equal(story.personality.traits.length, 3);
});

test("fallbackStory works with minimal input", () => {
  const story = fallbackStory(cleanInput({ name: "Solo", role: "Student", win1: "Passed finals" }));
  assert.ok(story.biggestWin.body.includes("Passed finals"));
  assert.ok(story.numbers.length >= 2);
  assert.ok(story.shareText.length > 0);
});

test("fallbackStory is deterministic per input", () => {
  const a = fallbackStory(cleanInput(sample));
  const b = fallbackStory(cleanInput(sample));
  assert.deepEqual(a, b);
});
