// Shared step: the two dev founders make a collective service that takes requests, switched on by
// its operations plan (ADR 0059 stage A). Used by service-requests.mjs and sign-in-prompt.mjs.
import { BASE, addPlan, continueSteps, log, reviewPlan } from './lib.mjs';
import { advanceTo, until } from './event-flow.mjs';

/** Returns its URL; `shot` runs on the plan's question about requests. */
export async function makeService(ann, bob, { title, planTitle }, shot = async () => {}) {
  await ann.goto(`${BASE}/create/project`);
  await ann.getByLabel(/^Title/).first().fill(title);
  await ann.getByLabel('What do you propose?').fill('We fix bikes on weekends.');
  await continueSteps(ann, 3);
  await ann.getByRole('button', { name: 'Publish proposal' }).click();
  await ann.getByRole('heading', { name: title }).waitFor({ timeout: 120_000 });
  const projectUrl = ann.url().split('?')[0];
  await ann.getByRole('button', { name: /^Support/ }).click();
  await bob.goto(projectUrl);
  await bob.getByRole('heading', { name: title }).waitFor({ timeout: 120_000 });
  await bob.getByRole('button', { name: /^Join / }).click();
  await bob.getByRole('button', { name: '2 members' }).waitFor({ timeout: 60_000 });
  await bob.getByRole('button', { name: /^Support/ }).click();
  await until(ann, () => ann.getByRole('button', { name: '2 members' }), 'the second member');
  await advanceTo(ann, bob, 'Plan');
  log('the founders moved the proposal to its Plan phase');

  await ann.reload();
  await ann.getByRole('tab', { name: /^(Take part|Participation)$/ }).click();
  await addPlan(ann, 'Operations plan');
  const wizard = ann.getByRole('dialog', { name: 'Operations plan' });
  const nextPlan = () => wizard.getByRole('button', { name: 'Next', exact: true }).click();
  await wizard.getByLabel(/^Title/).first().fill(planTitle);
  await wizard.getByLabel(/^Description/).first().fill('Open the shed on weekends.');
  await nextPlan(); // → plan type
  await nextPlan(); // → location
  await wizard.getByRole('textbox', { name: 'Place' }).fill('The shed');
  await nextPlan(); // → requests
  await wizard.getByText('Will this service take requests?').waitFor();
  const choice = wizard.getByRole('radiogroup', { name: 'Requests' }).getByRole('radio').nth(1);
  await choice.click();
  const mode = (await choice.locator('b').innerText()).trim();
  await shot();
  await nextPlan();
  await wizard.getByLabel('Support it answers').fill('Neighbours keep asking.');
  await nextPlan();
  await wizard.getByPlaceholder('Harvest Friday').fill('Open the shed');
  await wizard.getByPlaceholder('What happens in this stage?').fill('Unlock and set out tools.');
  await nextPlan();
  await wizard.getByRole('button', { name: 'Propose plan' }).click();
  await ann.locator('.plan-card', { hasText: planTitle }).waitFor({ timeout: 60_000 });
  log(`ann filed an operations plan that takes requests (${mode})`);

  /** Rate every criterion "Support" and vote Yes; waits for `yes` votes on the card. */
  async function assessPlan(page, yes) {
    await page.getByRole('tab', { name: /^(Take part|Participation)$/ }).click();
    await page.locator('.plan-card', { hasText: planTitle }).click();
    await reviewPlan(page);
    await page.locator('.plan-card', { hasText: `${yes} yes` }).waitFor({ timeout: 120_000 });
    await page.keyboard.press('Escape');
  }
  await assessPlan(ann, 1);
  await until(bob, () => bob.locator('.plan-card', { hasText: planTitle }), 'the plan');
  await assessPlan(bob, 2);
  await until(bob, () => bob.locator('.plan-card.leading', { hasText: planTitle }), 'the plan to lead');
  await advanceTo(ann, bob, 'Activity');
  log('the plan made it a collective service as it reached Activity');
  return projectUrl;
}
