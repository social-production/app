// A call of the bare program (or of the Linux app, tests/desktop/answers-call.mjs) with Chromium, on a computer with made-up sound devices (PulseAudio).
// Says whether each hears the other, and how much of Chromium's own sound comes back to it as an echo.
//   node services/call_engine/call.mjs <program> [its arguments]
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { createInterface } from "node:readline";
import { chromium } from "playwright";

import { loud, sameRoom, soundDevices, speech, talk, wait } from "./sound.mjs";

soundDevices();
const site = createServer((_, r) =>
  r.setHeader("content-type", "text/html").end("<title>call</title>"),
);
await new Promise((r) => site.listen(0, "127.0.0.1", r));
const browser = await chromium.launch({
  args: [
    "--use-fake-device-for-media-stream",
    "--use-fake-ui-for-media-stream",
    "--mute-audio",
    `--use-file-for-fake-audio-capture=${speech()}`,
  ],
});
const page = await browser.newPage();
const program = spawn(process.argv[2], process.argv.slice(3), {
  stdio: ["pipe", "pipe", "inherit"],
});
const tell = (o) => program.stdin.write(`${JSON.stringify(o)}\n`);
await page.exposeFunction("tell", tell);
await page.goto(`http://localhost:${site.address().port}`);
const began = Date.now();
createInterface({ input: program.stdout }).on("line", (line) => {
  const said = JSON.parse(line);
  if (said.answer)
    void page.evaluate((sdp) => window.answered(sdp), said.answer);
  else if (said.candidate) void page.evaluate((c) => window.theirs(c), said);
  else console.log(`${Date.now() - began} ms`, line);
});
await page.evaluate(async () => {
  const peer = (window.peer = new RTCPeerConnection());
  const early = [];
  window.theirs = (c) =>
    peer.remoteDescription ? peer.addIceCandidate(c) : early.push(c);
  window.answered = async (sdp) => {
    await peer.setRemoteDescription({ type: "answer", sdp });
    for (const c of early.splice(0)) await peer.addIceCandidate(c);
  };
  peer.onicecandidate = ({ candidate }) =>
    candidate && window.tell(candidate.toJSON());
  peer.ontrack = ({ streams }) => {
    const audio = new Audio();
    audio.srcObject = streams[0];
    void audio.play();
  };
  const own = await navigator.mediaDevices.getUserMedia({ audio: true });
  own.getTracks().forEach((t) => peer.addTrack(t, own));
  window.voice = (on) => own.getTracks().forEach((t) => (t.enabled = on));
  await peer.setLocalDescription();
  window.tell({ offer: peer.localDescription.sdp });
});

/** How loud what Chromium hears is over three seconds: 0 to 1 (RMS). */
async function heard() {
  const look = () =>
    page.evaluate(async () => {
      const all = [...(await window.peer.getStats()).values()];
      const s = all.find((x) => x.type === "inbound-rtp");
      return [s?.totalAudioEnergy ?? 0, s?.totalSamplesDuration ?? 0];
    });
  const [e0, t0] = await look();
  await wait(3000);
  const [e1, t1] = await look();
  return Math.sqrt((e1 - e0) / Math.max(t1 - t0, 0.001));
}

// The app takes its time to start; the sound a moment after connecting.
await page
  .waitForFunction(() => window.peer.connectionState === "connected", null, {
    timeout: 90_000,
  })
  .catch(() => console.log("never connected"));
await wait(3000);
const out = {};
out.speaker = await loud("speaker.monitor");
out.quiet = await heard();
const silent = talk();
await wait(2500);
out.microphone = await heard();
silent();
// The speaker right beside the microphone: what Chromium says must not come back to it.
const apart = sameRoom();
out.echoInTheRoom = await loud("microphone");
// It learns the room as it goes.
out.echoHeard = [];
for (let i = 0; i < 8; i++) out.echoHeard.push(await heard());
apart();
console.log(JSON.stringify(out, null, 1));
tell({});
program.stdin.end();
await browser.close();
site.close();
const ok =
  out.speaker > 0.005 &&
  out.microphone > 0.01 &&
  Math.max(...out.echoHeard.slice(-4)) < out.echoInTheRoom / 20;
console.log(ok ? "linux call ok" : "linux call FAILED");
process.exit(ok ? 0 : 1);
