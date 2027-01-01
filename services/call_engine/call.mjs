// A call of the bare program (or of the Linux app, tests/desktop/answers-call.mjs) with Chromium, on a computer with made-up sound devices (PulseAudio).
// Says whether each hears the other, and how much of Chromium's own sound comes back to it as an echo.
//   SAYS=<a WAV file> node services/call_engine/call.mjs <program> [its arguments]
import { execFileSync, spawn } from "node:child_process";
import { createServer } from "node:http";
import { createInterface } from "node:readline";
import { chromium } from "playwright";

const pactl = (...a) => execFileSync("pactl", a, { encoding: "utf8" }).trim();
const sink = (name) =>
  pactl("load-module", "module-null-sink", `sink_name=${name}`, "rate=48000");
sink("speaker");
sink("voice");
pactl(
  "load-module",
  "module-remap-source",
  "source_name=microphone",
  "master=voice.monitor",
);
pactl("set-default-sink", "speaker");
pactl("set-default-source", "microphone");
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** How loud `source` is over two seconds: 0 to 1 (RMS). */
async function loud(source) {
  const rec = spawn("parec", [
    "-d",
    source,
    "--format=s16le",
    "--rate=48000",
    "--channels=1",
  ]);
  const all = [];
  rec.stdout.on("data", (d) => all.push(d));
  await wait(2000);
  rec.kill();
  const sound = Buffer.concat(all);
  let sum = 0;
  const count = Math.floor(sound.length / 2);
  for (let i = 0; i < count; i++)
    sum += (sound.readInt16LE(i * 2) / 32768) ** 2;
  return Math.sqrt(sum / Math.max(count, 1));
}

const site = createServer((_, r) =>
  r.setHeader("content-type", "text/html").end("<title>call</title>"),
);
await new Promise((r) => site.listen(0, "127.0.0.1", r));
const browser = await chromium.launch({
  args: [
    "--use-fake-device-for-media-stream",
    "--use-fake-ui-for-media-stream",
    "--mute-audio",
    // What Chromium says: a recording, or its own beep every second.
    ...(process.env.SAYS
      ? [`--use-file-for-fake-audio-capture=${process.env.SAYS}`]
      : []),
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
// Speech-like noise, in bursts: a steady tone counts as noise and is filtered away.
const voice = spawn(
  "bash",
  [
    "-c",
    'ffmpeg -loglevel error -f lavfi -i "anoisesrc=color=pink:amplitude=0.6:r=48000,tremolo=f=3:d=0.9" -f s16le -ac 1 - | pacat -d voice --format=s16le --rate=48000 --channels=1',
  ],
  { detached: true },
);
await wait(2500);
out.microphone = await heard();
process.kill(-voice.pid);
// The speaker right beside the microphone: what Chromium says must not come back to it.
const echo = pactl(
  "load-module",
  "module-loopback",
  "source=speaker.monitor",
  "sink=voice",
  "latency_msec=40",
);
out.echoInTheRoom = await loud("microphone");
// It learns the room as it goes.
out.echoHeard = [];
for (let i = 0; i < 8; i++) out.echoHeard.push(await heard());
pactl("unload-module", echo);
console.log(JSON.stringify(out, null, 1));
tell({});
program.stdin.end();
await browser.close();
site.close();
const ok =
  out.speaker > 0.005 &&
  out.microphone > 0.01 &&
  out.echoHeard.at(-1) < out.echoInTheRoom / 5;
console.log(ok ? "linux call ok" : "linux call FAILED");
process.exit(ok ? 0 : 1);
