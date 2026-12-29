// In the phone and desktop apps a link to another site or a map app is handed to the system: the app's
// own window refuses it, so it did nothing (owner, 29 Dec 2026).
import assert from 'node:assert/strict';
import test from 'node:test';

class Link {
  constructor(href, instead) {
    Object.assign(this, { href, dataset: instead ? { instead } : {} });
  }
  hasAttribute = () => false;
}
const refused = new Set();
const opened = [];
const click = async (href, instead) => {
  const link = new Link(href, instead);
  const event = new Event('click', { cancelable: true });
  Object.defineProperties(event, { button: { value: 0 }, composedPath: { value: () => [link] } });
  window.dispatchEvent(event);
  await new Promise((done) => setTimeout(done, 5));
  return { left: event.defaultPrevented, opened: opened.splice(0) };
};

globalThis.HTMLAnchorElement = Link;
globalThis.window = new EventTarget();
globalThis.location = { origin: 'http://tauri.localhost' };
const { openLinksOutside } = await import('../src/lib/holo/outside.ts');

test('a browser keeps opening links by itself', () => {
  assert.equal(openLinksOutside(), undefined);
});

test('the apps hand links that leave them to the system', async () => {
  window.__TAURI_INTERNALS__ = {
    invoke: async (command, { url }) => {
      assert.equal(command, 'plugin:opener|open_url');
      if (refused.has(url.split(':')[0])) throw new Error('no app');
      opened.push(url);
    },
  };
  const stop = openLinksOutside();
  const maps = 'https://www.google.com/maps/dir/?api=1';
  assert.deepEqual(await click(maps), { left: true, opened: [maps] });
  assert.deepEqual(await click('geo:-37.8,144.9', maps), {
    left: true,
    opened: ['geo:-37.8,144.9'],
  });
  assert.deepEqual(await click('http://tauri.localhost/about'), { left: false, opened: [] });
  refused.add('geo');
  assert.deepEqual(await click('geo:-37.8,144.9', maps), { left: true, opened: [maps] });
  stop();
  assert.deepEqual(await click(maps), { left: false, opened: [] });
});
