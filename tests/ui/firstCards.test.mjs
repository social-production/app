// The first screenful of a feed shows once its own photos are here (ADR 0205, 0207), whatever the
// cards further down still wait for: a page that opened at its 20 s limit stayed empty until then.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';

import { fake } from './load.mjs';

registerHooks({
  resolve: (name, context, next) =>
    name === '$app/navigation'
      ? { url: 'data:text/javascript,export const beforeNavigate = () => {}', shortCircuit: true }
      : next(name, context),
});
globalThis.innerWidth = 390;
fake('#lib/stores/pageGate.svelte.ts', 'export const pageGate = { closed: false };');
fake('#lib/services/pictures.ts', 'export const askForPictures = () => {};');
fake('#lib/components/cards/repositorySource.ts', 'export const repositorySource = () => undefined;');
fake('#lib/components/cards/postPhotoSource.ts', `
  export const readyPosts = new Set(globalThis.ready);
  export const PHOTO_MODES = new Set(['post']);
  export const postPhotoSource = () => ({});
  export const warmPostPhotos = () => new Promise(() => {});`);

const posts = Array.from({ length: 9 }, (_, i) => ({ id: `p${i}`, mode: 'post' }));
globalThis.ready = posts.slice(0, 7).map((p) => p.id);
const { photoGate } = await import('#lib/features/projects/feed/feedPlace.svelte.ts');
const shown = (rows) => photoGate(() => rows).rows.map((r) => r.id);

test('the first screenful shows while cards below it still wait for their photos', () => {
  assert.deepEqual(shown(posts), ['p0', 'p1', 'p2', 'p3', 'p4', 'p5', 'p6']);
});

test('nothing of the first screenful shows before all of it can', () => {
  assert.deepEqual(shown([...posts.slice(0, 3), posts[8], ...posts.slice(3, 7)]), []);
});
