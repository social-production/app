// M6 phase 3: web's LocationPicker in the create flow (ADR 0080). A new person creates a
// project at a searched place (the gateway's /locations/search, ADR 0079, backed by Nominatim):
// the suggestion list opens, picking one fills the field and the Overview, and the charter the
// UI sends carries the place (its geocoder id and coordinates); the edit sheet opens on it and
// proposes another. A typed name without a pick
// stays the label (as on web, typing already sets it, so web's "Use “…”" button stays hidden).
//   node tests/e2e/places.mjs http://localhost:4174 [screenshot dir]
import assert from 'node:assert/strict';

import { BASE, browser, device, errors, log, signUp, tagTestChannel } from './lib.mjs';

const out = process.argv[3] ?? 'screens';
const stamp = Date.now().toString(36).slice(-4);
const title = `Tool library ${stamp}`;

const page = await device({ viewport: { width: 390, height: 844 } });
// Zome calls go through the gateway's /ws proxy; their payloads ride as raw msgpack bytes.
const sent = [];
page.on('websocket', (ws) => ws.on('framesent', (f) => sent.push(Buffer.from(f.payload))));
await signUp(page, `places${stamp}`);
const next = () => page.getByRole('button', { name: 'Next', exact: true }).click();

await page.getByRole('button', { name: 'Create', exact: true }).click();
await page.getByRole('menuitem', { name: /Proposal/ }).click();
await page.getByLabel('Title').fill(title);
await page.getByLabel('What do you propose?').fill('Lend drills and ladders.');
await next(); // → Tags
await tagTestChannel(page);
await next(); // → Location
await page.getByRole('radio', { name: 'In person' }).check();

const field = page.getByRole('textbox', { name: 'Place' });
// Typing looks nothing up; the magnifier does, once (ADR 0185).
const lookups = [];
page.on('request', (r) => r.url().includes('/locations/') && lookups.push(r.url()));
await field.pressSequentially('Fitzroy Melbourne', { delay: 40 });
await page.waitForTimeout(1500);
assert.deepEqual(lookups, [], 'typing alone asks nobody');
await page.locator('.location-picker').getByRole('button', { name: 'Search', exact: true }).click();
const suggestion = page.locator('.location-picker .suggestions button').first();
await suggestion.waitFor({ timeout: 30_000 });
await page.screenshot({ path: `${out}/places-suggestions.png` });
const label = (await suggestion.innerText()).trim();
await suggestion.click();
assert.equal(await field.inputValue(), label.slice(0, 160).trim());
log('picked', label);

await next(); // → Overview
await page.locator('.overview-row', { hasText: 'Place' }).getByText(label.slice(0, 40)).waitFor();
await page.getByRole('button', { name: 'Publish proposal' }).click();
await page.getByRole('heading', { name: title }).waitFor({ timeout: 120_000 });

const charter = sent.find((b) => b.includes(title) && b.includes('provider_id'));
assert.ok(charter, 'the create call carries a place with its geocoder id');
assert.ok(charter.includes('exact'), 'a public project keeps the exact spot');
log('the project was saved with its place');

// web's ProposeEditSheet: the picker opens on the saved place; picking another proposes it.
await page.getByRole('button', { name: 'More actions' }).click();
await page.getByRole('menuitem', { name: 'Edit' }).click();
const sheet = page.locator('.create-sheet');
const editField = sheet.getByRole('textbox', { name: 'Place' });
assert.equal(await editField.inputValue(), label.slice(0, 160).trim());
const before = sent.length;
assert.equal(lookups.length, 1, 'one search, one request');
await editField.fill('Carlton Melbourne');
await editField.press('Enter');
const nearby = sheet.locator('.location-picker .suggestions button').first();
await nearby.waitFor({ timeout: 30_000 });
await page.screenshot({ path: `${out}/places-edit.png` });
const moved = (await nearby.innerText()).trim();
await nearby.click();
assert.equal(await editField.inputValue(), moved.slice(0, 160).trim());
await sheet.getByRole('button', { name: 'Propose Edit' }).click();
await sheet.waitFor({ state: 'hidden', timeout: 60_000 });
const edit = sent.slice(before).find((b) => b.includes('Carlton') && b.includes('provider_id'));
assert.ok(edit, 'the edit carries the new place');
log('an edit proposed the new place', moved);

// A typed-only name has no place, as on web.
await page.goto(BASE);
await page.getByRole('button', { name: 'Create', exact: true }).click();
await page.getByRole('menuitem', { name: /Proposal/ }).click();
await page.getByLabel('Title').fill(`${title} two`);
await page.getByLabel('What do you propose?').fill('A second shed.');
await next(); // → Tags
await tagTestChannel(page);
await next(); // → Location
await page.getByRole('radio', { name: 'In person' }).check();
await field.fill('Behind the hall');
await next(); // → Overview
await page.locator('.overview-row', { hasText: 'Behind the hall' }).waitFor();
log('a typed place name is kept as typed');

assert.deepEqual(errors, []);
await browser.close();
log('places ok');
