// A whole local economy around Melbourne for the test network (owner, 2026-12-02, after the
// wipe): something being built (a skatepark), services in every stage (rubbish removal, bike
// couriers, tool bookings), software with pull requests, a kitchen with weekly sessions,
// meetups, events, requests, posts with photos, jokes and a theory thread, links between
// spaces, chats. People have no fixed roles: anyone takes part in anything. Not a test: each
// part logs and moves on if it fails.
//   node tests/e2e/demo-economy.mjs <ui url> <accounts file>
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

import { BASE, browser, device, log, phraseSignIn, signUp, startGroup } from './lib.mjs';
import { createEvent, advanceTo, daysFromNow, signInFounders } from './event-flow.mjs';
import * as s from './demo/steps.mjs';
import * as c from './demo/social.mjs';
import * as e from './demo/economy.mjs';
import { placedEventPlan, placedHelpRequest, placedMeetupPlan, placedProposal } from './demo/places.mjs';

const accountsFile = process.argv[3] ?? 'demo-accounts.json';
const saved = existsSync(accountsFile) ? JSON.parse(readFileSync(accountsFile, 'utf8')) : [];
const skip = (process.env.DEMO_SKIP ?? '').split(',').filter(Boolean);
const phone = { width: 390, height: 844 };
const failed = [];
async function part(name, run) {
  if (skip.some((word) => name.startsWith(word))) return log(`- ${name} (skipped)`);
  const start = Date.now();
  try {
    await run();
    log(`✓ ${name} (${Math.round((Date.now() - start) / 1000)} s)`);
  } catch (err) {
    failed.push(name);
    log(`✗ ${name}: ${String(err?.message ?? err).split('\n')[0]}`);
    if (process.env.DEMO_SHOTS) {
      log(String(err?.stack ?? '').split('\n').filter((l) => l.includes('/e2e/')).slice(0, 4).join(' < '));
      for (const [who, pg] of Object.entries({ ann, bob }))
        await pg.screenshot({ path: `${process.env.DEMO_SHOTS}/${name.replace(/\W+/g, '-')}-${who}.png` }).catch(() => {});
    }
  }
}

const { ann, bob } = await signInFounders(phone);
const names = ['maya_k', 'tomas_b', 'priya_r', 'sam_w', 'ngaio_t', 'jun_l', 'dee_m'];
const people = {};
const accounts = [...saved];
for (const name of names) {
  const had = saved.find((a) => a.name === name);
  await part(`${had ? 'sign in' : 'sign up'} ${name}`, async () => {
    const page = await device({ viewport: phone });
    const words = had ? had.phrase.split(' ') : await signUp(page, name);
    if (had) await phraseSignIn(page, words);
    people[name] = page;
    if (!had) accounts.push({ name, phrase: words.join(' ') });
    writeFileSync(accountsFile, JSON.stringify(accounts, null, 2));
  });
}
const { maya_k: maya, tomas_b: tomas, priya_r: priya, sam_w: sam, ngaio_t: ngaio, jun_l: jun, dee_m: dee } = people;
const or = (p) => p ?? bob;
// DEMO_URLS (JSON `{key: url}`): spaces an earlier run made, for the parts that need them.
const urls = JSON.parse(process.env.DEMO_URLS ?? '{}');

await part('the Network software', async () => {
  await ann.goto(`${BASE}/platform`);
  await ann.waitForTimeout(15_000);
});

await part('channels and communities', async () => {
  for (const [handle, about] of [
    ['neighbourhood', 'Everything local: streets, halls, parks and the people in them.'],
    ['skate', 'Skating, building and fixing places to skate.'],
    ['transport', 'Moving people and things around: bikes, couriers, lifts.'],
    ['software', 'The code our spaces run on: apps, maps, booking pages.'],
    ['gardening', 'Growing food and flowers together.'],
    ['theory', 'Reading and arguing about how we organise work and life.'],
    ['jokes', 'Laughs, puns and terrible jokes.'],
  ])
    await s.channel(ann, handle, about);
  await e.privateCommunity(ann, 'brunswick-housing-coop', 'Members of the Brunswick housing co-op: repairs, rosters and meetings.');
});

