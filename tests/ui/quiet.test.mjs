// A background look leaves the spaces alone that nobody wrote to (ADR 0210), and never at the cost
// of news: a page, a private space, a notice or an old answer still asks.
import assert from 'node:assert/strict';
import { beforeEach, mock, test } from 'node:test';

import { fake } from './load.mjs';

globalThis.window = globalThis;
const net = (globalThis.net = { asked: [], busy: [], broken: false });
fake(
  '#lib/holo/connection.ts',
  `
  export const isGuest = () => false;
  export const callZome = async () => null;
  export const callCell = async (cell, zome, fn, payload) => {
    net.asked.push(fn);
    if (!Array.isArray(cell)) throw new Error('not a cell');
    if (fn !== 'active_by_hour') return { said: net.asked.length };
    if (net.broken) throw new Error('no such function');
    return payload.map((hour, i) => (i === 1 ? net.busy : []));
  };`,
);

const { callCell } = await import('#lib/holo/calls.ts');
const { forgetEveryAnswer } = await import('#lib/holo/keptAnswers.ts');
const { startPage } = await import('#lib/holo/pageReads.ts');
const { readingBehind: behind } = await import('#lib/holo/priority.ts');
const { lookAgain } = await import('#lib/holo/quiet.ts');
const { spaceInSeed, tagSeed } = await import('#lib/holo/spaces.ts');

const me = 'uhCAkXVCFAdRONU6cw4kXkMRjj3qbHSl5M9vHFWqL-4GPMsPFdJ5I';
const seed = `${me}.space.uhCkkVi52wLiUn-rI7DeDs0YYrYqseFdancNUHn0Ojwfe9kTM9nX9`;
const cell = (of, n) => {
  const id = [new Uint8Array([1, n]), new Uint8Array([2])];
  tagSeed(id, of);
  return id;
};
const open = cell(seed, 1);
const secret = cell(`${me}.private.xyz`, 2);
const read = (at = open, fn = 'list_proposals') => callCell(at, 'governance', fn, null);
const later = (at, of, fn) => behind(of, () => read(at, fn));
const asked = () => net.asked.splice(0);

beforeEach(async () => {
  await forgetEveryAnswer();
  startPage(() => {});
  Object.assign(net, { asked: [], busy: [], broken: false });
  lookAgain();
});

test('a quiet space is not asked again, a busy one is', async () => {
  const first = await read();
  asked();
  assert.deepEqual(await later(open, seed), first);
  assert.deepEqual(asked(), ['active_by_hour']);
  net.busy = [spaceInSeed(seed)];
  await later(open, seed);
  assert.deepEqual(asked(), [], 'the same look serves reads of the same moment');
  lookAgain();
  await later(open, seed);
  assert.deepEqual(asked(), ['active_by_hour', 'list_proposals'], 'a notice makes it look again');
});

test('what no write tells of, a private space and a first read are always asked', async () => {
  await later(open, seed);
  assert.deepEqual(asked(), ['list_proposals']);
  await later(open, seed, 'read_at');
  await later(open, seed, 'read_at');
  await later(secret, `${me}.private.xyz`);
  await later(secret, `${me}.private.xyz`);
  assert.deepEqual(asked(), ['read_at', 'read_at', 'list_proposals', 'list_proposals']);
});

test('a page asks, and so does the background once the answer is old or nobody can say', async () => {
  await read();
  const page = startPage(() => {});
  await read();
  await page.check();
  page.shown();
  assert.deepEqual(asked(), ['list_proposals', 'list_proposals'], 'shown at once, then checked');
  net.broken = true;
  await later(open, seed);
  assert.deepEqual(asked(), ['active_by_hour', 'list_proposals']);
  mock.timers.enable({ apis: ['Date'], now: Date.now() + 16 * 60_000 });
  await later(open, seed);
  assert.deepEqual(asked(), ['list_proposals']);
  mock.timers.reset();
});
