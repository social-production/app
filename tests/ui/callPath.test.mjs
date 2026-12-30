// Two real call sessions over a network that loses signals (ADR 0200): the sound still gets
// through, and a path that fails is tried again. The stand-in audio "connects" once both sides
// hold an answer and one of each other's candidates, as between two home routers.
import assert from "node:assert/strict";
import { beforeEach, mock, test } from "node:test";

import { fake } from "./load.mjs";

const net = (globalThis.net = {
  devices: [],
  sent: [],
  media: [],
  lose: () => false,
  here: null,
});

fake(
  "#lib/services/calls.ts",
  `export const rememberPeer = () => {};
   export function openCallChannel(onEnvelope) {
     const link = { me: globalThis.net.here, onEnvelope, open: true };
     globalThis.net.devices.push(link);
     return {
       send(envelope) {
         const { net } = globalThis;
         net.sent.push(link.me + ' ' + envelope.type);
         if (net.lose(link.me, envelope, net.sent.filter((s) => s === link.me + ' ' + envelope.type).length)) return;
         for (const other of net.devices)
           if (other.open && other.me !== link.me) queueMicrotask(() => other.onEnvelope({ ...envelope, fromUsername: link.me }));
       },
       close() { link.open = false; },
     };
   }`,
);
fake(
  "#lib/services/callNotices.ts",
  `export const ringClosedApps = () => ({ canWake: Promise.resolve(false), over() {}, missed() {} });`,
);
fake(
  "#lib/services/callRelay.ts",
  `export const callRelay = async (id) => globalThis.net.relay?.(id) ?? null;`,
);
fake("#lib/services/messages.ts", `export const logChatCall = async () => {};`);
fake(
  "#lib/features/calls/micPrimer.svelte.ts",
  `export const micReady = async () => true; export const micWorked = () => {};`,
);
fake(
  "#lib/services/callMedia.ts",
  `export const configuredIceServers = () => [];
   export function createCallMedia(servers, onCandidate, onPath) {
     const m = {
       mine: [], theirs: new Set(), round: 0, described: null, onPath,
       gather(sdp) { m.round = Number(sdp.slice(1)); m.mine = [{ candidate: 'c' + m.round }]; onCandidate(m.mine[0]); },
       startLocalAudio: async () => {}, stop() {}, setMuted() {}, setSpeaker: async () => true,
       createOffer: async (round = 0) => { const sdp = 'o' + round; m.gather(sdp); return { type: 'offer', sdp }; },
       acceptOffer: async (offer) => { m.gather(offer.sdp); m.described = m.round; m.look(); return { type: 'answer', sdp: 'a' + m.round }; },
       acceptAnswer: async (answer) => {
         const round = Number(answer.sdp.slice(1));
         if (m.described === round) throw new Error('InvalidStateError');
         m.described = round;
         m.look();
       },
       addIceCandidate: async (c) => { m.theirs.add(c.candidate); m.look(); },
       localCandidates: () => m.mine, relays: [], addRelay(r) { m.relays.push(r); }, kept: 0, look() {}, keep: async () => { m.kept++; return 'seen'; },
       get through() { return m.described === m.round && m.theirs.has('c' + m.round); },
       look() { const all = globalThis.net.media; if (all.length === 2 && all.every((x) => x.through)) for (const x of all) x.onPath('ok'); },
     };
     globalThis.net.media.push(m);
     return m;
   }`,
);

const { CallSession } =
  await import("../../ui/src/lib/features/calls/callSession.svelte.ts");

function device(person) {
  const session = new CallSession();
  net.here = person;
  session.connect();
  return session;
}

async function pass(seconds) {
  for (let i = 0; i < seconds * 4; i++) {
    mock.timers.tick(250);
    for (let j = 0; j < 20; j++) await Promise.resolve();
  }
}

