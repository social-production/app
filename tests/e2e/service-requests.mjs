// Requests switched on by the plan (ADR 0059 stage A) end to end at phone width. Personal
// services can no longer be created, so a service's requests start from its operations plan:
// the two founders propose a bike co-op, file an operations plan that answers "Will this
// service take requests?" with a mode, approve it and move on to Activity. With no settings
// vote, Cleo (not a member) finds + New request, sends a request and sees it Pending on the
// Requests tab. collective-requests.mjs covers the vote that switches requests on later and
// a member planning a request into an activity.
//   node tests/e2e/service-requests.mjs http://localhost:4174 [screens dir]
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';

import { BASE, browser, device, errors, log, signUp } from './lib.mjs';
import { signInFounders } from './event-flow.mjs';
import { makeService } from './serviceFlow.mjs';

const out = process.argv[3] ?? 'screens';
mkdirSync(out, { recursive: true });
const phone = { width: 390, height: 844 };
const stamp = Date.now().toString(36).slice(-5);
const title = `Bike repairs ${stamp}`;
const planTitle = `Weekend repairs ${stamp}`;
const ask = `Fix my flat ${stamp}`;

const { ann, bob } = await signInFounders(phone);
const projectUrl = await makeService(ann, bob, { title, planTitle }, () =>
  ann.screenshot({ path: `${out}/phone390-plan-requests.png` }),
);

// No settings vote: the plan switched requests on.
const cleo = await device({ viewport: phone });
await signUp(cleo, `cleo${stamp}`);
const request = cleo.getByRole('button', { name: 'New request', exact: true });
for (let i = 0; i < 20; i++) {
  await cleo.goto(projectUrl);
  await cleo.getByRole('heading', { name: title }).waitFor({ timeout: 120_000 });
  await cleo.getByRole('tab', { name: /^(Take part|Participation)$/ }).click();
  if (await request.waitFor({ timeout: 10_000 }).then(() => true, () => false)) break;
  if (i === 19) throw new Error('no "New request" button: the plan did not switch requests on');
}
await request.click();
const composer = cleo.getByRole('dialog');
await composer.getByPlaceholder('Request title').fill(ask);
await composer.locator('textarea').first().fill('The back tyre keeps going flat.');
await composer.getByRole('button', { name: 'Request', exact: true }).click();
await cleo.getByRole('radio', { name: /^Requests/, checked: true }).waitFor({ timeout: 120_000 });
const mine = cleo.locator('.request-card-shell', { hasText: ask });
await mine.getByText('Pending', { exact: true }).waitFor({ timeout: 60_000 });
await cleo.screenshot({ path: `${out}/phone390-your-requests.png` });
log('cleo, not a member, sent a request with no settings vote; it reads Pending');

assert.deepEqual(errors, [], `page errors: ${errors.join('\n')}`);
await browser.close();
log('service requests ok');
