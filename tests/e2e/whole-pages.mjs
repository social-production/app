// "The whole page should load before anything displays" (owner, 29 Dec 2026; ADR 0205). Each page is
// watched frame by frame from the moment it is opened, with every answer of the server held back a
// different while: only the start screen or the loading animation may show, then the page, and from then on no word,
// name or picture of it may change, come in or move. The second visit is the same, from what the
// device kept, and so is a tap inside the app on a page this device has never seen. It also counts what a page asks the server before it shows, so it stays quick.
//   node tests/e2e/whole-pages.mjs http://localhost:4174
//   WIDTHS=390 PAGES=post,feed node tests/e2e/whole-pages.mjs …   only these
// It signs up two test accounts, and signs in the two dev founders of the local seed.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { decode } from '@msgpack/msgpack';

import { BASE, browser, TEST_CHANNEL, continueSteps, device, ensureTestChannel, errors, keyOf, log, messageFromProfile, phraseSignIn, signUp } from './lib.mjs';
import { post, thread } from './demo/social.mjs';

const stamp = Date.now().toString(36).slice(-5);
const only = process.env.PAGES?.split(',');
const widths = (process.env.WIDTHS ?? '360,390,1920').split(',').map(Number);
/** An answer comes this much later, each its own: what doesn't wait for the others shows. */
const holdOf = (n) => 100 + ((n * 137) % 900);
/** How long a page is watched once it shows. */
const WATCH_MS = 5_000;

/** What a page may ask before it shows, a first visit by somebody new: about a third more than now. */
const CALLS = { feed: 45, project: 24, links: 26, post: 20, thread: 20, messages: 16, chat: 26, notifications: 34, profile: 26, calendar: 34 };

const [founder] = JSON.parse(readFileSync(new URL('./fixtures/dev-founders.json', import.meta.url)));
const [ann, bob, fay] = [await device(), await device(), await device()];
await signUp(ann, `ann${stamp}`);
await signUp(bob, `bob${stamp}`);
await phraseSignIn(fay, founder.phrase.split(" "));
const annKey = await keyOf(ann);

async function project(page, title) {
  await page.goto(`${BASE}/create/project`);
  await page.getByLabel('Title').fill(title);
  await page.getByLabel('What do you propose?').fill('Lend and fix tools together.');
  await continueSteps(page, 3);
  await page.getByRole('button', { name: 'Publish proposal' }).click();
  await page.getByRole('heading', { name: title }).waitFor({ timeout: 120_000 });
  return new URL(page.url()).pathname;
}
async function comment(page, path, text) {
  await page.goto(BASE + path);
  const box = page.getByRole('textbox', { name: 'Add a comment' });
  await box.fill(text, { timeout: 120_000 });
  await box.press('Enter');
  await page.locator('.comment-card', { hasText: text }).first().waitFor({ timeout: 60_000 });
}

ensureTestChannel();
const shed = await project(fay, `Tool shed ${stamp}`);
await post(bob, { text: `Sourdough starter to give away ${stamp}` });
const postAt = new URL(bob.url()).pathname;
await comment(ann, postAt, `Yes please ${stamp}`);
await thread(bob, { title: `Where to buy flour ${stamp}`, text: 'The mill has closed.', tag: TEST_CHANNEL });
const threadAt = new URL(bob.url()).pathname;
await comment(ann, threadAt, `Try the market ${stamp}`);
await bob.goto(`${BASE}/profile/${annKey}`);
await bob.getByRole('button', { name: `Follow ann${stamp}` }).click({ timeout: 120_000 });
await messageFromProfile(bob, `ann${stamp}`, `Hello ${stamp}`);
await ann.goto(`${BASE}/messages`);
await ann.locator('.conversation-list a, .conversation-list button', { hasText: `bob${stamp}` }).first().click({ timeout: 120_000 });
await ann.getByText(`Hello ${stamp}`).first().waitFor({ timeout: 120_000 });
const chatAt = new URL(ann.url()).pathname + new URL(ann.url()).search;
log('two people, a project, a post, a thread, a follow and a message are there');

