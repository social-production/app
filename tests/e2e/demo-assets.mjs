// The demo asset set (ADR 0136 "Seed data"): holding bodies approved, in a network vote and in
// grace; an asset management project with tools, materials and a space; funds raising, full and
// buying; a request from an event, voted by both sides. DEV NETWORK ONLY (ADR 0139): nothing on
// live may pretend to be a real legal body, so this refuses to run against a non-local URL.
//   node tests/e2e/demo-assets.mjs http://localhost:4174 <accounts file>
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

import { BASE, browser, device, log, phraseSignIn, signUp } from './lib.mjs';
import { createEvent, signInFounders } from './event-flow.mjs';
import { joinAndSupport } from './demo/steps.mjs';
import * as a from './demo/assets.mjs';

if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE) && process.env.SP_DEMO_LIVE !== '1') {
  console.error(`demo-assets runs on the local dev network only (ADR 0139), not ${BASE}`);
  process.exit(2);
}

const accountsFile = process.argv[3] ?? 'demo-accounts.json';
const saved = existsSync(accountsFile) ? JSON.parse(readFileSync(accountsFile, 'utf8')) : [];
const phone = { width: 390, height: 844 };
const failed = [];
async function part(name, run) {
  const start = Date.now();
  try {
    await run();
    log(`✓ ${name} (${Math.round((Date.now() - start) / 1000)} s)`);
  } catch (err) {
    failed.push(name);
    const at = String(err?.stack ?? '').split('\n').find((l) => l.includes('tests/e2e/')) ?? '';
    log(`✗ ${name}: ${String(err?.message ?? err).split('\n')[0]} ${at.trim()}`);
  }
}

const { ann, bob } = await signInFounders(phone);
// All of them: the network's votes need most of the people active this week, the real founders too
// (11 people: 9 votes).
const names = ['maya_k', 'tomas_b', 'priya_r', 'sam_w', 'ngaio_t', 'jun_l', 'dee_m'];
const p = { ann, bob };
const accounts = [...saved];
for (const name of names) {
  const had = saved.find((x) => x.name === name);
  await part(`${had ? 'sign in' : 'sign up'} ${name}`, async () => {
    const page = await device({ viewport: phone });
    const words = had ? had.phrase.split(' ') : await signUp(page, name);
    if (had) await phraseSignIn(page, words);
    p[name] = page;
    if (!had) accounts.push({ name, phrase: words.join(' ') });
    writeFileSync(accountsFile, JSON.stringify(accounts, null, 2));
  });
}
const everyone = Object.values(p);
// A second run picks up where the first left off: the bodies and the manager already exist.
const urlFile = `${accountsFile}.assets.json`;
const url = existsSync(urlFile) ? JSON.parse(readFileSync(urlFile, 'utf8')) : {};
const fresh = !url.manager;
const step = (done) => ((url[done] = true), writeFileSync(urlFile, JSON.stringify(url, null, 2)));

if (!url.applied) await part('three holding bodies apply', async () => {
  url.northside = await a.applyBody(p.maya_k, {
    name: 'Demo Northside Commons Inc.',
    form: 'Incorporated association',
    reg: 'A0123456B',
    where: 'AU-VIC',
    stripe: 'https://donate.stripe.com/test_northside',
    bank: 'Northside Commons Inc.\nBSB 063-000\nAccount 1234 5678',
  });
  url.brunswick = await a.applyBody(p.tomas_b, {
    name: 'Demo Brunswick Tool Library Inc.',
    form: 'Incorporated association',
    reg: 'A0765432C',
    where: 'AU-VIC',
    bank: 'Brunswick Tool Library Inc.\nBSB 083-000\nAccount 8765 4321',
  });
  url.fitzroy = await a.applyBody(p.priya_r ?? p.ngaio_t, {
    name: 'Demo Fitzroy Garden Trust Ltd',
    form: 'Company limited by guarantee',
    reg: 'ACN 600 000 001',
    where: 'AU',
  });
  step('applied');
});

if (fresh) await part('the network approves Northside and Brunswick', async () => {
  for (const page of everyone) {
    await a.markBody(page, url.northside, 'Support');
    await a.markBody(page, url.brunswick, 'Support');
  }
  await a.markBody(p.sam_w, url.fitzroy, 'Support');
  await a.bodyShows(p.maya_k, url.northside, 'Approved');
});

if (fresh) await part('Brunswick slips into grace', async () => {
  for (const page of [ann, bob, p.sam_w, p.ngaio_t]) await a.markBody(page, url.brunswick, 'Oppose');
  await a.bodyShows(p.tomas_b, url.brunswick, 'Short of support');
});

