// The newest of many projects' cards without reading them all (ADR 0210). Run: npm run test -w ui
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { newestFirst, SCREENFUL } from '../src/lib/services/newestFirst.ts';

/** `count` projects, each last written to at its number; the highest is the latest. */
const names = (count) => Array.from({ length: count }, (_, i) => String(i));
const byNumber = Promise.resolve((seeds) =>
  [...seeds].sort((a, b) => b - a).map((seed) => ({ seed, until: Number(seed) + 1 })),
);

/** Reads `cards(seed)`, and notes whose were asked for. */
function reader(cards) {
  const asked = [];
  const read = async (seeds) => {
    asked.push(...seeds);
    return seeds.map((s) => cards(Number(s)));
  };
  return { asked, read };
}
const dates = (found) => found;

test('reads the latest only, and says since when nothing is missing', async () => {
  const { asked, read } = reader((n) => [n]);
  const { found, since } = await newestFirst(names(100), read, dates, byNumber);
  assert.equal(asked.length, 24);
  assert.equal(Math.min(...asked), 76);
  // The next project (75) may hold cards up to 76.
  assert.equal(since, 76);
  assert.ok(found.flat().filter((t) => t >= since).length >= SCREENFUL);
});

test('cards older than what was not read yet do not count', async () => {
  // Everybody wrote lately, but their cards are old.
  const { asked, read } = reader(() => [1]);
  const { found, since } = await newestFirst(names(100), read, dates, byNumber);
  assert.equal(asked.length, 100);
  assert.equal(new Set(asked).size, 100);
  assert.equal(since, 0);
  assert.equal(found.length, 100);
});

test('few projects, or no order known: all of them at once', async () => {
  for (const [count, order] of [
    [40, byNumber],
    [100, Promise.resolve(null)],
  ]) {
    const { asked, read } = reader((n) => [n]);
    const { since } = await newestFirst(names(count), read, dates, order);
    assert.equal(asked.length, count);
    assert.equal(since, 0);
  }
});
