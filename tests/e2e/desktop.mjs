// The app on a big screen (approved drawings, 24 Dec 2026). At 1280, 1440 and 1920 px, with the
// left rail open and closed: every tab of a project stays in a centred column of 720 px, a feed nobody
// changed (the feed, #platform, a channel, a profile; feed-look.mjs has the rest) in one of 960 px, and no action button is wider than 360 px. A popup has a round × at
// its top right and its buttons at the bottom right; Escape and a click outside close it. The
// map's search is at the top left and its controls at the bottom right.
//   node tests/e2e/desktop.mjs http://localhost:4174 [screens dir]
// It needs the dev founders, so it runs only against a local seed node.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';

import { BASE, browser, errors, log, TEST_CHANNEL } from './lib.mjs';
import { advance, createEvent, signInFounders, until } from './event-flow.mjs';

const out = process.argv[3] ?? 'screens';
mkdirSync(out, { recursive: true });
const COLUMN = 720;
const FEED = 960;
const BUTTON = 360;
const title = `Wide screen ${Date.now().toString(36).slice(-5)}`;

const { ann, bob } = await signInFounders({ width: 1280, height: 900 });
const url = await createEvent(ann, bob, title);
await advance(ann); // an open vote, so Bob's History has No and Yes
const project = url.split('?')[0];
const history = `${project}?tab=history`;
await bob.goto(history);
await until(bob, () => bob.locator('.history-card.open .say-yes'), 'the open vote in History');
log('a project with an open vote');

const setRail = async (page, open) => {
  if ((await page.locator('.left-rail').getAttribute('data-open')) !== String(open))
    await page.locator('.panel-toggle').first().click();
  await page.locator(`.left-rail[data-open="${open}"]`).waitFor({ state: 'attached' });
};

/** The page's column, and every button that centres its words (rows start theirs) too wide. */
const measure = (page) =>
  page.evaluate((limit) => {
    const box = document.querySelector('.main-frame').getBoundingClientRect();
    const space = document.querySelector('.main-content').getBoundingClientRect();
    const centred = (el) => {
      const s = getComputedStyle(el);
      return /flex/.test(s.display) ? s.justifyContent === 'center' : s.textAlign === 'center';
    };
    const wide = [...document.querySelectorAll('.main-content button, .main-content a')]
      .filter((el) => el.innerText.trim() && centred(el))
      .map((el) => [el.innerText.trim().slice(0, 30), Math.round(el.getBoundingClientRect().width)])
      .filter(([, width]) => width > limit);
    const off = box.left + box.width / 2 - (space.left + space.width / 2);
    return { width: Math.round(box.width), off: Math.round(Math.abs(off)), wide };
  }, BUTTON);

const TABS = ['details', 'participation', 'links', 'chat', 'history'];
const pages = [
  ['feed', BASE],
  ['platform', `${BASE}/platform`],
  ['profile', `${BASE}/profile`],
  ['channel', `${BASE}/channels/${TEST_CHANNEL}`],
  ...TABS.map((tab) => [tab, `${project}?tab=${tab}`]),
];
const wrong = [];
for (const [name, address] of pages) {
  await bob.goto(address);
  await bob.locator('.shell[data-signed-in="true"]').waitFor({ timeout: 60_000 });
  if (address.startsWith(project)) await bob.locator('.project-detail').waitFor({ timeout: 60_000 });
  if (name === 'history') await bob.locator('.say-yes').first().waitFor({ timeout: 60_000 });
  else await bob.waitForTimeout(1500);
  for (const width of [1280, 1440, 1920])
    for (const open of [true, false]) {
      await bob.setViewportSize({ width, height: 900 });
      await setRail(bob, open);
      await bob.waitForTimeout(150);
      const m = await measure(bob);
      const at = `${name} at ${width} px, rail ${open ? 'open' : 'closed'}`;
      if (m.width > (TABS.includes(name) ? COLUMN : FEED)) wrong.push(`${at}: the page is ${m.width} px wide`);
      if (m.off > 10) wrong.push(`${at}: the page is ${m.off} px off centre`);
      for (const [label, w] of m.wide) wrong.push(`${at}: "${label}" is ${w} px wide`);
    }
  await bob.screenshot({ path: `${out}/desktop-${name}.png` });
}
assert.deepEqual(wrong, []);
log('every page keeps its column, and buttons are as wide as their words');

// A popup: the vote's own sheet.
const popup = bob.locator('.overlay-sheet');
const openVote = async () => {
  await bob.locator('.history-card.open .history-toggle').first().click();
  await popup.waitFor();
  await bob.waitForTimeout(300);
};
await bob.goto(history);
await openVote();
const [sheet, corner, yes] = await Promise.all(
  [popup, popup.locator('.sheet-corner'), popup.locator('.choice.yes')].map((l) => l.boundingBox()),
);
const right = sheet.x + sheet.width;
assert.ok(corner.width <= 40 && right - (corner.x + corner.width) < 30, '× at the right');
assert.ok(corner.y - sheet.y < 30, '× at the top');
assert.ok(right - (yes.x + yes.width) < 30, 'the last button ends at the right');
assert.ok(sheet.y + sheet.height - (yes.y + yes.height) < 40, 'the buttons are at the bottom');
await bob.screenshot({ path: `${out}/desktop-popup.png` });
await bob.keyboard.press('Escape');
await popup.waitFor({ state: 'detached' });
await openVote();
await bob.mouse.click(30, 880);
await popup.waitFor({ state: 'detached' });
await openVote();
await popup.locator('.sheet-corner').click();
await popup.waitFor({ state: 'detached' });
log('a popup closes with ×, Escape and a click outside');

await bob.goto(`${BASE}/map`);
await bob.locator('.map-controls').waitFor();
// The activity panel slides in beside the map and narrows it: measure once nothing moves.
const mapBoxes = () =>
  Promise.all(['.map-stage', '.map-filter-capsule', '.map-controls'].map((c) => bob.locator(c).boundingBox()));
let boxes = await mapBoxes();
for (let still = 0, i = 0; still < 3; i++) {
  assert.ok(i < 40, 'the map comes to rest');
  await bob.waitForTimeout(500);
  const now = await mapBoxes();
  still = JSON.stringify(now) === JSON.stringify(boxes) ? still + 1 : 0;
  boxes = now;
}
const [stage, bar, controls] = boxes;
assert.ok(bar.x - stage.x < 30 && bar.y - stage.y < 30, 'search and filters at the top left');
assert.ok(
  stage.x + stage.width - controls.x - controls.width < 30 &&
    stage.y + stage.height - controls.y - controls.height < 30,
  'the controls at the bottom right',
);
await bob.screenshot({ path: `${out}/desktop-map.png` });
log('the map’s bar and controls are in their corners');

const tileTrouble = (e) => /cartocdn|maplibre|tiles|Failed to fetch|NetworkError/i.test(e);
assert.deepEqual(errors.filter((e) => !tileTrouble(e)), []);
await browser.close();
log('desktop ok');
