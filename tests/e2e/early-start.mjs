// Coming back signed in, the server is asked to let this browser in while the app's code is still
// downloading, and only once (ui/early.mjs; owner, 29 Dec 2026: "very slow overall"). The code is held
// back here for a few seconds, as on a slow line. A browser whose session is gone still ends up signed out.
//   node tests/e2e/early-start.mjs http://localhost:4174
// It signs up one test account.
import assert from 'node:assert/strict';

import { BASE, browser, device, errors, log, signUp } from './lib.mjs';

const HOLD_MS = 3_000;
const ann = await device({ viewport: { width: 390, height: 844 } });
await signUp(ann, `ann${Date.now().toString(36).slice(-5)}`);

const asked = [];
let started = 0;
ann.on('request', (r) => {
  if (r.url().endsWith('/session/resume') && r.method() === 'POST') asked.push(Date.now() - started);
});
await ann.route(/\/_app\/immutable\/entry\/.*\.js$/, async (route) => {
  await new Promise((done) => setTimeout(done, HOLD_MS));
  await route.continue();
});

started = Date.now();
await ann.goto(BASE);
await ann.locator('.shell[data-signed-in="true"]').waitFor({ timeout: 120_000 });
log(`asked to be let in after ${asked.join(' and ')} ms; the code came after ${HOLD_MS} ms`);
assert.equal(asked.length, 1, 'asked once');
assert.ok(asked[0] < HOLD_MS, 'asked before the app itself was there');

// The browser's own keys are gone (site data cleared): the early question isn't asked, nothing breaks.
await ann.evaluate(
  () => new Promise((done) => {
    const open = indexedDB.open('social-production');
    open.onsuccess = () => {
      const clear = open.result.transaction('device-sessions', 'readwrite').objectStore('device-sessions').clear();
      clear.onsuccess = () => done(open.result.close());
    };
  }),
);
await ann.goto(BASE);
await ann.locator('.shell[data-signed-in="false"]').waitFor({ timeout: 120_000 });
assert.deepEqual(errors, []);
log('ok');
await browser.close();
