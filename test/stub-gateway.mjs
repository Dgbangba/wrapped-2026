// Stub AI Gateway: implements the OpenAI chat-completions shape the SDK
// calls. First request returns a valid story; later requests return garbage
// so the local fallback path is exercised too. Listens on 127.0.0.1:8791.
import { createServer } from "node:http";

let calls = 0;
const goodStory = {
  title: "Adaeze's 2026, Wrapped",
  subtitle: "A designer's year of shipping big and learning fast.",
  numbers: [
    { value: "12", label: "projects shipped", quip: "One a month, like clockwork." },
    { value: "240", label: "meetings survived", quip: "And still shipped. Heroic." },
    { value: "365", label: "cups of fuel", quip: "A cup a day keeps the deadlines away." },
    { value: "40", label: "people helped", quip: "Forty people had a better year because of you." },
  ],
  biggestWin: { headline: "10,000 users and counting", body: "You shipped the app and 10,000 people showed up. That is the headline of your year, full stop." },
  plotTwist: { headline: "March tried to break the roadmap", body: "Your biggest client churned in March. You rebuilt the plan and came back stronger." },
  lesson: { headline: "Ship small, ship often", body: "Momentum beats perfection — you proved it twelve times this year." },
  personality: { name: "The Quiet Shipper", blurb: "You let the work talk, and it had plenty to say.", traits: ["Ships steadily", "Calm under pressure", "Lifts others"] },
  prediction: { headline: "The studio era begins", body: "2027 is when you launch your own studio — and the waitlist forms fast." },
  shareText: "My 2026, Wrapped: 12 projects, 10,000 users, one plot twist. What a year.",
};

createServer((req, res) => {
  let body = "";
  req.on("data", (c) => (body += c));
  req.on("end", () => {
    calls++;
    const content = calls === 1 ? JSON.stringify(goodStory) : "definitely not json";
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({
      id: "chatcmpl-stub",
      object: "chat.completion",
      model: "stub",
      choices: [{ index: 0, message: { role: "assistant", content }, finish_reason: "stop" }],
      usage: { prompt_tokens: 10, completion_tokens: 10, total_tokens: 20 },
    }));
  });
}).listen(8791, "127.0.0.1", () => console.log("stub gateway on 127.0.0.1:8791"));
