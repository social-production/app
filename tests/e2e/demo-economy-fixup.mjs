// One-off redo of the parts the first demo-economy run missed (2026-12-02). Not a test.
//   node tests/e2e/demo-economy-fixup.mjs <ui url> <accounts file> <shots dir>
import { readFileSync } from 'node:fs';
import { BASE, browser, device, log, phraseSignIn } from './lib.mjs';
import { signInFounders } from './event-flow.mjs';
import * as s from './demo/steps.mjs';
import * as e from './demo/economy.mjs';

const accounts = JSON.parse(readFileSync(process.argv[3], 'utf8'));
const shots = process.argv[4] ?? '.';
const { ann, bob } = await signInFounders({ width: 390, height: 844 });
async function as(name) {
  const page = await device({ viewport: { width: 390, height: 844 } });
  await phraseSignIn(page, accounts.find((a) => a.name === name).phrase.split(' '));
  return page;
}
const index = await (await fetch('https://seed-node-production.up.railway.app/index/projects')).json();
const url = (prefix) => `${BASE}/projects/${index.items.find((i) => i.title.startsWith(prefix)).id}`;
async function part(name, page, run) {
  try {
    await run();
    log(`✓ ${name}`);
  } catch (err) {
    log(`✗ ${name}: ${String(err?.message ?? err).split('\n')[0]}`);
    await page.screenshot({ path: `${shots}/fix-${name.replace(/\W+/g, '-')}.png` }).catch(() => {});
  }
}
async function hasText(page, link, text) {
  await e.openSpace(page, link);
  await page.getByRole('tab', { name: /^(Take part|Participation)$/ }).click();
  return page.getByText(text).first().waitFor({ timeout: 20_000 }).then(() => true, () => false);
}

const jun = await as('jun_l');
const routes = url('Courier routes');
if (process.env.ALL) await part('pull request 1', ann, () => e.pullRequest(ann, routes, { title: 'Group drops by street', number: '#3', link: 'https://github.com/social-production/courier-routes/pull/3', about: 'Drops on the same street go in one ride.' }));
await part('pull request 2', jun, () => e.pullRequest(jun, routes, { title: 'Show cargo weight per ride', number: '#4', link: 'https://github.com/social-production/courier-routes/pull/4', about: 'Warn when a ride is over 60 kg.' }));

for (const [prefix, title, note] of process.env.ALL ? [
  ['Inner North', 'Thursday round: Brunswick East', 'Meet at the depot at 8; gloves and grabbers in the truck.'],
  ['Northside', 'Saturday dispatch', 'Pick up the kitchen meals at 11, drops in Coburg after.'],
  ['Fitzroy repair', 'Mapping night', 'Walk Brunswick Street with phones; add every spot you find.'],
] : []) {
  const link = url(prefix);
  if (await hasText(ann, link, title)) log(`= ${title} already there`);
  else await part(`activity ${title}`, ann, () => e.activity(ann, link, { title, note }));
}

const kitchen = url('Footscray');
await part('kitchen stage', ann, async () => {
  await e.openSpace(ann, kitchen);
  await ann.getByRole('tab', { name: /^(Take part|Participation)$/ }).click();
  await ann.waitForTimeout(5000);
  log('kitchen stage:', await ann.locator('.phase-bar .segment.current .label').first().innerText().catch(() => '?'));
  await ann.screenshot({ path: `${shots}/kitchen-stage.png` });
});
await part('kitchen cook-up', ann, () => e.activity(ann, kitchen, { title: 'Wednesday cook-up', note: 'Dal and rice this week; bring a container.' }));
if (process.env.ALL) await part('kitchen chat', ann, () => s.projectChat(ann, kitchen, 'We have 40 kg of pumpkins from the market. Soup!'));

/** Books the service at `link` from its Take part tab. */
async function book(page, link, title, text) {
  await e.openSpace(page, link);
  await page.getByRole('tab', { name: /^(Take part|Participation)$/ }).click();
  await page.waitForTimeout(5000);
  log('take part buttons:', (await page.locator('button').allInnerTexts()).filter(Boolean).slice(-12).join(' | '));
  await page.getByRole('button', { name: /^Request/ }).last().click({ timeout: 30_000 });
  // Request opens a menu: New request or the list.
  const fresh = page.getByRole('button', { name: /^New request/ });
  if (await fresh.waitFor({ timeout: 5_000 }).then(() => true, () => false)) await fresh.click();
  const composer = page.getByRole('dialog');
  await composer.getByPlaceholder('Request title').fill(title);
  await composer.locator('textarea').first().fill(text);
  await composer.getByRole('button', { name: /^(Request|Send request)$/ }).last().click();
  await page.getByRole('heading', { name: 'Your requests' }).waitFor({ timeout: 120_000 });
}
const priya = await as('priya_r');
await part('service request 1', priya, () => book(priya, url('Inner North'), 'Hard rubbish: old mattress and a broken chair', 'On the nature strip at 41 Albert Street, Brunswick East, any day this week.'));
const dee = await as('dee_m');
await part('service request 2', dee, () => book(dee, url('Inner North'), 'Blocked drain on Nicholson Street', 'Leaves and a shopping trolley in the drain by the tram stop.'));
const ngaio = process.env.ALL ? await as('ngaio_t') : null;
if (ngaio) await part('service request 3', ngaio, () => book(ngaio, url('Northside'), 'Twenty meals from the kitchen to Coburg', 'Wednesday at 6 pm from Footscray to the Coburg seniors’ flats.'));
await browser.close();
process.exit(0);
