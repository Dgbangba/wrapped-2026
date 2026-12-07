// End-to-end checks against a running `netlify dev` (port 8898) with the
// stub gateway on 8791. Run via test/run-e2e.sh.
const BASE = "http://127.0.0.1:8898";
let passed = 0;
let failed = 0;
function check(name, cond, extra = "") {
  if (cond) { passed++; console.log(`  ✓ ${name}`); }
  else { failed++; console.log(`  ✗ ${name} ${extra}`); }
}

const payload = {
  name: "Adaeze Okafor",
  role: "Product designer",
  win1: "Shipped our app to 10,000 users",
  win2: "Promoted to senior designer",
  win3: "Mentored two juniors",
  projects: 12, meetings: 240, coffees: 365, peopleHelped: 40,
  hardest: "Our biggest client churned in March",
  lesson: "Ship small, ship often",
  goal: "Launch my own studio",
  vibe: "Bold", public: true,
};

console.log("Wrapped 2026 e2e");
{
  const res = await fetch(`${BASE}/`);
  const html = await res.text();
  check("home page serves", res.status === 200 && html.includes("Wrapped 2026"));
}
{
  const res = await fetch(`${BASE}/api/generate`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  check("generate returns 200", res.status === 200, JSON.stringify(data).slice(0, 200));
  check("generate used AI gateway path", data.source === "ai-gateway", `source=${data.source}`);
  check("story title from gateway", data.story?.title === "Adaeze's 2026, Wrapped");
  check("id is 8 chars", /^[a-z0-9]{8}$/.test(data.id ?? ""));
  globalThis.__id = data.id;
}
{
  const res = await fetch(`${BASE}/api/wrap?id=${globalThis.__id}`);
  const data = await res.json();
  check("wrap fetch returns stored story", res.status === 200 && data.story?.personality?.name === "The Quiet Shipper");
}
{
  const res = await fetch(`${BASE}/api/wrap?id=zzzzzzzz`);
  check("unknown wrap 404s", res.status === 404);
}
{
  const res = await fetch(`${BASE}/api/generate`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ name: "", role: "", win1: "" }),
  });
  check("empty submission rejected 400", res.status === 400);
}
{
  // Stub now returns garbage -> local fallback must still produce a story.
  const res = await fetch(`${BASE}/api/generate`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ ...payload, name: "Fallback Tester" }),
  });
  const data = await res.json();
  check("fallback story generated", res.status === 200 && data.source === "local", `source=${data.source}`);
  check("fallback uses user facts", data.story?.biggestWin?.body?.includes("10,000 users"));
}
{
  const res = await fetch(`${BASE}/api/gallery`);
  const data = await res.json();
  check("gallery lists public stories", res.status === 200 && data.items?.length >= 2, `items=${data.items?.length}`);
  check("gallery hides private fields", data.items.every((i) => !("payload" in i)));
}
{
  const res = await fetch(`${BASE}/r/${globalThis.__id}`);
  const html = await res.text();
  check("share link /r/:id serves app", res.status === 200 && html.includes("Wrapped 2026"));
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
