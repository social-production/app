// How long a caller keeps trying (ADR 0181), with the clock faked.
import assert from 'node:assert/strict';
import { beforeEach, mock, test } from 'node:test';

import './load.mjs';

const { CallerRing, giveUpAfter } = await import('../../ui/src/lib/domain/callTiming.ts');

/** A ring under way: how often it invited, and when (in seconds) and why it gave up. */
function ring(canWake) {
  const seen = { invites: 0, gaveUp: null, at: null };
  const began = Date.now();
  seen.ring = new CallerRing({
    canWake,
    invite: () => seen.invites++,
    giveUp: (why) => Object.assign(seen, { gaveUp: why, at: (Date.now() - began) / 1000 }),
  });
  return seen;
}

/** Let `seconds` pass, a second at a time, with what was promised in between. */
async function pass(seconds) {
  for (let i = 0; i < seconds; i++) {
    mock.timers.tick(1000);
    await Promise.resolve();
  }
}

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setInterval', 'setTimeout', 'Date'] });
});

test('nobody to wake: "Not available right now" after 15 seconds', async () => {
  const seen = ring(Promise.resolve(false));
  await pass(90);
  assert.deepEqual([seen.gaveUp, seen.at], ['unavailable', 15]);
});

test('a closed app can be woken: the caller waits a minute, and still ends as unavailable', async () => {
  const seen = ring(Promise.resolve(true));
  await pass(59);
  assert.equal(seen.gaveUp, null);
  assert.ok(seen.invites >= 23, 'the invite is repeated for the app that is still starting');
  await pass(31);
  assert.deepEqual([seen.gaveUp, seen.at], ['unavailable', 60]);
});

test('a phone rings 45 s, starts in 5.5 s and gets in touch before the caller gives up', () => {
  const delivered = 4;
  const ringing = 45;
  const starting = 5.5;
  assert.ok(delivered + ringing + starting < giveUpAfter(true, null) / 1000);
});

test('it cannot be told yet whether they can be woken: keep trying', async () => {
  const seen = ring(new Promise(() => {}));
  await pass(20);
  assert.equal(seen.gaveUp, null);
});

test('asking whether they can be woken fails: treated as no', async () => {
  const seen = ring(Promise.reject(new Error('offline')));
  await pass(20);
  assert.deepEqual([seen.gaveUp, seen.at], ['unavailable', 15]);
});

test('an open app rings and nobody picks up: "No answer" after 45 seconds', async () => {
  const seen = ring(Promise.resolve(false));
  await pass(1);
  seen.ring.acked();
  await pass(90);
  assert.deepEqual([seen.gaveUp, seen.at], ['unanswered', 45]);
});

test('an app that opened late still gets 25 seconds to be answered', async () => {
  const seen = ring(Promise.resolve(true));
  await pass(50);
  seen.ring.acked();
  await pass(24);
  assert.equal(seen.gaveUp, null);
  await pass(20);
  assert.deepEqual([seen.gaveUp, seen.at], ['unanswered', 75]);
});

test('a computer rings at once while the phone is still being woken: the phone gets its minute', async () => {
  const seen = ring(Promise.resolve(true));
  await pass(1);
  seen.ring.acked();
  await pass(58);
  assert.equal(seen.gaveUp, null);
});

test('stopped when answered: no more invites, no giving up', async () => {
  const seen = ring(Promise.resolve(true));
  await pass(10);
  const { invites } = seen;
  seen.ring.stop();
  await pass(90);
  assert.deepEqual([seen.invites, seen.gaveUp], [invites, null]);
});
