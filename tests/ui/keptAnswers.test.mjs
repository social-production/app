// What the device keeps so a page opens whole at once (ADR 0205): nothing out of a private space or
// a chat is ever written to it, and it is empty once somebody signs out or another account is here.
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { fake } from './load.mjs';

/** Just enough of the browser's storage. */
const disk = new Map();
const later = (request, result) => {
  queueMicrotask(() => ((request.result = result), request.onsuccess?.()));
  return request;
};
const store = {
  put: (value, key) => void disk.set(key, structuredClone(value)),
  delete: (key) => void disk.delete(key),
  clear: () => disk.clear(),
  getAll: () => later({}, [...disk.values()]),
  getAllKeys: () => later({}, [...disk.keys()]),
};
globalThis.indexedDB = {
  open: () => later({}, {
    transaction: () => {
      const work = { objectStore: () => store };
      setTimeout(() => work.oncomplete?.(), 0);
      return work;
    },
  }),
};
const net = (globalThis.net = { asked: [] });
fake('#lib/holo/connection.ts', `
  export const isGuest = () => false;
  export const callZome = async (role, zome, fn) => (net.asked.push(fn), { said: role + ' ' + fn });
  export const callCell = async (cell, zome, fn) => (net.asked.push(fn), await net.before, { said: fn });`);

const { callCell, callZome, keptApart } = await import('#lib/holo/calls.ts');
const { tagSeed } = await import('#lib/holo/spaces.ts');
const { forgetEveryAnswer, loadAnswers } = await import('#lib/holo/keptAnswers.ts');
const { startPage } = await import('#lib/holo/pageReads.ts');

const me = 'uhCAkXVCFAdRONU6cw4kXkMRjj3qbHSl5M9vHFWqL-4GPMsPFdJ5I';
const space = 'uhCkkVi52wLiUn-rI7DeDs0YYrYqseFdancNUHn0Ojwfe9kTM9nX9';
const cell = (seed, n) => {
  const id = [new Uint8Array([1, n]), new Uint8Array([2])];
  if (seed) tagSeed(id, seed);
  return id;
};
const open = cell(`${me}.space.${space}`, 1);
const wait = () => new Promise((done) => setTimeout(done, 5));
const written = () => [...disk].filter(([key]) => key !== 'owner').map(([key, row]) => `${key} ${JSON.stringify(row)}`);

beforeEach(async () => {
  await forgetEveryAnswer();
  await loadAnswers('me');
  await wait();
  startPage(() => {});
});

test('a public space is kept on the device; private ones, chats and your own lists are not', async () => {
  await callCell(open, 'project', 'get_project', null);
  await callZome('directory', 'identity', 'get_profile', 'a');
  const kept = written().length;
  assert.equal(kept, 2);
  const secret = [
    cell(`${me}.private.xyz`, 2), cell(`${me}.organized.xyz`, 3), cell(`${me}.private_community.xyz`, 4),
    cell('direct.a.b', 5), cell('group.xyz', 6), cell(undefined, 7),
  ];
  for (const one of secret)
    for (const fn of ['get_project', 'list_messages', 'summary', 'list_comments', 'list_activities'])
      await callCell(one, 'any', fn, null);
  for (const fn of ['inbox', 'my_spaces', 'my_loans']) await callZome('directory', 'identity', fn, null);
  for (const fn of [
    ...['service_requests', 'urgent_reports', 'event_invites', 'requests', 'my_loans', 'space_loans', 'loan_flags'],
    ...['fund_payments', 'distribution', 'read_at', 'my_membership', 'my_signals', 'get_something_new'],
  ])
    await callCell(open, 'any', fn, null);
  // A question can say what is private too: who is in a chat, or a private space's address.
  await callZome('directory', 'identity', 'get_people', ['a', 'b']);
  await callZome('directory', 'identity', 'find_listing', `${me}.private.xyz`);
  await callZome('directory', 'identity', 'get_listing', `${me}.organized.xyz`);
  await callCell(open, 'governance', 'list_links', [{ seed: `${me}.private.xyz` }]);
  await wait();
  assert.equal(written().length, kept, written().join('\n'));
  // Who somebody is stays, each by themselves: not whom they were asked for with.
  await Promise.all(['ann', 'ben'].map((one) => keptApart('person', one, async () => ({ one }))));
  await wait();
  const people = written().filter((row) => /ann|ben/.test(row));
  assert.equal(people.length, 2);
  assert.ok(!people.some((row) => /ann.*ben|ben.*ann/.test(row)));
});

test('the next start opens on what was kept; signing out leaves nothing', async () => {
  await callCell(open, 'project', 'get_project', null);
  await wait();
  const again = await import('#lib/holo/keptAnswers.ts?again'); // nothing in memory
  await again.loadAnswers('me');
  const [key] = [...disk.keys()].filter((k) => k !== 'owner');
  assert.deepEqual(again.keptAnswer(key).value, { said: 'get_project' });
  net.asked = [];
  const page = startPage(() => {});
  assert.deepEqual(await callCell(open, 'project', 'get_project', null), { said: 'get_project' });
  assert.deepEqual(net.asked, [], 'given at once');
  page.shown();
  await forgetEveryAnswer();
  await wait();
  assert.equal(disk.size, 0);
  startPage(() => {});
  await callCell(open, 'project', 'get_project', null);
  assert.deepEqual(net.asked, ['get_project']);
});

