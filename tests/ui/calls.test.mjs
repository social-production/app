// A call between the app's real call sessions (ADR 0181): Ann calls Bob, who has several devices,
// some of them closed. The network, the microphone and the audio are stand-ins; the clock is faked.
import assert from 'node:assert/strict';
import { beforeEach, mock, test } from 'node:test';

import { fake } from './load.mjs';

/** Shared with the stand-ins below. */
const net = (globalThis.net = { devices: [], notices: [], lines: [], canWake: true, here: null });

fake(
  '#lib/services/calls.ts',
  `export const rememberPeer = () => {};
   export function openCallChannel(onEnvelope) {
     const me = globalThis.net.here;
     const link = { me, onEnvelope, open: true };
     globalThis.net.devices.push(link);
     return {
       send(envelope) {
         for (const other of globalThis.net.devices)
           if (other.open && other.me.person !== me.person && !other.me.blocks.has(me.person))
             queueMicrotask(() => other.open && other.onEnvelope({ ...envelope, fromUsername: me.person }));
       },
       close() { link.open = false; },
     };
   }`,
);
fake(
  '#lib/services/callNotices.ts',
  `export function ringClosedApps(chat, callId) {
     const say = (kind) => globalThis.net.notices.push(kind);
     say('call');
     return { canWake: Promise.resolve(globalThis.net.canWake), over: () => say('call-over'), missed: () => say('missed-call') };
   }`,
);
fake(
  '#lib/services/callMedia.ts',
  `export const configuredIceServers = () => [];
   export const createCallMedia = () => ({
     startLocalAudio: async () => {}, stop() {}, setMuted() {}, setSpeaker: async () => true,
     createOffer: async () => ({ type: 'offer', sdp: 'o' }),
     acceptOffer: async () => ({ type: 'answer', sdp: 'a' }),
     acceptAnswer: async () => {}, addIceCandidate: async () => {}, localCandidates: () => [], look() {}, keep: async () => '',
   });`,
);
fake('#lib/services/callRelay.ts', `export const callRelay = async (id) => globalThis.net.relay?.(id) ?? null; export const memberRelays = async () => []; export const relayAnswers = async () => false; export const relayServer = async () => null;`);
fake('#lib/services/messages.ts', `export const logChatCall = async (chat, id, outcome) => { globalThis.net.lines.push(outcome); };`);
fake('#lib/features/calls/micPrimer.svelte.ts', `export const micReady = async () => true; export const micWorked = () => {}; export const whyNot = () => '';`);

const { CallSession } = await import('../../ui/src/lib/features/calls/callSession.svelte.ts');

const CHAT = 'ann.direct.1';

/** One device. `connect` is when its app is open and in touch with the network. */
function device(person, { open = true, blocks = [] } = {}) {
  const session = new CallSession();
  const me = { person, blocks: new Set(blocks) };
  const it = {
    session,
    connect() {
      net.here = me;
      session.connect();
    },
    get phase() {
      return session.view.phase;
    },
  };
  if (open) it.connect();
  return it;
}

async function pass(seconds) {
  for (let i = 0; i < seconds * 4; i++) {
    mock.timers.tick(250);
    for (let j = 0; j < 20; j++) await Promise.resolve();
  }
}

/** Ann calls Bob; returns her device and the call's id. */
async function annCalls() {
  const ann = device('ann');
  await ann.session.placeDirectCall(CHAT, 'Bob');
  return { ann, id: ann.session.view.callId };
}

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setInterval', 'setTimeout', 'Date'] });
  Object.assign(net, { devices: [], notices: [], lines: [], canWake: true });
});

test('an open app rings, is answered, and the call connects', async () => {
  const bob = device('bob');
  const { ann } = await annCalls();
  await pass(1);
  assert.equal(bob.phase, 'ringing');
  assert.equal(bob.session.view.peerName, 'ann');
  await bob.session.acceptCall();
  await pass(1);
  assert.deepEqual([ann.phase, bob.phase], ['active', 'active']);
  assert.deepEqual(net.notices, ['call', 'call-over'], 'his closed phones stop ringing');
});

test('a closed phone: the push opens the call, Accept is pressed before it is connected', async () => {
  const { ann, id } = await annCalls();
  await pass(8);
  const phone = device('bob', { open: false });
  // The phone's notification opened the app on this call.
  assert.ok(phone.session.incoming(id, CHAT, 'Ann'));
  assert.equal(phone.phase, 'ringing', 'the call shows before there is any connection');
  await phone.session.acceptCall();
  await pass(6);
  assert.equal(ann.phase, 'calling', 'and she keeps waiting');
  phone.connect();
  await pass(3);
  assert.deepEqual([ann.phase, phone.phase], ['active', 'active']);
});

