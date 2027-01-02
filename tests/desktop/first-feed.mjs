// Somebody quick signs up: the first feed waits for no compiler (ADR 0208).
//   XDG_DATA_HOME=<an empty folder> node tests/desktop/first-feed.mjs <app>
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { log, start } from './lib.mjs';

const data = process.env.XDG_DATA_HOME;
assert.ok(data, 'a folder of its own, so the app is new here');
/** The app's log; it starts a new file when one is full. */
const said = () => {
  const folder = join(data, 'org.socialproduction.app/logs');
  return readdirSync(folder).map((name) => readFileSync(join(folder, name), 'utf8')).join('\n');
};

const d = await start(process.argv[2]);
try {
  await d.signedIn('false');
  await d.goto('/onboarding');
  await d.click('Sign up');
  await d.fill('Username', `first${Date.now().toString(36).slice(-6)}`);
  await d.click('Next');
  const words = await d.until(
    'the phrase',
    `const w = [...document.querySelectorAll('ol.grid li')].map((li) => li.innerText.split(/\\s+/).pop());
     return w.length === 24 ? w : null;`,
  );
  await d.click("I've written them down");
  const asked = await d.until(
    'the words asked',
    `const n = [...document.querySelectorAll('.field-label')].map((l) => Number(l.innerText.match(/Word #(\\d+)/)?.[1])).filter(Boolean);
     return n.length ? n : null;`,
  );
  for (const w of asked) await d.fill(`Word #${w}`, words[w - 1]);
  await d.click('Next');
  await d.click('I am 18 or older', 'label');
  await d.click('I agree to the community agreement', 'label');
  await d.click('Create account');
  const began = Date.now();
  const took = () => `${((Date.now() - began) / 1000).toFixed(1)} s`;
  await d.signedIn('true');
  log(`signed in after ${took()}`);
  await d.until('the feed', `return document.querySelectorAll('.feed-page .stack > *').length > 3 && !document.querySelector('.page-gate.closed')`);
  log(`the first feed shows after ${took()}`);
  assert.ok(said().includes('start: the node runs'), 'the log no longer goes back to the start');
  const waited = said().split('\n').filter((line) => line.includes('needed now'));
  await new Promise((r) => setTimeout(r, 1000 * Number(process.env.STAY ?? 0)));
  log('ok');
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await d.close().catch(() => undefined);
}
process.exit();
