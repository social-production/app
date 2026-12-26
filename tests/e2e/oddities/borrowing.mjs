// Point 13 of #636: one form for borrowing, opened from an item and from a project, and it can do
// everything the project's own form could. Run by ../oddities.mjs.
import assert from 'node:assert/strict';

const fromProject = async ({ page, show, button }) => {
  await show(page, 'commons-tab', 'any other project, borrowing');
  await button(page, 'Borrow').click();
  return page.getByRole('dialog', { name: 'Borrow from the commons' });
};

export default (test, { show, button, calls }) => {
  const open = (page) => fromProject({ page, show, button });
  const send = (sheet) => sheet.locator('.sheet-submit');
  const agree = (sheet) => sheet.getByRole('checkbox', { name: /borrowing waiver/ }).check();

  test('13 the project’s Borrow button opens the one borrowing form', async (page) => {
    const sheet = await open(page);
    await sheet.getByText('For Community kitchen. Your members and the group that keeps it both vote.').waitFor();
    assert.equal(await sheet.getByRole('radiogroup', { name: 'Who is it for?' }).count(), 0, 'it is for this project');
    await sheet.getByRole('textbox', { name: 'What do you need?' }).or(sheet.getByRole('searchbox', { name: 'What do you need?' })).fill('drill');
    await sheet.locator('.as-pick-row', { hasText: 'Cordless drill' }).click();
    await sheet.getByLabel('How many Cordless drill').fill('2');
    await sheet.getByLabel('What it’s for (optional)').fill('Shelves');
    await agree(sheet);
    await send(sheet).click();
    await page.getByRole('dialog', { name: 'Asked for Cordless drill' }).waitFor();
    const [asked] = await calls(page, 'requestAsset');
    const { space, spaceSeed, spaceName, manager, asset, count, useUp, note, getting } = asked[0];
    assert.deepEqual(
      { space, spaceSeed, spaceName, manager, asset, count, useUp, note, getting },
      { space: 'p1', spaceSeed: 's1', spaceName: 'Community kitchen', manager: 'm1', asset: 'a1', count: 2, useUp: false, note: 'Shelves', getting: 'Collect' },
    );
  });

  test('13 for a project: several things at once, from one group, used up', async (page) => {
    const sheet = await open(page);
    await sheet.getByRole('radio', { name: 'Browse a group' }).click();
    await sheet.getByRole('checkbox', { name: /Cordless drill/ }).check();
    await sheet.getByRole('checkbox', { name: /Flour/ }).check();
    await sheet.getByLabel('How many Flour').fill('5');
    await sheet.getByRole('radio', { name: 'Used up' }).click();
    await agree(sheet);
    await send(sheet).click();
    await page.getByRole('dialog', { name: 'Asked for 2 items' }).waitFor();
    const asked = (await calls(page, 'requestAsset')).map(([r]) => [r.asset, r.count, r.useUp, r.until]);
    assert.deepEqual(asked, [['a1', 1, true, null], ['a2', 5, true, null]]);
  });

  test('13 for a project: a fund for the delivery goes on to Start a fund', async (page) => {
    const sheet = await open(page);
    await sheet.locator('.as-pick-row', { hasText: 'Cordless drill' }).click();
    await sheet.getByRole('radiogroup', { name: 'Getting it there' }).getByRole('radio').nth(2).click();
    await agree(sheet);
    await send(sheet).click();
    const fund = page.getByRole('dialog', { name: 'Start a fund' });
    await fund.waitFor();
    assert.equal(await page.getByRole('dialog').count(), 1, 'the borrowing form is closed');
    assert.equal(await fund.locator('.as-field input').first().inputValue(), 'Delivery of Cordless drill');
  });

  test('13 the form opens while the app is still connecting', async (page) => {
    await show(page, 'commons-tab', 'any other project, still connecting');
    await button(page, 'Borrow').click();
    await page.getByRole('dialog', { name: 'Borrow from the commons' }).waitFor({ timeout: 2000 });
  });

  test('13 an organizer-run event says who approves', async (page) => {
    await show(page, 'borrow', 'an organizer’s event');
    await page.getByText('For Harvest dinner. As an organizer you approve it here; the group that keeps it votes.').waitFor({ timeout: 2000 });
  });
};
