#!/usr/bin/env node
// The same as the bare program, but a browser with this computer's microphone and speaker: what to
// compare it with.
import { createServer } from "node:http";
import { createInterface } from "node:readline";
import { chromium } from "playwright";

const say = (o) => console.log(JSON.stringify(o));
const site = createServer((_, r) =>
  r.setHeader("content-type", "text/html").end("<title>answer</title>"),
);
await new Promise((r) => site.listen(0, "127.0.0.1", r));
const browser = await chromium.launch({
  ignoreDefaultArgs: ["--mute-audio"],
  args: [
    "--use-fake-ui-for-media-stream",
    "--autoplay-policy=no-user-gesture-required",
  ],
});
const page = await browser.newPage();
await page.exposeFunction("say", say);
await page.goto(`http://localhost:${site.address().port}`);
await page.evaluate(async () => {
  const peer = new RTCPeerConnection();
  const own = await navigator.mediaDevices.getUserMedia({ audio: true });
  own.getTracks().forEach((t) => peer.addTrack(t, own));
  peer.onicecandidate = ({ candidate }) =>
    candidate && window.say(candidate.toJSON());
  peer.onconnectionstatechange = () =>
    window.say({ state: peer.connectionState });
  peer.ontrack = ({ streams }) => {
    const audio = new Audio();
    audio.srcObject = streams[0];
    void audio.play();
  };
  window.told = async (o) => {
    if (o.offer) {
      await peer.setRemoteDescription({ type: "offer", sdp: o.offer });
      await peer.setLocalDescription();
      await window.say({ answer: peer.localDescription.sdp });
    } else if (o.candidate) await peer.addIceCandidate(o);
  };
});
say({ devices: true });
let turn = Promise.resolve();
createInterface({ input: process.stdin })
  .on("line", (line) => {
    turn = turn.then(() =>
      page.evaluate((o) => window.told(o), JSON.parse(line)),
    );
  })
  .on("close", () =>
    turn.then(() => browser.close()).then(() => process.exit(0)),
  );
