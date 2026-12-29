// How a feed looks on a computer (ADR 0203, owner 29 Dec 2026): 1 to 3 columns, how wide, and plain
// rows or cards. At 1440 and 1920 px with the left panel open and closed: as many columns as fit,
// nothing past the edge, words and buttons the same size, the same reading order. More posts move
// nothing; the choice survives a reload. Phones have no button and one column.
//   node tests/e2e/feed-look.mjs http://localhost:4174 [screens dir]
// It fills the feed up to 24 threads first, so it runs only against a local seed node.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';

import { BASE, browser, device, errors, log, TEST_CHANNEL } from './lib.mjs';
import { signInFounders } from './event-flow.mjs';
import { thread } from './demo/social.mjs';

const out = process.argv[3] ?? 'screens';
mkdirSync(out, { recursive: true });
const MANY = 24; // more than one page of 20

const cards = (page) => page.locator('.stack > :has(.feed-actions)');
const loaded = async (page) => {
  await cards(page).nth(2).waitFor({ timeout: 90_000 });
  await page.waitForTimeout(600);
};

const { ann, bob } = await signInFounders({ width: 1440, height: 900 });
await bob.context().close();
const guest = await device({ viewport: { width: 1440, height: 900 } });
await guest.goto(BASE);
await guest.locator('.stack').waitFor({ timeout: 60_000 });
await guest.waitForTimeout(3000);
// The first page holds 20: fewer than that, and the feed needs more.
const there = await cards(guest).count();
for (let i = there; i < MANY; i++) {
  const words = 'What should we plant first, and who has seeds to share? '.repeat(1 + (i % 4));
  await thread(ann, { title: `Wide feed ${i} ${Date.now().toString(36)}`, text: words, tag: TEST_CHANNEL });
}
log(`the feed has ${Math.max(there, MANY)} cards or more`);
await ann.waitForTimeout(16_000); // the seed's public list is made anew every 15 s

const setRail = async (page, open) => {
  if ((await page.locator('.left-rail').getAttribute('data-open')) !== String(open))
    await page.locator('.panel-toggle').first().click();
  await page.locator(`.left-rail[data-open="${open}"]`).waitFor({ state: 'attached' });
  await page.waitForTimeout(400);
};
const panel = (page) => page.getByRole('dialog', { name: 'Feed layout' });
const choose = async (page, columns, style) => {
  await page.getByRole('button', { name: 'Feed layout' }).click();
  const count = panel(page).getByRole('radio', { name: String(columns), exact: true });
  const fits = await count.isEnabled();
  if (fits) await count.click();
  await panel(page).getByRole('radio', { name: style }).click();
  await page.keyboard.press('Escape');
  await panel(page).waitFor({ state: 'hidden' });
  return fits;
};

const look = (page) =>
  page.evaluate(() => {
    const all = [...document.querySelectorAll('.stack > *')].filter((el) => el.querySelector('.feed-actions'));
    const main = document.querySelector('.main-content');
    const px = (el) => {
      const b = el.getBoundingClientRect();
      return `${Math.round(b.height)} px high, ${getComputedStyle(el).fontSize}`;
    };
    const rows = all.map((el) => el.getBoundingClientRect());
    const overlaps = rows.some((a, i) =>
      rows.some((b, j) => j > i && Math.abs(a.left - b.left) < 2 && b.top < a.bottom - 1 && a.top < b.bottom - 1),
    );
    const share = all.map((el) => el.querySelector('.share-button')).filter(Boolean);
    const past = [...main.querySelectorAll('.stack *')].filter(
      (el) => el.getBoundingClientRect().right > main.getBoundingClientRect().right + 1,
    );
    return {
      columns: new Set(rows.map((r) => Math.round(r.left))).size,
      width: Math.round(rows[0].width),
      page: Math.round(document.querySelector('.main-frame').getBoundingClientRect().width),
      overlaps,
      past: past.length + (main.scrollWidth > main.clientWidth ? 1 : 0),
      titles: all.map((el) => el.querySelector('.title, h2, h3')?.textContent.trim()),
      // Every button of a kind is one size, whatever the column's width.
      sizes: [
        ...new Set([
          ...share.map((el) => `share ${px(el)} ${Math.round(el.getBoundingClientRect().width)} wide`),
          ...all.map((el) => `title ${getComputedStyle(el.querySelector('.title, h2, h3')).fontSize}`),
          ...all.map((el) => `votes ${px(el.querySelector('.feed-actions button'))}`),
        ]),
      ].sort(),
      spread: Math.max(...share.map((el) => el.getBoundingClientRect().right - el.closest('.feed-actions').getBoundingClientRect().left)),
      first: rows.slice(0, 15).map((r) => [Math.round(r.left), Math.round(r.top - rows[0].top)]),
    };
  });

// Nobody chose: one plain column of 960 px.
const page = await device({ viewport: { width: 1440, height: 900 } });
await page.goto(BASE);
await loaded(page);
const start = await look(page);
assert.deepEqual([start.columns, start.width, start.page], [1, 960, 960]);
log('it starts as one column of 960 px');

const FIT = { '1440 open': 2, '1440 closed': 3, '1920 open': 3, '1920 closed': 3 };

