// Names while they load (owner, 29 Dec 2026): the message panel, notifications and a post showed
// "Someone" and then the username. Every answer about people is held back here for a few seconds.
// The first time, a grey bar stands where the name will be; once this device has met somebody
// their name is there from the first moment; and "Someone" or "Unnamed" never shows meanwhile.
//   node tests/e2e/names-loading.mjs http://localhost:4174 [screens dir]
// It signs up two test accounts.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';

import { decode } from '@msgpack/msgpack';

import { BASE, browser, device, errors, keyOf, log, messageFromProfile, shots, signUp } from './lib.mjs';
import { post } from './demo/social.mjs';

const out = process.argv[3] ?? 'screens';
mkdirSync(out, { recursive: true });
const HOLD_MS = 5_000;
const stamp = Date.now().toString(36).slice(-5);
const [ann, bob] = [await device(), await device()];
await signUp(ann, `ann${stamp}`);
await signUp(bob, `bob${stamp}`);
await ann.setViewportSize({ width: 1280, height: 900 }); // Settings is in the rail there.
const annKey = await keyOf(ann);
await post(bob, { text: `Sourdough starter to give away ${stamp}` });
const postUrl = bob.url();
await bob.goto(`${BASE}/profile/${annKey}`);
await bob.getByRole('button', { name: `Follow ann${stamp}` }).click({ timeout: 120_000 });
await messageFromProfile(bob, `ann${stamp}`, `Hello ${stamp}`);
log('bob wrote a post, followed ann and sent her a message');

/** What a page showed, moment by moment, wherever a person's name belongs. */
async function watched(page) {
  await page.addInitScript(() => {
    window.shown = [];
    const look = () => {
      const words = document.body?.innerText.match(/\b(Someone|Unnamed)\b/g);
      if (words) window.shown.push(...words);
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });
}

/** Answers about people take `HOLD_MS` longer. */
async function slowNames(page) {
  await page.routeWebSocket(/localhost:80\d\d/, (socket) => {
    const server = socket.connectToServer();
    const asked = new Set();
    const text = (m) => (typeof m === 'string' ? m : Buffer.from(m).toString('latin1'));
    socket.onMessage((m) => {
      if (/get_people|get_profile/.test(text(m))) asked.add(decode(m).id);
      server.send(m);
    });
    server.onMessage((m) => {
      const id = typeof m === 'string' ? null : decode(m).id;
      if (asked.delete(id)) setTimeout(() => socket.send(m), HOLD_MS);
      else socket.send(m);
    });
  });
}

/** Before the app starts, when asked to: drop everything this device kept but the account. */
const forgetFirst = () => {
  if (!sessionStorage.getItem('forget')) return;
  sessionStorage.removeItem('forget');
  const kept = /^(sp_names|sp_chat_list|project-page|feed-copy|notification-copy)/;
  for (const key of Object.keys(localStorage)) if (kept.test(key)) localStorage.removeItem(key);
};

const places = [
  ['messages', '/messages', '.conversation-list strong'],
  ['notifications', '/notifications', '.notification-card .title-text'],
  ['post', new URL(postUrl).pathname, '.item-author .header-name'],
];
await ann.addInitScript(forgetFirst);
await watched(ann);
await slowNames(ann);
const page = ann;
const problems = [];
for (const [size, viewport] of [['360', { width: 360, height: 780 }], ['390', { width: 390, height: 844 }], ['1920', { width: 1920, height: 1080 }]]) {
  await page.setViewportSize(viewport);
  for (const visit of ['first', 'second'])
    for (const [name, path, where] of places) {
      // As on a device that has met nobody yet.
      if (visit === 'first') await page.evaluate(() => sessionStorage.setItem('forget', '1'));
      await page.goto(BASE + path);
      const place = page.locator(where).first();
      await place.waitFor({ timeout: 60_000 });
      const early = await place.innerText();
      if (visit === 'first' && (await page.locator('.sk-name').count()))
        await shots(page, `${out}/name-loading-${name}-${size}`);
      const known = early.includes(`bob${stamp}`);
      await page.locator(where, { hasText: `bob${stamp}` }).first().waitFor({ timeout: 60_000 });
      const wrong = [...new Set(await page.evaluate(() => window.shown))];
      const what = `${size} px, ${name}, ${visit} visit: first showed ${early.trim() ? JSON.stringify(early.trim()) : 'a grey bar'}`;
      log(what, wrong.length ? `and at some moment "${wrong}"` : '');
      if (wrong.length || (visit === 'second' && !known)) problems.push(what);
    }
}
assert.deepEqual(problems, [], 'no "Someone" while loading, and a known name at once');
assert.deepEqual(errors, []);
log('ok');
await browser.close();
