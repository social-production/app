// The Linux app's own calls (ADR 0212): the page's call code runs unchanged on the app's engine.
import assert from 'node:assert/strict';
import { test } from 'node:test';

delete globalThis.RTCPeerConnection;
const { fake } = await import('./load.mjs');
delete globalThis.RTCPeerConnection;
fake(
  '#lib/holo/index.ts',
  `export const phonePicksSpeaker = () => false; export const phoneSpeaker = () => false; export const phoneSoundDone = () => {};`,
);

/** The app's side: what it was asked, and what it tells the page next. */
const asked = [];
const waiting = new Map();
const news = new Map();
let last = 0;
const tell = (id, what) => {
  if (waiting.has(id)) {
    waiting.get(id)(what);
    waiting.delete(id);
  } else news.set(id, [...(news.get(id) ?? []), what]);
};
const answers = {
  open: () => ++last,
  offer: () => 'my offer',
  answer: () => 'my answer',
  pairs: () => [],
  next: (id) => news.get(id)?.shift() ?? new Promise((r) => waiting.set(id, r)),
  close: (id) => tell(id, null),
};
const app = {
  invoke: async (command, { id, ask }) => {
    assert.equal(command, 'call_engine');
    if (ask.do !== 'next') asked.push([id, ask]);
    return (await answers[ask.do]?.(id)) ?? null;
  },
};
globalThis.window = { __TAURI_INTERNALS__: app };
const agent = (userAgent) =>
  Object.defineProperty(globalThis, 'navigator', { value: { userAgent }, configurable: true });
globalThis.Audio = class {
  setAttribute() {}
  remove() {}
  async play() {}
};
globalThis.document = { body: { append() {} } };
const settled = () => new Promise((r) => setTimeout(r, 5));
const did = () => asked.splice(0).map(([, ask]) => ask.do);

const { bringCallEngine } = await import('#lib/holo/callEngine.ts');
const { canCall, ownEngine } = await import('#lib/domain/calls.ts');
const { canSelectAudioOutput, createCallMedia } = await import('#lib/services/callMedia.ts');

test('only the Linux app gets it', () => {
  agent('Mozilla/5.0 (Linux; Android 15) Chrome');
  bringCallEngine();
  assert.equal(canCall(), false);
  agent('Mozilla/5.0 (X11; Linux x86_64) AppleWebKit');
  bringCallEngine();
  assert.deepEqual([canCall(), ownEngine(), canSelectAudioOutput()], [true, true, false]);
});

test('a browser keeps its own', () => {
  const engine = globalThis.RTCPeerConnection;
  const browsers = (globalThis.RTCPeerConnection = class {});
  bringCallEngine();
  assert.equal(globalThis.RTCPeerConnection, browsers);
  assert.equal(ownEngine(), false);
  globalThis.RTCPeerConnection = engine;
});

test('a whole call: microphone, offer, both sides’ addresses, mute, a relay, the end', async () => {
  const found = [];
  const path = [];
  const media = createCallMedia(
    [{ urls: 'stun:a' }],
    (c) => found.push(c.candidate),
    (state) => path.push(state),
  );
  await media.startLocalAudio();
  const offer = await media.createOffer();
  assert.deepEqual(offer, { type: 'offer', sdp: 'my offer' });
  assert.deepEqual(asked[0][1], { do: 'open', servers: [{ urls: 'stun:a' }], relayOnly: false });
  assert.deepEqual(did(), ['open', 'microphone', 'offer', 'local']);

  tell(last, { candidate: { candidate: 'candidate:1 1 udp 1 10.0.0.2 5000 typ host', sdpMid: '0', sdpMLineIndex: 0 } });
  await settled();
  assert.equal(found.length, 1);
  await media.acceptAnswer({ type: 'answer', sdp: 'their answer' });
  await media.addIceCandidate({ candidate: 'theirs', sdpMid: '0', sdpMLineIndex: 0 });
  assert.deepEqual(did(), ['remote', 'candidate']);

  tell(last, { ice: 'connected' });
  await settled();
  assert.deepEqual(path, ['ok']);

  media.setMuted(true);
  await settled();
  assert.deepEqual(asked.pop()[1], { do: 'mute', on: true });
  media.useRelay({ urls: 'turn:b', username: 'u', credential: 'c' });
  await media.createOffer(1);
  const [[, configure], [, again]] = asked;
  assert.deepEqual(configure.servers, [{ urls: 'stun:a' }, { urls: 'turn:b', username: 'u', credential: 'c' }]);
  assert.deepEqual(again, { do: 'offer', restart: true });
  did();

  media.stop();
  await settled();
  assert.deepEqual(did(), ['close']);
});

test('answering a call', async () => {
  const media = createCallMedia([], () => {});
  await media.startLocalAudio();
  const answer = await media.acceptOffer({ type: 'offer', sdp: 'their offer' });
  assert.deepEqual(answer, { type: 'answer', sdp: 'my answer' });
  assert.deepEqual(did(), ['open', 'microphone', 'remote', 'answer', 'local']);
  media.stop();
  await settled();
});

test('the engine stops in the middle of a call: the call hears that it failed', async () => {
  const path = [];
  const media = createCallMedia([], () => {}, (state) => path.push(state));
  await media.startLocalAudio();
  await media.createOffer();
  tell(last, Promise.reject(new Error('the call engine stopped')));
  await settled();
  assert.equal(path.at(-1), 'failed');
  media.stop();
  await settled();
  did();
});

test('a computer without a microphone: the call ends with a reason, and nothing stays open', async () => {
  answers.microphone = () => Promise.reject(new Error('no microphone'));
  const media = createCallMedia([], () => {});
  await assert.rejects(media.startLocalAudio(), /no microphone/);
  media.stop();
  await settled();
  assert.equal(did().at(-1), 'close');
});
