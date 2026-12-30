// The app opens on the last feed, whole, while its own node is still starting (ADR 0207).
//   node tests/desktop/restart.mjs <app>     needs an account on this device (feed.mjs makes one)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

import { log, start } from './lib.mjs';

const app = process.argv[2];
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
/** What a person sees of the page: whether it is out of sight still, and the words on the screen. */
const LOOK = `
  const hidden = !!document.querySelector('#boot-splash:not(.gone)') || !!document.querySelector('.page-gate.closed');
  const cards = [...document.querySelectorAll('.feed-page .stack > *')].filter((c) => {
    const at = c.getBoundingClientRect();
    return at.height > 0 && at.top < innerHeight;
  });
  return {
    hidden,
    signedIn: document.querySelector('.shell')?.dataset.signedIn,
    cards: cards.map((c) => c.innerText.replace(/\\b\\d+ ?[smhd]\\b/g, '').trim()),
  };`;

/** How often the app's log says so (native/src/steps.rs). */
const DATA = process.env.XDG_DATA_HOME ?? join(homedir(), '.local/share');
const LOG = join(DATA, 'org.socialproduction.app/logs/Social Production.log');
const logged = (step) => readFileSync(LOG, 'utf8').split(`start: ${step}`).length - 1;

let d = await start(app);
try {
  await d.signedIn('true');
  await d.until('the feed', `return document.querySelectorAll('.feed-page .stack > *').length > 3 && !document.querySelector('.page-gate.closed')`, 120_000);
  await wait(10_000); // its copy and answers are kept for the next start
  await d.close();
  await wait(5_000);

  const [began, runs] = [Date.now(), logged('the node runs')];
  assert.ok(runs > 0, 'the log says nothing of a start');
  d = await start(app);
  let first;
  while (!first && Date.now() - began < 60_000) {
    const seen = await d.js(LOOK).catch(() => null);
    if (seen && !seen.hidden && seen.signedIn) first = { ...seen, early: logged('the node runs') === runs };
    else await wait(50);
  }
  log(`the page shows after ${Date.now() - began} ms, with ${first?.cards.length} cards on screen`);
  assert.ok(first, 'the page never showed');
  assert.ok(first.cards.some((words) => words.length > 40), `the page showed without its cards: ${first.cards}`);
  assert.ok(first.early, 'the page waited for the node');
  await d.signedIn('true');
  await wait(3_000);
  const later = await d.js(LOOK);
  assert.deepEqual(later.cards, first.cards, 'what was on screen changed by itself');
  log('ok');
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await d.close().catch(() => undefined);
}
process.exit();