for (const style of ['Feed', 'Cards'])
  for (const columns of [1, 2, 3])
    for (const width of [1440, 1920])
      for (const open of [true, false]) {
        const at = `${columns} ${style} at ${width} px, panel ${open ? 'open' : 'closed'}`;
        const room = FIT[`${width} ${open ? 'open' : 'closed'}`];
        await page.setViewportSize({ width, height: 900 });
        await setRail(page, open);
        assert.equal(await choose(page, columns, style), columns <= room, `${at}: offered`);
        await page.waitForTimeout(250);
        const now = await look(page);
        assert.equal(now.columns, Math.min(columns, room), `${at}: columns`);
        assert.equal(now.past, 0, `${at}: nothing past the edge`);
        assert.equal(now.overlaps, false, `${at}: cards don't overlap`);
        assert.deepEqual(now.titles, start.titles, `${at}: the same order`);
        assert.deepEqual(now.sizes, start.sizes, `${at}: buttons and words keep their size`);
        assert.ok(now.spread < 620, `${at}: the buttons stay together (${now.spread})`);
        if (open) await page.screenshot({ path: `${out}/feed-look-${columns}-${style}-${width}.png` });
      }
log('columns, cards and widths fit at 1440 and 1920, panel open and closed');

// The choice waits while it doesn't fit, and survives a reload. (It is 3 cards now.)
await page.setViewportSize({ width: 1440, height: 900 });
await setRail(page, true);
assert.equal((await look(page)).columns, 2);
await page.reload();
await loaded(page);
assert.equal((await look(page)).columns, 2);
await setRail(page, false);
assert.equal((await look(page)).columns, 3);
log('three columns become two while the panel is open, and come back; a reload keeps them');

// More posts come in under the last ones; those already there stay put.
const before = await look(page);
const had = await cards(page).count();
for (let i = 0; (await cards(page).count()) <= had; i++) {
  assert.ok(i < 40, 'more posts come in');
  await page.locator('.feed-sentinel, .feed-end').first().scrollIntoViewIfNeeded();
  await page.waitForTimeout(500);
}
await page.waitForTimeout(800);
const after = await look(page);
assert.deepEqual(after.first, before.first);
assert.equal(after.overlaps, false);
log(`more posts (${had} to ${await cards(page).count()}) moved nothing`);

// By keyboard alone, with names a screen reader says.
await page.reload();
await loaded(page);
const button = page.getByRole('button', { name: 'Feed layout' });
await button.focus();
await page.keyboard.press('Enter');
await panel(page).waitFor();
await page.locator('.feed-look-button[aria-expanded="true"]').waitFor();
await page.keyboard.press('Tab');
await page.keyboard.press('Enter');
assert.equal((await look(page)).columns, 1);
const slider = panel(page).getByRole('slider', { name: 'Width' });
for (let i = 0; i < 6 && !(await slider.evaluate((el) => el === document.activeElement)); i++)
  await page.keyboard.press('Tab');
await page.keyboard.press('End');
await page.waitForTimeout(250);
const widest = await look(page);
assert.ok(widest.page > 1440 - 262 - 16 - 10, `the widest fills the room: ${widest.page}`);
assert.equal(widest.past, 0);
await page.keyboard.press('ArrowLeft');
await page.waitForTimeout(250);
assert.equal((await look(page)).page, widest.page - 10);
await page.keyboard.press('Escape');
await panel(page).waitFor({ state: 'hidden' });
assert.ok(await button.evaluate((el) => el === document.activeElement), 'focus goes back to the button');
log('the keyboard opens it, chooses, moves the slider and closes it');

// The other feeds follow it.
await choose(page, 2, 'Cards');
const follows = async (path) => {
  await page.goto(`${BASE}${path}`);
  await page.locator('[data-feed-columns="2"][data-feed-look="cards"]').waitFor({ timeout: 60_000 });
  await page.getByRole('button', { name: 'Feed layout' }).waitFor({ timeout: 60_000 });
};
await follows(`/channels/${TEST_CHANNEL}`);
await loaded(page);
assert.equal((await look(page)).columns, 2);
await page.screenshot({ path: `${out}/feed-look-channel.png` });
await follows('/platform');
await ann.goto(`${BASE}/profile`);
await ann.getByRole('button', { name: 'Feed layout' }).waitFor({ timeout: 60_000 });
log('channels, #platform and profiles follow it');

// Phones keep what they had, whatever is saved.
for (const width of [360, 390]) {
  const phone = await device({ viewport: { width, height: 800 } });
  await phone.addInitScript(() =>
    localStorage.setItem('sp_feed_look', '{"columns":3,"width":500,"cards":true}'),
  );
  await phone.goto(BASE);
  await loaded(phone);
  const phoneLike = await look(phone);
  assert.deepEqual([phoneLike.columns, phoneLike.page, phoneLike.past], [1, width, 0]);
  assert.equal(await phone.getByRole('button', { name: 'Feed layout' }).count(), 0);
  assert.equal(await phone.locator('[data-feed-columns]').count(), 0);
  await phone.screenshot({ path: `${out}/feed-look-${width}.png` });
}
log('phones have one column and no button');

assert.deepEqual(errors, []);
await browser.close();
log('feed look ok');
