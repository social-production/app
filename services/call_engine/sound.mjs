// A computer's sound, made up with PulseAudio, for the tests of calls: a speaker and a microphone whose
// sound can be measured and made.
import { execFileSync, spawn } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const pactl = (...a) => execFileSync("pactl", a, { encoding: "utf8" }).trim();

/** From here on the computer has this speaker and this microphone. */
export function soundDevices() {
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
}

/** How loud `source` is over two seconds: 0 to 1 (RMS). */
export async function loud(source) {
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

/** Somebody talks into the microphone, until the answer is called. Speech-like noise, in bursts: a
 * steady tone counts as noise and is filtered away. */
export function talk() {
  const voice = spawn(
    "bash",
    [
      "-c",
      'ffmpeg -loglevel error -f lavfi -i "anoisesrc=color=pink:amplitude=0.6:r=48000,tremolo=f=3:d=0.9" -f s16le -ac 1 - | pacat -d voice --format=s16le --rate=48000 --channels=1',
    ],
    { detached: true },
  );
  return () => process.kill(-voice.pid);
}

/** The speaker right beside the microphone, until the answer is called. */
export function sameRoom() {
  const echo = pactl(
    "load-module",
    "module-loopback",
    "source=speaker.monitor",
    "sink=voice",
    "latency_msec=40",
  );
  return () => pactl("unload-module", echo);
}

/** A recording of a person talking, for Chromium to say. Not its own beep each second: no engine learns
 * an echo from that reliably (1 Jan 2027: 2 calls of 4; with speech 4 of 4, from the first seconds). */
export function speech() {
  const [spoken, out] = ["spoken.wav", "speech.wav"].map((n) =>
    join(tmpdir(), n),
  );
  const words = new URL("../../docs/plans/LINUX-CALLS.md", import.meta.url)
    .pathname;
  execFileSync("espeak-ng", ["-s", "150", "-f", words, "-w", spoken]);
  const make = ["-af", "loudnorm=I=-20", "-ar", "48000", "-ac", "1", out];
  execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-i", spoken, ...make]);
  return out;
}
