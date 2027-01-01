#!/usr/bin/env node
// Asks the call engine as the app does, to answer one call:
//   node services/call_engine/call.mjs services/call_engine/answer-engine.mjs <call-engine>
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";

const say = (o) => console.log(JSON.stringify(o));
const engine = spawn(process.argv[2], {
  stdio: ["pipe", "pipe", "inherit"],
});
const waiting = new Map();
createInterface({ input: engine.stdout }).on("line", (line) => {
  const { n, ok, no } = JSON.parse(line);
  const { done, failed } = waiting.get(n);
  waiting.delete(n);
  if (no === undefined) done(ok);
  else failed(new Error(no));
});
let last = 0;
const ask = (id, what) =>
  new Promise((done, failed) => {
    waiting.set(++last, { done, failed });
    engine.stdin.write(`${JSON.stringify({ n: last, id, ask: what })}\n`);
  });

const id = await ask(0, { do: "open", servers: [], relayOnly: false });
await ask(id, { do: "microphone" });
void (async () => {
  for (;;) {
    const news = await ask(id, { do: "next" }).catch(() => null); // Closed.
    if (!news) return;
    say(news.candidate ?? news);
  }
})();
for await (const line of createInterface({ input: process.stdin })) {
  const told = JSON.parse(line);
  if (told.offer) {
    await ask(id, { do: "remote", kind: "offer", sdp: told.offer });
    const sdp = await ask(id, { do: "answer" });
    await ask(id, { do: "local", kind: "answer", sdp });
    say({ answer: sdp });
  } else if (told.candidate) await ask(id, { do: "candidate", ...told });
}
say(await ask(id, { do: "pairs" }));
await ask(id, { do: "close" });
// It ends by itself once nobody asks any more.
const ended = new Promise((r) => engine.on("exit", r));
engine.stdin.end();
say({ engineEnded: await ended });
