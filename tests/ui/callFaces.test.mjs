// Pictures for calls: kept on the device for a call that opens the app, renewed, and gone on sign-out.
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { fake } from './load.mjs';

const it = (globalThis.it = {});
fake('#lib/services/calls.ts', `export const directPeer = async (chat) => { if (it.offline) throw new Error('offline'); return 'p-' + chat; };`);
fake('#lib/services/people.ts', `export const cachedPerson = async () => ({ profile: it.profile });`);
const store = new Map();
globalThis.localStorage = {
  getItem: (k) => store.get(k) ?? null,
  setItem: (k, v) => store.set(k, v),
  removeItem: (k) => store.delete(k),
};
globalThis.createImageBitmap = async () => ({ width: 256, height: 200, close() {} });
globalThis.document = {
  createElement: () => ({ getContext: () => ({ drawImage() {} }), toDataURL: () => `data:image/jpeg;base64,${it.pixels}` }),
};
const { faceOf, forgetFaces, keptFace } = await import('#lib/services/callFaces.ts');
const avatar = { mime: 'image/png', bytes: new Uint8Array([1]) };

beforeEach(() => {
  store.clear();
  Object.assign(it, { offline: false, pixels: 'aa', profile: { avatar } });
});

test('a picture is kept, and still there when nothing can be looked up', async () => {
  assert.equal(keptFace('c1'), null);
  assert.equal(await faceOf('c1'), 'data:image/jpeg;base64,aa');
  it.offline = true;
  assert.equal(await faceOf('c1'), 'data:image/jpeg;base64,aa');
  assert.equal(keptFace('c1'), 'data:image/jpeg;base64,aa');
});

test('a new picture takes its place, and one taken away goes', async () => {
  await faceOf('c1');
  it.pixels = 'bb';
  await faceOf('c1');
  assert.equal(keptFace('c1'), 'data:image/jpeg;base64,bb');
  it.profile = { avatar: null };
  assert.equal(await faceOf('c1'), null);
  assert.equal(keptFace('c1'), null);
});

test('sixty at most, the latest ones; none after signing out', async () => {
  for (let i = 0; i < 65; i++) await faceOf(`c${i}`);
  assert.equal(keptFace('c0'), null);
  assert.ok(keptFace('c64'));
  forgetFaces();
  assert.equal(keptFace('c64'), null);
});
