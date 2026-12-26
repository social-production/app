// The five seconds a final vote can be undone in (ADR 0190). Run: npm run test -w ui
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { setImmediate } from 'node:timers';

import { UNDO_MS, VoteHold } from '../src/lib/domain/voteHold.ts';

let hold, sent, timers, view, stored, refuse;

/** Let every promise that is ready run. */
const settle = () => new Promise((resolve) => setImmediate(resolve));
const vote = (proposal, choice = 'Yes', more = {}) => ({
  project: 'p',
  proposal,
  choice,
  ...more,
});

beforeEach(() => {
  sent = [];
  timers = [];
  stored = new Map();
  refuse = null;
  hold = new VoteHold({
    send: async (v) => {
      if (refuse) throw new Error(refuse);
      sent.push(`${v.proposal}:${v.choice}`);
    },
    later: (ms, then) => {
      const timer = { ms, then };
      timers.push(timer);
      return () => (timers = timers.filter((other) => other !== timer));
    },
    show: (next) => (view = next),
    keep: (v, going) => stored.set(v.proposal, going),
    forget: (v) => stored.delete(v.proposal),
    explain: (e) => e.message,
    alreadyIn: (e) => e.message.includes('already voted'),
  });
});

test('a vote waits five seconds, shows as answered, then goes', async () => {
  hold.hold(vote('a'));
  await settle();
  assert.deepEqual(sent, []);
  assert.equal(view.answers.a, 'Yes');
  assert.equal(stored.get('a'), false);
  assert.equal(timers[0].ms, UNDO_MS);
  timers[0].then();
  await settle();
  assert.deepEqual(sent, ['a:Yes']);
  assert.equal(view.waiting, null);
  assert.equal(view.answers.a, 'Yes', 'still answered while the network catches up');
  assert.equal(stored.size, 0);
});

test('undo sends nothing and the buttons come back', async () => {
  hold.hold(vote('a'));
  hold.undo();
  await hold.flush();
  assert.deepEqual(sent, []);
  assert.deepEqual(timers, []);
  assert.deepEqual(view, { waiting: null, failed: [], answers: {} });
  assert.equal(stored.size, 0);
  hold.hold(vote('a', 'No'));
  await hold.flush();
  assert.deepEqual(sent, ['a:No'], 'the other answer after an undo');
});

test('a second vote sends the first at once, each on its own proposal', async () => {
  hold.hold(vote('a', 'Yes'));
  hold.hold(vote('b', 'No'));
  await settle();
  assert.deepEqual(sent, ['a:Yes']);
  assert.equal(view.waiting.proposal, 'b');
  hold.undo();
  await hold.flush();
  assert.deepEqual(sent, ['a:Yes'], 'undo takes back only the second');
  assert.deepEqual(view.answers, { a: 'Yes' });
});

test('a double tap counts once, also with the other answer', async () => {
  hold.hold(vote('a', 'Yes'));
  hold.hold(vote('a', 'No'));
  await hold.flush();
  hold.hold(vote('a', 'No'));
  await hold.flush();
  assert.deepEqual(sent, ['a:Yes']);
});

test('leaving sends what waits, and flush answers when it has arrived', async () => {
  hold.hold(vote('a'));
  assert.equal(await hold.flush(), true);
  assert.deepEqual(sent, ['a:Yes']);
  assert.deepEqual(timers, []);
  assert.equal(await hold.flush(), true, 'nothing left to send');
});

test('a vote that fails says so, keeps itself, and can be tried again', async () => {
  refuse = 'No connection';
  hold.hold(vote('a'));
  assert.equal(await hold.flush(), false);
  assert.equal(view.failed[0].why, 'No connection');
  assert.deepEqual(view.answers, {}, 'the card asks again');
  assert.equal(stored.get('a'), true, 'still remembered on the device');
  assert.equal(await hold.flush(), true, 'an old failure does not stop signing out');
  refuse = null;
  hold.retry('a');
  await settle();
  assert.deepEqual(sent, ['a:Yes']);
  assert.deepEqual(view.failed, []);
  assert.equal(stored.size, 0);
});

test('a failed vote can be given up, or answered anew', async () => {
  refuse = 'This vote has closed.';
  hold.hold(vote('a'));
  await hold.flush();
  hold.dismiss('a');
  assert.deepEqual(view.failed, []);
  assert.equal(stored.size, 0);
  hold.hold(vote('b'));
  await hold.flush();
  refuse = null;
  hold.hold(vote('b', 'No'));
  assert.deepEqual(view.failed, []);
  await hold.flush();
  assert.deepEqual(sent, ['b:No']);
});

test('one failure does not stop the next vote', async () => {
  refuse = 'No connection';
  hold.hold(vote('a'));
  await hold.flush();
  refuse = null;
  hold.hold(vote('b'));
  await hold.flush();
  assert.deepEqual(sent, ['b:Yes']);
  assert.equal(view.failed.length, 1);
});

test('a vote the network already has counts as sent', async () => {
  refuse = "You've already voted on this.";
  hold.resend(vote('a'));
  assert.equal(await hold.flush(), true);
  assert.deepEqual(view.failed, []);
  assert.equal(stored.size, 0);
});

test('ratings go in first, and a page that cannot reload is no failure', async () => {
  const order = [];
  hold.hold(
    vote('a', 'Yes', {
      ready: async () => order.push(`ready before ${sent.length} sent`),
      after: async () => {
        order.push(`after ${sent.length} sent`);
        throw new Error('offline');
      },
    }),
  );
  assert.equal(await hold.flush(), true);
  await settle();
  assert.deepEqual(order, ['ready before 0 sent', 'after 1 sent']);
});
