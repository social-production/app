// A feed card comes in with all it reads by itself, so it never grows on the page (ADR 0205).
import assert from 'node:assert/strict';
import { test } from 'node:test';

import './load.mjs';

const { cardPart, getParts, partReady } = await import('#lib/features/projects/feed/cardParts.ts');
const photos = { list: async () => [], url: async () => '' };
const settle = () => new Promise((done) => setTimeout(done, 5));

test('a software project waits for its repository line', async () => {
  const card = { id: 's1', mode: 'collective-service', subtype: 'software' };
  const part = cardPart({ card });
  assert.ok(part, 'nothing held the card back');
  assert.equal(partReady(part), false);
  let answer;
  const got = getParts({ photos, repositories: { of: () => new Promise((done) => (answer = done)) } }, [part]);
  await settle();
  assert.equal(partReady(part), false);
  answer('https://github.com/a/b');
  await got;
  assert.equal(partReady(part), true);
});

test('one whose repository cannot be read shows without it', async () => {
  const part = cardPart({ id: 's2', mode: 'productive', subtype: 'software' });
  await getParts({ photos, repositories: { of: () => Promise.reject(new Error('offline')) } }, [part]);
  assert.equal(partReady(part), true);
});

test('posts and comments wait for their photos, and other projects for nothing', async () => {
  assert.equal(cardPart({ card: { id: 'p1', mode: 'post' } }), 'p1');
  assert.equal(cardPart({ comment: { photos: true, message: 'm', space: { id: 's' } } }), 's/m');
  assert.equal(cardPart({ comment: { message: 'm', space: { id: 's' } } }), null);
  assert.equal(cardPart({ id: 'x', mode: 'productive' }), null);
  await getParts({ photos, repositories: undefined }, ['p1']);
  assert.equal(partReady('p1'), true);
});

test('a slow repository line does not hold up the cards above it', async () => {
  const here = [];
  void getParts({ photos, repositories: { of: () => new Promise(() => {}) } }, ['p2', cardPart({ id: 's3', mode: 'x', subtype: 'software' })], (part) => here.push(part));
  await settle();
  assert.deepEqual(here, ['p2']);
});