test('a closed phone that opens after 50 seconds can still answer', async () => {
  const { ann } = await annCalls();
  await pass(50);
  const phone = device('bob');
  await pass(3);
  assert.equal(phone.phase, 'ringing', 'her repeated invite reaches it');
  await pass(15);
  await phone.session.acceptCall();
  await pass(1);
  assert.deepEqual([ann.phase, phone.phase], ['active', 'active']);
});

test('no device can be reached: "Not available right now", and a missed call', async () => {
  net.canWake = false;
  const { ann } = await annCalls();
  await pass(16);
  assert.equal(ann.phase, 'unavailable');
  assert.deepEqual(net.notices, ['call', 'missed-call']);
  assert.deepEqual(net.lines, ['missed']);
});

test('she hangs up first: the ringing stops and a missed call is left', async () => {
  const bob = device('bob');
  const { ann, id } = await annCalls();
  await pass(3);
  ann.session.hangUpCall();
  await pass(1);
  assert.equal(bob.phase, 'ended');
  assert.deepEqual(net.notices, ['call', 'missed-call']);
  // A push for the same call that arrives late doesn't ring again.
  assert.equal(bob.session.incoming(id, CHAT, 'Ann'), false);
});

test('a phone woken after she hung up is told so', async () => {
  const { ann, id } = await annCalls();
  await pass(3);
  ann.session.hangUpCall();
  const phone = device('bob', { open: false });
  phone.session.incoming(id, CHAT, 'Ann');
  phone.connect();
  await pass(1);
  assert.equal(phone.phase, 'ended');
});

test('one device answers, the others stop ringing', async () => {
  const desk = device('bob');
  const phone = device('bob');
  const { ann } = await annCalls();
  await pass(1);
  assert.deepEqual([desk.phase, phone.phase], ['ringing', 'ringing']);
  await phone.session.acceptCall();
  await pass(1);
  assert.deepEqual([ann.phase, phone.phase, desk.phase], ['active', 'active', 'ended']);
  assert.equal(desk.session.view.notice, 'Answered on another device');
  await pass(10);
  assert.equal(desk.phase === 'ringing', false, 'and it does not start again');
});

test('two devices answer at the same moment: one gets the call', async () => {
  const desk = device('bob');
  const phone = device('bob');
  const { ann } = await annCalls();
  await pass(1);
  await Promise.all([phone.session.acceptCall(), desk.session.acceptCall()]);
  await pass(2);
  assert.equal(ann.phase, 'active');
  assert.deepEqual([desk.phase, phone.phase].sort(), ['active', 'ended']);
});

test('declining on one device ends the call on all of them', async () => {
  const desk = device('bob');
  const phone = device('bob');
  const { ann } = await annCalls();
  await pass(1);
  phone.session.declineCall();
  await pass(1);
  assert.deepEqual([ann.phase, desk.phase, phone.phase], ['declined', 'ended', 'idle']);
  assert.deepEqual(net.notices, ['call', 'call-over'], 'no missed call for one he declined');
  assert.deepEqual(net.lines, ['declined']);
});

test('declining before the phone is connected still reaches her', async () => {
  const { ann, id } = await annCalls();
  const phone = device('bob', { open: false });
  phone.session.incoming(id, CHAT, 'Ann');
  phone.session.declineCall();
  await pass(3);
  assert.equal(ann.phase, 'calling');
  phone.connect();
  await pass(3);
  assert.equal(ann.phase, 'declined');
});

test('closing the app on one device while it rings leaves the others ringing', async () => {
  const desk = device('bob');
  const phone = device('bob');
  const { ann } = await annCalls();
  await pass(1);
  desk.session.disconnect();
  await pass(3);
  assert.deepEqual([ann.phase, phone.phase], ['calling', 'ringing']);
});

test('a computer already in another call does not end one the phone answered', async () => {
  const phone = device('bob');
  const desk = device('bob');
  const { ann } = await annCalls();
  await pass(1);
  await phone.session.acceptCall();
  await pass(1);
  desk.session.reply({ callId: ann.session.view.callId, conversationId: CHAT }, 'reject');
  await pass(1);
  assert.deepEqual([ann.phase, phone.phase], ['active', 'active']);
});

test('nobody ends the ring: it stops by itself', async () => {
  const phone = device('bob');
  phone.session.incoming('x', CHAT, 'Ann');
  await pass(89);
  assert.equal(phone.phase, 'ringing');
  await pass(2);
  assert.equal(phone.phase, 'ended');
});

test('someone he blocked hears that he is not available, and nothing rings', async () => {
  const bob = device('bob', { blocks: ['ann'] });
  const { ann } = await annCalls();
  await pass(5);
  assert.equal(bob.phase, 'idle');
  await pass(56);
  assert.equal(ann.phase, 'unavailable');
});
