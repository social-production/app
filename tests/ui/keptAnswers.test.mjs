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
  export const callCell = async (cell, zome, fn) => (net.asked.push(fn), { said: fn });`);

const { callCell, callZome } = await import('#lib/holo/calls.ts');
const { tagSeed } = await import('#lib/holo/spaces.ts');
const { forgetEveryAnswer, loadAnswers } = await import('#lib/holo/keptAnswers.ts');
const { pageShown, startPage } = await import('#lib/holo/pageReads.ts');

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
  await callZome('directory', 'identity', 'get_people', ['a']);
  const kept = written().length;
  assert.equal(kept, 2);
  const secret = [
    cell(`${me}.private.xyz`, 2), cell(`${me}.organized.xyz`, 3), cell(`${me}.private_community.xyz`, 4),
    cell('direct.a.b', 5), cell('group.xyz', 6), cell(undefined, 7),
  ];
  for (const one of secret)
    for (const fn of ['get_project', 'list_messages', 'summary', 'list_comments', 'list_activities'])
      await callCell(one, 'any', fn, null);
  for (const fn of ['inbox', 'my_spaces', 'my_blocks', 'my_loans']) await callZome('directory', 'identity', fn, null);
  for (const fn of ['service_requests', 'urgent_reports']) await callCell(open, 'any', fn, null);
  await wait();
  assert.equal(written().length, kept, written().join('\n'));
});

test('the next start opens on what was kept; signing out leaves nothing', async () => {
  await callCell(open, 'project', 'get_project', null);
  await wait();
  const again = await import('#lib/holo/keptAnswers.ts?again'); // nothing in memory
  await again.loadAnswers('me');
  const [key] = [...disk.keys()].filter((k) => k !== 'owner');
  assert.deepEqual(again.keptAnswer(key).value, { said: 'get_project' });
  net.asked = [];
  startPage(() => {});
  assert.deepEqual(await callCell(open, 'project', 'get_project', null), { said: 'get_project' });
  assert.deepEqual(net.asked, [], 'given at once');
  pageShown();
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