/** A proposal carried through its votes into a running space with `plan`. */
async function grow(key, proposal, plan, joiners) {
  const url = await placedProposal(ann, proposal);
  urls[key] = url;
  await ann.goto(url); // a resumed proposal (DEMO_RESUME) isn't open yet
  await s.joinAndSupport(bob, url, proposal.title);
  const now = await s.advancePast(ann, bob, 'Proposal');
  await plan.kind(ann, plan);
  await s.approve(ann, bob, plan.title);
  const phase = await s.advancePast(ann, bob, now);
  if (plan.sharing) {
    await s.distributionPlan(ann, plan.sharing);
    await s.approve(ann, bob, plan.sharing.title);
    await s.advancePast(ann, bob, phase);
  }
  for (const p of joiners.filter(Boolean)) await s.joinAndSupport(p, url, proposal.title);
}

await part('skatepark: Coburg Lake skatepark (in Plan, plan vote open)', async () => {
  const title = 'Coburg Lake skatepark';
  const url = await placedProposal(ann, {
    title,
    art: ['🛹', 15],
    tag: 'skate',
    place: 'Coburg Lake Reserve',
    text: 'Build a concrete bowl and street section by the lake, designed and poured by the people who skate it.',
  });
  urls.skate = url;
  await s.joinAndSupport(bob, url, title);
  await s.advancePast(ann, bob, 'Proposal');
  await s.productionPlan(ann, {
    title: 'Design, dig, pour',
    about: 'Design nights in March, earthworks over two weekends in April, then a concrete pour with hired help.',
    place: 'Coburg Lake Reserve',
    why: 'Over a hundred local skaters and no park north of Brunswick.',
    step: 'Design nights',
    detail: 'Anyone who skates draws the lines; we model them in clay and vote on one.',
  });
  // The plan's vote stays open; others join once it's filed.
  for (const p of [sam, jun, maya].filter(Boolean)) await s.joinAndSupport(p, url, title);
  await s.projectChat(ann, url, 'Design night drawings so far are pinned in the plan. Bring yours!');
  if (sam) await s.projectChat(sam, url, 'I can bring my uncle’s laser level for the earthworks.');
});

await part('service: Inner North street and rubbish removal', async () => {
  await grow(
    'rubbish',
    { title: 'Inner North street and rubbish removal', art: ['🚛', 140], tag: 'neighbourhood', place: 'Brunswick East', text: 'A shared truck and weekly rounds that sweep streets and take hard rubbish anyone can book.' },
    { kind: s.operationsPlan, title: 'Weekly rounds', about: 'Rounds every Thursday through Brunswick, Coburg and Northcote; book a hard rubbish pickup any day.', place: 'Brunswick East', why: 'Dumped mattresses and blocked drains on every second street.', step: 'First rounds', detail: 'Two people on the truck, one sweeping ahead; tip run at 3 pm.' },
    [priya, ngaio, dee],
  );
  await e.activity(ann, urls.rubbish, { title: 'Thursday round: Brunswick East', note: 'Meet at the depot at 8; gloves and grabbers in the truck.' });
});

await part('service: Northside bike couriers', async () => {
  await grow(
    'couriers',
    { title: 'Northside bike couriers', art: ['🚲', 200], tag: 'transport', place: 'Sydney Road, Brunswick', text: 'Cargo bikes that carry meals, parcels and groceries across the inner north, booked by anyone.' },
    { kind: s.operationsPlan, title: 'Daily dispatch', about: 'Book a delivery; whoever is riding that day picks it up within two hours.', place: 'Sydney Road, Brunswick', why: 'The kitchen, the tool library and the co-op all need things moved.', step: 'First week of rides', detail: 'Three cargo bikes, a shared roster and a group chat for drops.' },
    [tomas, jun, dee],
  );
  await e.activity(ann, urls.couriers, { title: 'Saturday dispatch', note: 'Pick up the kitchen meals at 11, drops in Coburg after.' });
});

