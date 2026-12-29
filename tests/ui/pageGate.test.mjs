// The page shows once everything it reads is here, 20 s at the latest, and then nothing late comes
// in by itself (owner, 29 Dec 2026). What waits behind it still starts: after the 20 s, when a page
// fails, and for somebody who moves on from page to page; and being reachable never waits.
import assert from 'node:assert/strict';
import { afterEach, beforeEach, mock, test } from 'node:test';

import { fake } from './load.mjs';

const net = (globalThis.net = { started: [] });
fake('#lib/holo/feed.ts', 'export const onIndexWait = () => {};');
fake('#lib/holo/keptAnswers.ts', `
  export const answerKey = (...of) => JSON.stringify(of), answersLoading = () => undefined, changesOf = () => 0,
    keepAnswer = () => {}, keptAnswer = () => undefined, same = Object.is;`);

const { PageGate } = await import('#lib/stores/pageGate.svelte.ts');
const { pageRead, pageStillOpening, pageWaits, TooLate } = await import('#lib/holo/pageReads.ts');
const { inBackground } = await import('#lib/holo/priority.ts');

const read = (fn, answer) => pageRead({ cell: 'c', fn, payload: null, open: false }, () => answer);
const settle = async () => {
  for (let i = 0; i < 50; i++) await Promise.resolve();
};
const pass = async (ms) => {
  for (let left = ms; left > 0; left -= 50) {
    mock.timers.tick(Math.min(50, left));
    await settle();
  }
};
const never = new Promise(() => {});

beforeEach(() => mock.timers.enable({ apis: ['setTimeout', 'Date'] }));
afterEach(() => mock.timers.reset());

test('a page stays closed until its last read is in, and the reads that one leads to', async () => {
  const gate = new PageGate();
  let answer;
  gate.open('/a');
  const first = read('one', new Promise((done) => (answer = done)));
  await pass(3_000);
  assert.equal(gate.closed, true);
  answer('x');
  await first;
  let next;
  void read('two', new Promise((done) => (next = done)));
  await pass(500);
  assert.equal(gate.closed, true, 'the second question counts too');
  next('y');
  await pass(100);
  assert.equal(gate.closed, false);
});

test('a part that says it is loading keeps the page closed', async () => {
  const gate = new PageGate();
  gate.open('/a');
  const ready = gate.hold();
  await pass(1_000);
  assert.equal(gate.closed, true);
  ready();
  await pass(100);
  assert.equal(gate.closed, false);
});

test('after 20 s it opens without what is missing, which does not come in by itself later', async () => {
  const gate = new PageGate();
  let answer;
  gate.open('/a');
  const slow = read('slow', new Promise((done) => (answer = done)));
  let got;
  slow.then(() => (got = 'an answer'), (e) => (got = e));
  await pass(19_900);
  assert.equal(gate.closed, true);
  await pass(200);
  assert.equal(gate.closed, false);
  answer('late');
  await settle();
  assert.ok(got instanceof TooLate);
});

test('background work waits for the page, then starts one by one', async () => {
  const gate = new PageGate();
  let answer;
  const at = [];
  gate.open('/a');
  void read('one', new Promise((done) => (answer = done)));
  for (const after of [500, 1_500, 5_000]) gate.spread(after, () => (at.push(after), () => {}));
  let reads = 0;
  void inBackground(async () => reads++);
  await pass(4_000);
  assert.deepEqual([at, reads], [[], 0]);
  answer('x');
  await pass(700);
  assert.deepEqual([at, reads], [[500], 1]);
  await pass(1_000);
  assert.deepEqual(at, [500, 1_500]);
  await pass(4_000);
  assert.deepEqual(at, [500, 1_500, 5_000]);
});

test('it starts after the 20 s of a page that never answers, and after one that fails', async () => {
  for (const [answer, by] of [[never, 20_100], [Promise.reject(new Error('no')), 300]]) {
    answer.catch(() => {});
    const gate = new PageGate();
    let [loop, reads] = [0, 0];
    gate.open('/a');
    read('one', answer).catch(() => {});
    gate.whenWhole(() => loop++);
    void inBackground(async () => reads++);
    await pass(by);
    assert.deepEqual([loop, reads], [1, 1]);
  }
});