if (fresh) await part('Northside opens its asset management project', async () => {
  url.manager = await a.openManager(p.maya_k, url.northside);
  for (const [name, page] of [['tomas_b', p.tomas_b], ['sam_w', p.sam_w]]) {
    await joinAndSupport(page, url.manager, 'Demo Northside Commons Inc. assets').catch((e) =>
      log(`  ${name} join: ${e.message.split('\n')[0]}`),
    );
  }
});

const gifts = [
  { name: 'Ladder', kind: 'Tools', count: 2, note: 'From Ruth on Albert St. Good condition.' },
  { name: 'Cordless drill', kind: 'Tools', note: 'Two batteries, one charger.' },
  { name: 'Wheelbarrow', kind: 'Tools' },
  { name: 'Compost', kind: 'Supplies', count: 200, unit: 'kg' },
  { name: 'Back room at the hall', kind: 'Spaces', note: 'Tuesdays and Saturdays.' },
  { name: 'Pumpkins', kind: 'Supplies', count: 40, unit: 'kg', note: 'From the kitchen garden.' },
  { name: 'Seedlings', kind: 'Supplies', count: 60, note: 'Tomato and basil, from the nursery swap.' },
];

if (!url.giftsIn) await part('gifts recorded and voted in', async () => {
  if (!url.gifts) for (const g of gifts) await a.recordGift(p.maya_k, url.manager, g);
  step('gifts');
  for (const page of [p.tomas_b, p.sam_w]) await a.voteAllYes(page, url.manager, { want: gifts.length });
  step('giftsIn');
});

if (!url.paid) await part('funds: one raising, one full', async () => {
  if (!url.funds) await a.startFund(p.maya_k, url.manager, {
    title: 'Box trailer',
    link: 'https://example.com/box-trailer',
    price: 1450,
  });
  if (!url.funds) await a.startFund(p.maya_k, url.manager, {
    title: 'Mulch for the hall garden',
    link: 'https://example.com/mulch',
    price: 120,
    usedUp: true,
  });
  step('funds');
  if (!url.fundsIn) for (const page of [p.tomas_b, p.sam_w]) await a.voteAllYes(page, url.manager, { want: 2 });
  step('fundsIn');
  await a.recordPayment(p.maya_k, url.manager, 'Box trailer', { amount: 400, donor: 'priya_r', reference: 'pi_demo_1' });
  await a.recordPayment(p.maya_k, url.manager, 'Box trailer', { amount: 250, reference: 'pi_demo_2' });
  await a.recordPayment(p.maya_k, url.manager, 'Mulch for the hall garden', { amount: 120, donor: 'ngaio_t', reference: 'pi_demo_3' });
  step('paid');
});

await part('an event borrows a ladder', async () => {
  url.event ??= await createEvent(ann, bob, 'Saturday working bee', null, 'Gutters, weeding and a barbecue.');
  await a.requestAsset(ann, url.event, { asset: 'Ladder', from: 3, days: 2, why: 'Clearing the gutters.' });
  await a.voteAllYes(bob, url.event);
  for (const page of [p.tomas_b, p.sam_w]) await a.voteAllYes(page, url.manager);
});

await part('the working bee uses compost and pumpkins', async () => {
  await a.requestAsset(ann, url.event, { asset: 'Compost', from: 3, usedUp: true, why: 'Topping up the beds.' });
  await a.requestAsset(ann, url.event, { asset: 'Pumpkins', from: 3, usedUp: true, why: 'Soup for the barbecue.' });
  for (const page of [bob, ann]) await a.voteAllYes(page, url.event, { want: 2 }).catch(() => {});
  for (const page of [p.tomas_b, p.sam_w]) await a.voteAllYes(page, url.manager, { want: 2 });
});

await part('a planting day borrows the wheelbarrow and takes seedlings', async () => {
  url.planting ??= await createEvent(ann, bob, 'Hall garden planting day', null, 'Plant the new beds along the fence.');
  await a.requestAsset(ann, url.planting, { asset: 'Wheelbarrow', from: 9, days: 1, why: 'Moving soil.' });
  await a.requestAsset(ann, url.planting, { asset: 'Seedlings', from: 9, usedUp: true, why: 'The new beds.' });
  for (const page of [bob, ann]) await a.voteAllYes(page, url.planting, { want: 2 }).catch(() => {});
  for (const page of [p.tomas_b, p.sam_w]) await a.voteAllYes(page, url.manager, { want: 2 });
});

writeFileSync(urlFile, JSON.stringify(url, null, 2));
log(failed.length ? `done with ${failed.length} failed: ${failed.join(', ')}` : 'done');
await browser.close();
process.exit(failed.length ? 1 : 0);