await part('software: Courier routes app with pull requests', async () => {
  await grow(
    'routes',
    { title: 'Courier routes app', art: ['🧭', 230], tag: 'software', place: 'Sydney Road, Brunswick', text: 'A small open app that plans each day’s courier drops into sensible rides.' },
    { kind: s.productionPlan, title: 'First version', about: 'Drops in, rides out: group by street, keep each ride under an hour.', why: 'Couriers spend more time planning than riding.', step: 'Plan one day’s drops', detail: 'Import bookings, group by street, print a route card.', repository: 'https://github.com/social-production/courier-routes' },
    [jun, tomas],
  );
  await e.pullRequest(ann, urls.routes, { title: 'Group drops by street', number: '#3', link: 'https://github.com/social-production/courier-routes/pull/3', about: 'Drops on the same street go in one ride.' });
  if (jun) await e.pullRequest(jun, urls.routes, { title: 'Show cargo weight per ride', number: '#4', link: 'https://github.com/social-production/courier-routes/pull/4', about: 'Warn when a ride is over 60 kg.' });
});

await part('software: Fitzroy repair map', async () => {
  await grow(
    'repair',
    { title: 'Fitzroy repair map', art: ['🗺️', 200], tag: 'software', place: 'Fitzroy Town Hall', text: 'An open map of every repair café, tool library and fix-it stall in the inner north.' },
    { kind: s.productionPlan, title: 'Map the repair spots', about: 'A small web app anyone can add a spot to, kept up at a monthly mapping night.', why: 'People keep asking where to get things fixed nearby.', step: 'First mapping night', detail: 'Walk the streets, add every spot, fix what the app gets wrong.', repository: 'https://github.com/social-production/repair-map' },
    [maya],
  );
  await e.activity(ann, urls.repair, { title: 'Mapping night', note: 'Walk Brunswick Street with phones; add every spot you find.' });
});

await part('project: Footscray community kitchen', async () => {
  await grow(
    'kitchen',
    { title: 'Footscray community kitchen', art: ['🍲', 25], tag: 'neighbourhood', place: 'Footscray Market', text: 'Cook big batches together every week and share them with anyone who wants a meal.' },
    { kind: s.productionPlan, title: 'Weekly cook-up', about: 'Every Wednesday: shop at the market at 2, cook from 3, share and deliver at 6.', place: 'Footscray Market', why: 'Plenty of food goes to waste while neighbours go without.', step: 'Cook-up', detail: 'Two big pots, one oven, whoever turns up chops.',
      sharing: { title: 'A tub for whoever comes', about: 'Meals go out at the door from 6; couriers take the rest to people who can’t come.', place: 'Footscray Market', why: 'Hot food goes to whoever is hungry tonight.', step: 'Share and deliver', detail: 'Two people at the door, two packing for the couriers.' } },
    [priya, dee, ngaio],
  );
  await e.activity(ann, urls.kitchen, { title: 'Wednesday cook-up', note: 'Dal and rice this week; bring a container.' });
  await s.projectChat(ann, urls.kitchen, 'We have 40 kg of pumpkins from the market. Soup!');
});

await part('service: Brunswick tool library bookings', async () => {
  await grow(
    'tools',
    { title: 'Brunswick tool library bookings', art: ['🧰', 30], tag: 'neighbourhood', place: 'Brunswick Library', text: 'Book a drill, ladder or sander from the street’s shared tool shelf, online.' },
    { kind: s.operationsPlan, title: 'Online bookings', about: 'A booking page for the shared tools; pick up from the library desk.', why: 'Thirty households share the shelf and lose track of who has what.', step: 'Open the booking page', detail: 'List the tools, take the first bookings.', repository: 'https://github.com/social-production/tool-bookings' },
    [sam],
  );
});

/** `page`, whose person isn't a member (members get the inbox), books the service at `url`: New
 * request, in the + of its Requests. */