/** Ann calls, Bob picks up; both sessions. */
async function talk() {
  const [ann, bob] = [device("ann"), device("bob")];
  await ann.placeDirectCall("ann.direct.1", "Bob");
  await pass(1);
  await bob.acceptCall();
  await pass(1);
  return { ann, bob };
}
const sound = () => net.media.length === 2 && net.media.every((m) => m.through);
const count = (what) => net.sent.filter((s) => s === what).length;

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ["setInterval", "setTimeout", "Date"] });
  Object.assign(net, {
    devices: [],
    sent: [],
    media: [],
    lose: () => false,
    relay: undefined,
  });
});

test("candidates that got lost are said again until there is sound, and then no more", async () => {
  net.lose = (who, e, nth) => e.type === "ice" && nth === 1;
  await talk();
  assert.equal(sound(), false, "the first ones were lost");
  await pass(3);
  assert.equal(sound(), true);
  const said = net.sent.length;
  await pass(20);
  assert.equal(net.sent.length, said, "quiet once there is a path");
});

test("an answer that got lost is said again", async () => {
  net.lose = (who, e, nth) => e.type === "answer" && nth === 1;
  const { ann, bob } = await talk();
  assert.equal(ann.view.phase, "calling");
  await pass(4);
  assert.deepEqual([ann.view.phase, bob.view.phase], ["active", "active"]);
  assert.equal(sound(), true);
});

test("every signal arriving twice changes nothing", async () => {
  const twice = net.devices;
  net.lose = (who, e) => {
    for (const other of twice.concat(net.devices))
      if (other.me !== who)
        queueMicrotask(() => other.onEnvelope({ ...e, fromUsername: who }));
    return false;
  };
  const { ann, bob } = await talk();
  await pass(3);
  assert.deepEqual([ann.view.phase, bob.view.phase], ["active", "active"]);
  assert.equal(sound(), true);
});

test("a path that fails is tried again with new candidates, and the call goes on", async () => {
  const { ann, bob } = await talk();
  assert.equal(sound(), true);
  const since = ann.view.connectedAt;
  await pass(5);
  for (const m of net.media) m.theirs.clear();
  for (const m of [...net.media]) m.onPath("failed");
  assert.match(ann.view.notice, /No audio/);
  await pass(1);
  assert.equal(net.media[0].round, 1);
  assert.equal(sound(), true);
  assert.deepEqual([ann.view.notice, bob.view.notice], [null, null]);
  assert.equal(ann.view.connectedAt, since, "the timer is not started again");
});

test("networks that never reach each other: a few tries, the notice stays, then quiet", async () => {
  net.lose = (who, e) => e.type === "ice";
  const { ann, bob } = await talk();
  for (let i = 0; i < 10; i++) {
    for (const m of [...net.media]) m.onPath("failed");
    await pass(15);
  }
  assert.equal(net.media[0].round, 5, "five more tries");
  assert.deepEqual(
    [ann.view.phase, bob.view.phase],
    ["active", "active"],
    "nobody is hung up on",
  );
  assert.match(ann.view.notice, /No audio/);
  const said = net.sent.length;
  await pass(60);
  assert.equal(net.sent.length, said);
});

test("an app from before this ignores the new tries, and is not hung up on", async () => {
  const { ann, bob } = await talk();
  net.lose = (who, e) => who === "ann" && e.type === "offer";
  ann.media.onPath("failed");
  await pass(90);
  assert.deepEqual([ann.view.phase, bob.view.phase], ["active", "active"]);
  assert.ok(count("ann offer") < 40, "and it stops asking");
});

test("no path after some seconds: the caller tries again without waiting for the browser", async () => {
  net.lose = (who, e) => e.type === "ice" && net.media[0].round === 0;
  const { ann } = await talk();
  await pass(4);
  assert.equal(net.media[0].round, 0);
  await pass(5);
  assert.equal(net.media[0].round, 1);
  assert.equal(sound(), true);
  assert.equal(ann.view.notice, null);
});

