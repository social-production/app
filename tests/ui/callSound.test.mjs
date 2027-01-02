// The call screen is told when no sound can get through (27 Dec 2026: a silent call that kept counting).
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

import { fake } from "./load.mjs";

/** The Android app's side of the Speaker button; `null` is a browser. */
globalThis.phone = null;
fake(
  "#lib/holo/index.ts",
  `export const phonePicksSpeaker = () => globalThis.phone !== null;
   export const phoneSpeaker = (on) => (globalThis.phone.push(on ? 'loud' : 'ear'), !globalThis.phone.refuses);
   export const phoneSoundDone = () => globalThis.phone?.push('done');`,
);

let peer;
globalThis.RTCPeerConnection = class {
  iceConnectionState = "new";
  connectionState = "new";
  constructor() {
    peer = this;
  }
  close() {}
};
globalThis.Audio = class {
  setAttribute() {}
  remove() {}
};
globalThis.document = { body: { append() {} } };

const { canSelectAudioOutput, createCallMedia } =
  await import("#lib/services/callMedia.ts");

let said;
let media;
beforeEach(() => {
  said = [];
  globalThis.phone = null;
  media = createCallMedia(
    [],
    () => {},
    (state) => said.push(state),
  );
});

const ice = (state) => {
  peer.iceConnectionState = state;
  peer.oniceconnectionstatechange?.();
};
const whole = (state) => {
  peer.connectionState = state;
  peer.onconnectionstatechange?.();
};

test("no route: the connection fails while its ICE state stays disconnected", () => {
  ice("checking");
  ice("disconnected");
  whole("failed");
  assert.deepEqual(said, ["failed"]);
});

test("a short drop is not called a failure, and coming back is ok", () => {
  ice("connected");
  ice("disconnected");
  whole("disconnected");
  ice("connected");
  assert.deepEqual(said, ["ok", "ok"]);
});

test("the other side hanging up is heard at once, and only once the call has a way", () => {
  const line = new EventTarget();
  const turn = (state) => {
    line.state = state;
    line.dispatchEvent(new Event("statechange"));
  };
  peer.getSenders = () => [{ transport: line }];
  ice("checking");
  turn("connecting");
  ice("connected");
  turn("connected");
  // A new way in the same call is no end.
  ice("disconnected");
  ice("connected");
  assert.deepEqual(said, ["ok", "ok"]);
  turn("closed");
  assert.deepEqual(said, ["ok", "ok", "over"]);
  media.stop();
  turn("closed");
  assert.equal(said.length, 3, "a call that is over doesn't listen");
});

test("a call that is over says nothing more", () => {
  media.stop();
  whole("failed");
  assert.deepEqual(said, []);
});

test("the Android app has a Speaker button; a page that cannot pick an output has none", async () => {
  assert.equal(canSelectAudioOutput(), false);
  assert.equal(await media.setSpeaker(true), false);
  globalThis.phone = [];
  assert.equal(canSelectAudioOutput(), true);
  assert.equal(await media.setSpeaker(true), true);
  assert.deepEqual(globalThis.phone, ["loud"]);
});

test("on the phone the sound starts at the ear, stays where you put it, and is let go at the end", async () => {
  globalThis.phone = [];
  ice("connected");
  await media.setSpeaker(true);
  ice("completed");
  media.stop();
  assert.deepEqual(globalThis.phone, ["ear", "loud", "loud", "done"]);
});

test("a phone that refuses the loudspeaker stays at the ear", async () => {
  globalThis.phone = Object.assign([], { refuses: true });
  assert.equal(await media.setSpeaker(true), false);
  ice("connected");
  assert.deepEqual([...globalThis.phone], ["loud", "ear"]);
});

test("the first try through a relay guesses no ports, so the relay doesn't wait behind them", async () => {
  Object.assign(peer, {
    localDescription: null,
    createOffer: async () => ({ type: "offer", sdp: "" }),
    setLocalDescription: async () => {},
    getConfiguration: () => ({}),
    setConfiguration: (c) => (peer.servers = c.iceServers),
  });
  const offered = async (round) => {
    await media.createOffer(round);
    const candidate =
      "candidate:1 1 udp 1677729535 203.0.113.7 40000 typ srflx raddr 10.0.0.2 rport 5000 generation 0";
    peer.onicecandidate({
      candidate: {
        toJSON: () => ({ candidate, sdpMid: "0", sdpMLineIndex: 0 }),
      },
    });
    return media.localCandidates().length;
  };
  assert.ok((await offered(0)) > 1, "directly: the likely next ports too");
  media.useRelay({ urls: "turn:x" });
  assert.equal(await offered(1), 1);
  assert.deepEqual(peer.servers, [{ urls: "turn:x" }]);
  assert.ok((await offered(2)) > 1, "and again after that");
});