async function serviceRequest(page, url, title, text) {
  await e.openSpace(page, url);
  await page.getByRole('tab', { name: /^(Take part|Participation)$/ }).click();
  await page.getByRole('radio', { name: /^Requests/ }).click({ timeout: 10_000 }).catch(() => {});
  // An earlier run made it (DEMO_URLS).
  await page.waitForTimeout(3000);
  if (await page.getByText(title).count()) return;
  await page.getByRole('button', { name: /^(New request|Request)$/ }).first().click({ timeout: 60_000 });
  const composer = page.getByRole('dialog');
  await composer.getByPlaceholder('Request title').fill(title);
  await composer.locator('textarea').first().fill(text);
  await composer.getByRole('button', { name: 'Request', exact: true }).click();
  await composer.waitFor({ state: 'hidden', timeout: 120_000 });
  await page.getByText(title).first().waitFor({ timeout: 120_000 });
}

await part('service requests', async () => {
  await serviceRequest(or(jun), urls.rubbish, 'Hard rubbish: old mattress and a broken chair', 'On the nature strip at 41 Albert Street, Brunswick East, any day this week.');
  await serviceRequest(or(jun), urls.rubbish, 'Blocked drain on Nicholson Street', 'Leaves and a shopping trolley in the drain by the tram stop.');
  if (urls.couriers) await serviceRequest(or(ngaio), urls.couriers, 'Twenty meals from the kitchen to Coburg', 'Wednesday at 6 pm from Footscray to the Coburg seniors’ flats.');
});

await part('links between spaces', async () => {
  const voters = [ann, bob];
  await e.link(ann, { url: urls.skate, title: 'Coburg Lake skatepark', other: 'Inner North street and rubbish removal', otherUrl: urls.rubbish, why: 'The rubbish crew clears the site before the earthworks.', voters });
  await e.link(ann, { url: urls.couriers, title: 'Northside bike couriers', other: 'Footscray community kitchen', otherUrl: urls.kitchen, why: 'Couriers carry the kitchen’s meals every Wednesday.', voters });
  await e.link(ann, { url: urls.couriers, title: 'Northside bike couriers', other: 'Courier routes app', otherUrl: urls.routes, why: 'The app plans the couriers’ daily rides.', voters });
});

await part('events and meetups', async () => {
  await createEvent(ann, bob, 'Skatepark design night', ['✏️', 15], 'Draw the lines you want to skate; we pick one design together.', 'skate');
  await advanceTo(ann, bob, 'Plan');
  await placedEventPlan(ann, { title: 'Design night at the library', date: daysFromNow(6), start: '18:30', finish: '21:00', place: 'Coburg Library' });
  await s.approve(ann, bob, 'Design night at the library');
  await s.advancePast(ann, bob, 'Plan');
  await createEvent(ann, bob, 'Value form reading group', ['📚', 260], 'Thursday evenings: Capital chapter one, read slowly, argued about kindly.', 'theory');
  await advanceTo(ann, bob, 'Plan');
  await placedMeetupPlan(ann, { title: 'Thursdays at the Brunswick Mechanics Institute', about: 'Read a section aloud, then talk it through.', start: '19:00', place: 'Brunswick Mechanics Institute' });
  await s.approve(ann, bob, 'Thursdays at the Brunswick Mechanics Institute');
  await s.advancePast(ann, bob, 'Plan');
});

await part('proposals still gathering support', async () => {
  for (const [who, title, art, tag, place, text, fans] of [
    [priya, 'Carlton laneway mural', ['🎨', 300], 'neighbourhood', 'Argyle Square, Carlton', 'Paint the grey wall behind the square with a mural local kids design.', [maya, dee]],
    [tomas, 'Richmond bike lane count', ['🚲', 190], 'transport', 'Richmond Station', 'Count riders on Swan Street for a week to show the need for a lane.', [jun]],
    [ngaio, 'Northcote pollinator strip', ['🐝', 50], 'gardening', 'Ruckers Hill, Northcote', 'Plant native flowers along the nature strip for bees and butterflies.', [priya, sam]],
  ]) {
    const url = await placedProposal(or(who), { title, art, tag, place, text });
    for (const p of fans.filter(Boolean)) await s.joinAndSupport(p, url, title);
  }
});

