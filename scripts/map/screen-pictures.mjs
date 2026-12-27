// Pictures of the screens, from the app running against a local seed node with demo content
// (scripts/map-pictures.mjs says how). screens.mjs says how to reach each one.
import { readFileSync } from 'node:fs';

import { root } from './data.mjs';
import { SCREENS } from './screens.mjs';

const BASE = process.env.APP ?? 'http://localhost:4174';
const STILL = '*, *::before, *::after { animation-duration: 0s !important; transition-duration: 0s !important; caret-color: transparent !important; }';

async function person(browser, words) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, colorScheme: 'light', reducedMotion: 'reduce', timezoneId: 'Australia/Melbourne', locale: 'en-AU',
  });
  const page = await context.newPage();
  await page.goto(BASE);
  if (!words) return page;
  await page.goto(`${BASE}/onboarding`);
  await page.getByRole('tab', { name: 'Log in' }).click();
  await page.getByLabel('Recovery phrase').fill(words);
  const agree = page.getByLabel('I agree to the community agreement');
  if (await agree.count()) {
    await page.getByLabel('I am 18 or older').check();
    await agree.check();
  }
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await page.locator('.shell[data-signed-in="true"]').waitFor({ timeout: 120_000 });
  await page.waitForURL((url) => !url.pathname.startsWith('/onboarding'));
  return page;
}

/** What the recipes use: opening an address, finding a place by its name, marking a part. */
function tools(page) {
  const found = new Map();
  const settle = async (ms = 700) => {
    // The grey bars and the green line of a page that is still loading, or its opening screen.
    await page.waitForFunction(() => ![...document.querySelectorAll('.sk, .loading-line, .opening-screen, #boot-shell')].some((n) => n.checkVisibility()), null, { timeout: 40_000 }).catch(() => {});
    await page.waitForTimeout(ms);
  };
  const open = async (path) => {
    await page.goto(BASE + path);
    await page.addStyleTag({ content: STILL });
    await settle();
  };
  return {
    page,
    settle,
    open,
    /** Opens the project, event, thread… with this name, on `tab` if given. */
    async place(name, tab) {
      if (!found.has(name)) {
        await open(`/search?q=${encodeURIComponent(name)}`);
        const result = page.locator('main a', { hasText: name }).first();
        await result.waitFor({ timeout: 45_000 });
        found.set(name, await result.getAttribute('href'));
      }
      await open(found.get(name));
      if (tab) {
        await page.getByRole('tab', { name: tab, exact: true }).first().click({ timeout: 45_000 });
        await settle(1500);
      }
    },
    /** Opens a private event of yours: search doesn't list those, Messages does. */
    async mine(name) {
      await open('/messages');
      await page.getByRole('tab', { name: /^Public/ }).click();
      await page.locator('.conversation-row', { hasText: name }).first().click({ timeout: 60_000 });
      await page.getByRole('button', { name: /^About / }).first().click({ timeout: 30_000 });
      await page.locator('.about-tile', { hasText: 'Page' }).click();
      await page.locator('.project-detail h1').waitFor({ timeout: 60_000 });
      await settle(1500);
    },
    button: (name, exact = true) => page.getByRole('button', { name, exact }).first().click({ timeout: 30_000 }),
    tab: (name) => page.getByRole('tab', { name }).first().click({ timeout: 30_000 }),
    /** A green line round the part the picture is about. */
    async mark(selector) {
      const part = page.locator(selector).first();
      await part.waitFor({ timeout: 30_000 });
      const box = await part.boundingBox();
      await page.evaluate(({ x, y, width, height }) => {
        const line = document.createElement('div');
        line.style.cssText = `position:fixed;z-index:2147483647;pointer-events:none;border:3px solid #2f8a57;border-radius:16px;box-shadow:0 0 0 2000px rgba(24,24,27,.28);left:${Math.max(x - 6, 3)}px;top:${Math.max(y - 6, 3)}px;width:${Math.min(width + 12, innerWidth - 6)}px;height:${height + 12}px`;
        document.body.append(line);
      }, box);
    },
  };
}

export async function screenPictures(browser, items, save) {
  if (!items.length) return [];
  const missed = items.filter((i) => !SCREENS[i.id]).map((i) => `${i.id}: scripts/map/screens.mjs doesn’t say how to reach it`);
  if (!(await fetch(BASE).then((r) => r.ok, () => false)))
    return [...missed, `${items.length} screens: the app isn’t running at ${BASE} (see the top of scripts/map-pictures.mjs)`];
  const [one, two] = JSON.parse(readFileSync(`${root}/tests/e2e/fixtures/dev-founders.json`, 'utf8'));
  const todo = { me: [], guest: [], other: [] };
  for (const item of items) if (SCREENS[item.id]) todo[SCREENS[item.id].as ?? 'me'].push(item);
  const run = async (list, words) => {
    if (!list.length) return;
    const page = await person(browser, words);
    const t = tools(page);
    for (const item of list) {
      try {
        await SCREENS[item.id].go(t);
        await t.settle(300);
        await page.evaluate(() => document.querySelectorAll('.toast-host').forEach((n) => n.remove()));
        await save(item, await page.screenshot());
      } catch (e) {
        missed.push(`${item.id}: ${e.message.split('\n')[0]}`);
        if (process.env.DEBUG_SHOTS) await page.screenshot({ path: `${process.env.DEBUG_SHOTS}/${item.id}.png` });
      }
    }
    await page.context().close();
  };
  // Three readers at once; the second founder's few pictures come after the guest's.
  const share = Math.ceil(todo.me.length / 3);
  await Promise.all([
    ...[0, 1, 2].map((n) => run(todo.me.slice(n * share, (n + 1) * share), one.phrase)),
    run(todo.guest).then(() => run(todo.other, two.phrase)),
  ]);
  return missed;
}