test('it starts within 20 s for somebody who never lets a page finish, and once only', async () => {
  const gate = new PageGate();
  let loop = 0;
  gate.open('/0');
  gate.whenWhole(() => loop++);
  for (let i = 1; i <= 30; i++) {
    void read(`r${i}`, never).catch(() => {});
    await pass(1_000);
    gate.open(`/${i}`);
  }
  assert.equal(loop, 1);
  gate.open('');
  await settle();
  assert.equal(loop, 1);
});

test('back before the next page has shown: the page waits for its parts again, and the background goes on', async () => {
  const gate = new PageGate();
  gate.open('/a');
  await pass(100);
  assert.equal(gate.closed, false);
  gate.open('/b');
  read('b', never).catch(() => {});
  let reads = 0;
  void inBackground(async () => reads++);
  await pass(1_000);
  gate.open('/a');
  assert.equal(gate.closed, true, 'its parts are made anew');
  let answer;
  void read('a', new Promise((done) => (answer = done)));
  await pass(1_000);
  assert.deepEqual([gate.closed, pageStillOpening(), reads], [true, true, 0]);
  answer('x');
  await pass(100);
  assert.deepEqual([gate.closed, pageStillOpening(), reads], [false, false, 1]);
});

test('a tab left while it was loading has no say over the page opened after it', async () => {
  const [page, tab] = [new PageGate(), new PageGate()];
  tab.open('links');
  read('links', never).catch(() => {});
  await pass(10_000);
  page.open('/b'); // the tab is not told
  let got = 'still waiting';
  read('b', never).catch(() => (got = 'given up'));
  await pass(11_000);
  assert.deepEqual([page.closed, got], [true, 'still waiting']);
  await pass(9_100);
  assert.deepEqual([page.closed, got], [false, 'given up']);
});

test('a tab left while it was loading lets the background go on, and what it asked for still comes', async () => {
  const tab = new PageGate();
  tab.open('links');
  let answer;
  const links = read('links', new Promise((done) => (answer = done)));
  let reads = 0;
  void inBackground(async () => reads++);
  await pass(1_000);
  tab.leave();
  await settle();
  assert.deepEqual([tab.closed, pageStillOpening(), reads], [false, false, 1]);
  answer('x');
  assert.equal(await links, 'x');
});

test('a loop called off before its turn never starts', async () => {
  const gate = new PageGate();
  let loop = 0;
  gate.open('/a');
  gate.spread(500, () => (loop++, () => {}))();
  await pass(30_000);
  assert.equal(loop, 0);
});

test('calls and messages reach this device while the first page is still loading', async () => {
  const quiet = 'export const showOnDesktop = () => {}, keepChoices = async () => {};';
  fake('#lib/components/actions/visibilityPoll.ts', "export const startVisibilityPoll = () => (net.started.push('rounds'), () => {});");
  fake('#lib/services/chatNotices.ts', 'export const chatNoticeHere = async () => null;');
  fake('#lib/services/callNotices.ts', 'export const missedCall = async () => null;');
  fake('#lib/services/deletedChats.ts', "export const sweepDeletedChats = async () => void net.started.push('sweep');");
  fake('#lib/services/notices.ts', "export const enableNotices = async () => void net.started.push('notices'), onNotice = () => (net.started.push('listening'), () => {});");
  fake('#lib/services/notifications.ts', 'export const myNotifications = async () => ({ items: [] });');
  fake('#lib/services/phonePush.ts', 'export const phonePush = () => false;');
  fake('#lib/services/unread.ts', 'export const unreadMessageCount = async () => ({ unread: 0, projects: 0 });');
  fake('#lib/stores/notifications.svelte.ts', 'export const notificationsOff = { categories: [] }, showNotifications = () => {}, showKeptNotifications = () => {};');
  fake('#lib/stores/push.svelte.ts', quiet);
  const { pageGate } = await import('#lib/stores/pageGate.svelte.ts');
  const { startBell } = await import('#lib/features/shell/bellLoop.ts');
  pageGate.open('/a');
  void pageWaits(never).catch(() => {});
  const stop = startBell(() => false);
  await settle();
  assert.deepEqual(net.started, ['notices', 'listening']);
  await pass(30_000);
  assert.deepEqual(net.started, ['notices', 'listening', 'rounds', 'sweep']);
  stop();
});