await part('requests', async () => {
  await placedHelpRequest(or(maya), { title: 'Help moving a couch from Brunswick to Coburg', text: 'A three-seater, down one flight of stairs and into a ute. Pizza after!', place: 'Brunswick Station', tag: 'neighbourhood', roles: [['Lifting', 'Two or three pairs of hands for an hour on Saturday.'], ['A ute or van', 'Anyone with something the couch fits in.']] });
  await placedHelpRequest(or(dee), { title: 'Lift to the Royal Melbourne Hospital', text: 'Tuesday 9 am from Parkville, back by noon.', place: 'Royal Melbourne Hospital', tag: 'transport', roles: [['Driving', 'A car and a free morning.']] });
});

await part('theory thread: value form vs traditional Marxism', async () => {
  const t = await c.thread(or(jun), {
    title: 'Value-form Marxism vs traditional (worldview) Marxism',
    tag: 'theory',
    text: 'Traditional Marxism reads Marx as a worldview: history driven by labour and class, with socialism as labour finally getting its due. The value-form reading says Capital is a critique of labour as it exists under capital: value is a social form, not a substance labour pours into things. Which reading helps us more when we organise our own work here?',
  });
  await c.comment(or(ngaio), t, 'Value-form: if value is how unconnected private labours get connected, then planning together in the open is the point, not paying labour its "full value".');
  await c.comment(or(tomas), t, 'The worldview reading still matters for organising: people see themselves as workers first, and that’s where solidarity starts.');
  await c.reply(or(jun), t, 'solidarity starts', 'True, but the value-form reading asks why "worker" is the identity at all. Here nobody is only one thing.');
  await c.comment(or(priya), t, 'Practical version: the kitchen doesn’t count hours, and it still works. Which theory explains that?');
});

await part('neighbourhood thread', async () => {
  const t = await c.thread(or(priya), { title: 'Should rubbish pickup be weekly or fortnightly?', tag: 'neighbourhood', text: 'Weekly keeps the streets clean but takes a lot of people. What do you think?' });
  await c.comment(or(dee), t, 'Weekly through summer, fortnightly in winter?');
  await c.comment(bob, t, 'Weekly. The drains block every time we skip one.');
});

await part('posts, jokes and photos', async () => {
  await c.post(or(tomas), { text: 'Why did the cargo bike join the co-op? It was tired of being a single-speed. 🚲' });
  await c.post(or(dee), { text: 'Asked the rubbish crew if they’d take my ex’s mixtapes. They said they only collect hard rubbish. 🎶' });
  await e.photoPost(or(sam), 'Clay model of the bowl and the formwork test from Saturday. Pour is getting real!', [await e.scene(or(sam), e.SCENES.bowl), await e.scene(or(sam), e.SCENES.formwork)]);
  await e.photoPost(ann, 'The truck is back from its service. Thursday rounds are on.', [await e.scene(ann, e.SCENES.truck)]);
  await e.photoPost(or(jun), 'Saturday dispatch: three bikes, 46 drops, one flat tyre, and dal for everyone at the end.', [await e.scene(or(jun), e.SCENES.bikes), await e.scene(or(jun), e.SCENES.kitchen)]);
});

await part('messages and a group chat', async () => {
  if (maya && tomas) {
    await c.message(maya, await c.keyOf(tomas), 'Hi Tomás! Can you help with my couch on Saturday?');
    await c.answer(tomas, 'maya_k', 'Yes! I’ll bring the cargo bike trailer for the cushions.');
  }
  if (sam && jun && maya) {
    await sam.goto(`${BASE}/messages`);
    await startGroup(sam, 'Skatepark crew', ['jun_l', 'maya_k'], 'Design night is Tuesday. Bring sketches!');
  }
});

if (accounts.length >= saved.length) writeFileSync(accountsFile, JSON.stringify(accounts, null, 2));
log(failed.length ? `done; failed: ${failed.join('; ')}` : 'done; everything made');
await browser.close();
process.exit(0);