const PAGES = {
  feed: ['/', /\S/],
  project: [shed, `Tool shed ${stamp}`],
  links: [`${shed}?tab=links`, /\S/],
  post: [postAt, `Yes please ${stamp}`],
  thread: [threadAt, `Try the market ${stamp}`],
  messages: ['/messages', `bob${stamp}`],
  calendar: ['/calendar', /\S/],
  chat: [chatAt, `Hello ${stamp}`],
  notifications: ['/notifications', `bob${stamp}`],
  profile: [new URL(`${BASE}/profile/${await keyOf(bob)}`).pathname, `bob${stamp}`],
};

/** In the page: every frame, what is on screen of it. Counts are live, and "2m" grows older. */
const watch = () => {
  if (sessionStorage.getItem('forget')) {
    sessionStorage.removeItem('forget');
    indexedDB.deleteDatabase('sp-answers');
    for (const key of Object.keys(localStorage))
      if (/^(sp_names|sp_chat_list|sp\.listings|project-page|feed-copy|notification-copy|rail-cache)/.test(key)) localStorage.removeItem(key);
  }
  const seen = (window.seen = { states: [], loader: 0, old: null });
  const live = '.count-badge, .loading-mark, time, .sr-only';
  const visible = (el) => {
    if (!el.checkVisibility({ visibilityProperty: true, opacityProperty: true })) return null;
    const box = el.getBoundingClientRect();
    return box.width > 1 && box.height > 1 && box.bottom > 0 && box.top < innerHeight ? Math.round(box.top) : null;
  };
  const look = () => {
    const main = document.querySelector('.shell main');
    if (main && !document.querySelector('#boot-splash')) {
      const parts = [];
      const texts = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
      for (let at = texts.nextNode(); at; at = texts.nextNode()) {
        const text = at.data.trim().replace(/\b(just now|now|\d+ ?(s|m|h|min)( ago)?)\b/g, '');
        const el = at.parentElement;
        if (!text || !el || el.closest(live)) continue;
        const top = visible(el);
        if (top !== null) parts.push(`${top} ${text}`);
      }
      for (const img of main.querySelectorAll('img')) {
        const top = img.naturalWidth ? visible(img) : null;
        if (top !== null && !img.closest(live)) parts.push(`${top} [picture ${img.alt}]`);
      }
      const mark = main.querySelector('.loading-mark.page[role="status"]');
      if (mark && visible(mark) !== null) seen.loader++;
      const now = parts.join('\n');
      window.now = now;
      if (now !== seen.old) seen.old = null;
      const last = seen.states.at(-1);
      if (seen.old === null && now !== (last?.what ?? '')) seen.states.push({ at: Math.round(performance.now()), what: now });
    }
    requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
};

await ann.addInitScript(watch);
let n = 0;
let asked = [];
await ann.routeWebSocket(/localhost:80\d\d/, (socket) => {
  const server = socket.connectToServer();
  socket.onMessage((m) => {
    asked.push(Date.now());
    server.send(m);
  });
  server.onMessage((m) => {
    const signal = typeof m !== 'string' && decode(m).type === 'signal';
    setTimeout(() => socket.send(m), signal ? 0 : holdOf(n++));
  });
});

const problems = [];
const table = [];
for (const width of widths) {
  await ann.setViewportSize({ width, height: width > 1000 ? 1080 : 800 });
  for (const [name, [path, wanted]] of Object.entries(PAGES)) {
    if (only && !only.includes(name)) continue;
    for (const visit of ['first', 'again', 'tap']) {
      const what = `${width} px, ${name}, ${visit} visit`;
      if (visit !== 'again') await ann.evaluate(() => sessionStorage.setItem('forget', '1'));
      if (visit === 'tap') {
        await ann.goto(`${BASE}/about`);
        await ann.waitForFunction(() => window.seen.states.length > 0, null, { timeout: 60_000 });
        await ann.waitForTimeout(3_000);
      }
      asked = [];
      let origin = Date.now();
      let tapped = 0;
      if (visit === 'tap')
        origin -= tapped = await ann.evaluate((href) => {
          Object.assign(window.seen, { states: [], loader: 0, old: window.now });
          const link = Object.assign(document.createElement('a'), { href });
          document.querySelector('.shell main').append(link);
          link.click();
          link.remove();
          return performance.now();
        }, path);
      else await ann.goto(BASE + path);
      const has = (state) => (typeof wanted === 'string' ? state.what.includes(wanted) : wanted.test(state.what));
      await ann.waitForFunction(() => window.seen.states.length > 0, null, { timeout: 60_000 });
      await ann.waitForTimeout(WATCH_MS);
      const { states, loader } = await ann.evaluate(() => window.seen);
      const [shown, ...changes] = states;
      const calls = asked.filter((at) => at - origin < shown.at).length;
      table.push([what, visit === 'tap' ? Math.round(shown.at - tapped) : shown.at, calls]);
      if (!has(shown)) problems.push(`${what}: it showed before it was whole:\n${shown.what.slice(0, 300)}`);
      if (changes.length > 0) {
        const before = shown.what.split('\n');
        const later = changes.at(-1).what.split('\n');
        const came = later.filter((l) => !before.includes(l)).slice(0, 5);
        const went = before.filter((l) => !later.includes(l)).slice(0, 5);
        problems.push(`${what}: changed ${changes.length} times after it showed (${shown.at} ms, then ${changes.map((c) => c.at)}).\n  came: ${came.join(' | ')}\n  went: ${went.join(' | ')}`);
      }
      if (visit === 'tap' && loader === 0) problems.push(`${what}: no loading animation`);
      if (visit === 'first' && calls > CALLS[name]) problems.push(`${what}: asked ${calls} times before it showed, at most ${CALLS[name]}`);
    }
  }
}

/** Back before the tapped page has shown, and once more on the same card: no half page on the way, and
 * the page behind it and the tapped one are whole at the end (ADR 0205). */
const [slow, wanted] = PAGES.project;
for (const steps of only && !only.includes('back') ? [] : [['tap', 'back'], ['tap', 'back', 'tap']]) {
  const what = `390 px, messages, ${steps.join(', ')}`;
  await ann.setViewportSize({ width: 390, height: 800 });
  await ann.evaluate(() => sessionStorage.setItem('forget', '1'));
  await ann.goto(`${BASE}/messages`);
  await ann.waitForFunction(() => window.seen.states.length > 0, null, { timeout: 60_000 });
  await ann.waitForTimeout(3_000);
  await ann.evaluate(() => Object.assign(window.seen, { states: [], old: window.now }));
  for (const step of steps) {
    if (step === 'back') await ann.evaluate(() => history.back());
    else
      await ann.evaluate((href) => {
        const link = Object.assign(document.createElement('a'), { href });
        document.querySelector('.shell main').append(link);
        link.click();
        link.remove();
      }, slow);
    await ann.waitForTimeout(150);
  }
  await ann.waitForTimeout(WATCH_MS);
  const { states } = await ann.evaluate(() => window.seen);
  // Out of sight in between is fine; half of either page isn't.
  const half = states.filter(({ what }) => what && !(what.includes(`bob${stamp}`) && what.includes(`Hello ${stamp}`)) && !what.includes(wanted));
  if (half.length > 0) problems.push(`${what}: half a page:\n${half[0].what.slice(0, 300)}`);
  const last = await ann.evaluate(() => window.now);
  if (!last.includes(steps.at(-1) === 'back' ? `Hello ${stamp}` : wanted)) problems.push(`${what}: ended on:\n${last.slice(0, 300)}`);
  const shown = new Set(states.map(({ what }) => what).filter(Boolean));
  if (shown.size > 2) problems.push(`${what}: ${shown.size} different sights of two pages`);
}
for (const [what, at, calls] of table) log(`${what}: whole after ${at} ms, ${calls} questions`);
assert.deepEqual(problems, [], `\n${problems.join('\n')}`);
assert.deepEqual(errors, []);
log('ok');
await browser.close();