test("hanging up stops everything", async () => {
  net.lose = (who, e) => e.type === "ice";
  const { ann } = await talk();
  ann.hangUpCall();
  const said = net.sent.length;
  await pass(30);
  assert.equal(net.sent.length, said);
});

test("the browser reports one failure twice: one new try, and one record of it on each side", async () => {
  net.lose = (who, e) => e.type === "ice";
  await talk();
  for (const m of [...net.media]) {
    m.onPath("failed");
    m.onPath("failed");
  }
  await pass(1);
  assert.deepEqual(
    net.media.map((m) => m.kept),
    [1, 1],
  );
  assert.equal(net.media[0].round, 1);
  for (const m of [...net.media]) m.onPath("failed");
  assert.deepEqual(
    net.media.map((m) => m.kept),
    [2, 2],
    "the next try has its own",
  );
});

test("with a relay: direct first, and after a moment both sides try again with it", async () => {
  const asked = [];
  net.relay = (id) => (asked.push(id), { urls: "turn:x" });
  net.lose = (who, e) => e.type === "ice" && net.media[0].round === 0;
  const { ann } = await talk();
  assert.deepEqual(
    net.media.map((m) => m.relays.length),
    [0, 0],
    "a direct call would not touch it",
  );
  await pass(4);
  assert.equal(net.media[0].round, 1, "sooner than without one");
  assert.deepEqual(
    net.media.map((m) => m.relays.length),
    [1, 1],
  );
  assert.deepEqual(
    asked,
    [ann.view.callId, ann.view.callId],
    "each asks once, for the same call",
  );
  assert.equal(sound(), true);
});

test("a call that goes direct never uses the relay", async () => {
  net.relay = () => ({ urls: "turn:x" });
  await talk();
  await pass(30);
  assert.deepEqual(
    net.media.map((m) => [m.round, m.relays.length]),
    [
      [0, 0],
      [0, 0],
    ],
  );
});

// "Only call directly" (Settings, Privacy). The two devices share this process, so the switch is
// thrown for the one that reads it.
const { onlyDirect } =
  await import("../../ui/src/lib/stores/onlyDirect.svelte.ts");

/** A call that finds no way, with the switch on for one of the two: who asked for a relay. */
async function directFor(who) {
  const asked = [];
  net.relay = (id) => (asked.push(id), { urls: "turn:x" });
  net.lose = (from, e) => e.type === "ice";
  const [ann, bob] = [device("ann"), device("bob")];
  for (const session of [ann, bob])
    Object.defineProperty(session, "onlyDirect", {
      get: () => (session === ann ? "ann" : "bob") === who,
    });
  await ann.placeDirectCall("ann.direct.1", "Bob");
  await pass(1);
  await bob.acceptCall();
  await pass(60);
  assert.ok(net.media[0].round > 1, "it kept trying");
  return { ann, bob, asked, relays: net.media.map((m) => m.relays.length) };
}

for (const who of ["ann", "bob"])
  test(`only direct on ${who}'s phone: neither side asks a relay, and only ${who} is told why`, async () => {
    const { ann, bob, asked, relays } = await directFor(who);
    assert.deepEqual([asked, relays], [[], [0, 0]]);
    assert.match(ann.view.notice, /No audio/);
    const hints = [ann.view.hint, bob.view.hint];
    assert.match(hints[who === "ann" ? 0 : 1], /Only call directly/);
    assert.equal(hints[who === "ann" ? 1 : 0], null);
  });

test("switched on during a call: the relay that was asked for is not used", async () => {
  net.relay = () => ({ urls: "turn:x" });
  net.lose = (who, e) => e.type === "ice";
  const { ann } = await talk();
  onlyDirect.on = true;
  try {
    await pass(20);
    assert.ok(net.media[0].round > 0);
    assert.deepEqual(
      net.media.map((m) => m.relays.length),
      [0, 0],
    );
    assert.match(ann.view.hint, /Only call directly/);
  } finally {
    onlyDirect.on = false;
  }
});