test('another account on this device finds nothing of the last one', async () => {
  await callCell(open, 'project', 'get_project', null);
  await wait();
  assert.equal(written().length, 1);
  await loadAnswers('somebody else');
  await wait();
  assert.deepEqual(written(), []);
  net.asked = [];
  startPage(() => {});
  await callCell(open, 'project', 'get_project', null);
  assert.deepEqual(net.asked, ['get_project'], 'nor in memory');
});

test('a write forgets what its space answered', async () => {
  await callCell(open, 'project', 'get_project', null);
  await callCell(open, 'project', 'set_signal', null);
  await wait();
  assert.deepEqual(written(), []);
});

test('an answer that comes after signing out, or after another account signed in, is refused', async () => {
  for (const next of [() => forgetEveryAnswer(), () => loadAnswers('somebody else')]) {
    await forgetEveryAnswer();
    await loadAnswers('me');
    let come;
    net.before = new Promise((done) => (come = done));
    const asked = callCell(open, 'project', 'get_project', null);
    await next();
    net.before = undefined;
    come();
    await asked;
    await wait();
    assert.deepEqual(written(), []);
    net.asked = [];
    startPage(() => {});
    await callCell(open, 'project', 'get_project', null);
    assert.deepEqual(net.asked, ['get_project'], 'nor in memory');
  }
});

test('what is being read from the device while somebody signs out does not come back', async () => {
  await callCell(open, 'project', 'get_project', null);
  await wait();
  const again = await import('#lib/holo/keptAnswers.ts?signing-out');
  const loading = again.loadAnswers('me');
  const [key] = [...disk.keys()].filter((k) => k !== 'owner');
  await again.forgetEveryAnswer();
  await loading;
  await wait();
  assert.equal(again.keptAnswer(key), undefined);
  assert.deepEqual(written(), []);
});

test('a storage that never answers holds up neither the page nor signing out, and gets nothing', async () => {
  const real = globalThis.indexedDB;
  let late;
  globalThis.indexedDB = { open: () => (late = { result: undefined }) };
  try {
    const mute = await import('#lib/holo/keptAnswers.ts?mute');
    void mute.loadAnswers('me');
    assert.ok(mute.answersLoading(), 'the page waits for it');
    const within = (ms, task) => Promise.race([task.then(() => 'done'), new Promise((r) => setTimeout(r, ms, 'waiting'))]);
    assert.equal(await within(3_000, mute.answersLoading()), 'done');
    assert.equal(mute.answersLoading(), undefined);
    assert.equal(await within(3_000, mute.forgetEveryAnswer()), 'done');
    // It answers after all: nobody's rows were checked, so nothing is added to them.
    await mute.loadAnswers('me');
    disk.set('owner', 'somebody else');
    late.result = { transaction: () => ({ objectStore: () => store }) };
    late.onsuccess();
    mute.keepAnswer('directory my_blocks null', ['x'], true);
    await wait();
    assert.deepEqual(written(), []);
  } finally {
    globalThis.indexedDB = real;
  }
});

test('a storage that opens and then goes quiet holds nothing up either; what it says late is used', async () => {
  const real = globalThis.indexedDB;
  const quiet = [];
  const ask = (of) => () => (quiet.push([of, {}]), quiet.at(-1)[1]);
  const mute = { ...store, getAll: ask('getAll'), getAllKeys: ask('getAllKeys') };
  globalThis.indexedDB = {
    open: () => later({}, { transaction: (_s, mode) => ({ objectStore: () => (mode ? store : mute) }) }),
  };
  disk.clear();
  disk.set('owner', 'me');
  for (const cell of ['directory', 'changed']) disk.set(`${cell} f null`, { value: cell, at: Date.now() });
  try {
    const kept = await import('#lib/holo/keptAnswers.ts?quiet');
    const within = (ms, task) => Promise.race([task.then(() => 'done'), new Promise((r) => setTimeout(r, ms, 'waiting'))]);
    void kept.loadAnswers('me');
    assert.equal(await within(3_000, kept.answersLoading()), 'done');
    kept.keepAnswer('directory g null', ['x'], true);
    assert.equal(disk.has('directory g null'), false, 'nothing is written before its owner was checked');
    kept.forgetAnswers('changed');
    for (const [of, request] of quiet) later(request, of === 'getAll' ? [...disk.values()] : [...disk.keys()]);
    await wait();
    assert.equal(kept.keptAnswer('directory f null')?.value, 'directory');
    assert.equal(kept.keptAnswer('changed f null'), undefined, 'from before a change');
    // Signing out never waits for it: no transaction here ever says it is complete.
    assert.equal(await within(3_000, kept.forgetEveryAnswer()), 'done');
  } finally {
    globalThis.indexedDB = real;
  }
});
