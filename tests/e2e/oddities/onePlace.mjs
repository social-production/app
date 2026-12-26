// Points 15 and 16 of #636: follow requests are answered in Notifications and on your profile, and
// finding channels from an empty Home happens in Discover. Run by ../oddities.mjs.
import assert from 'node:assert/strict';

export default (test, { show, button, calls }) => {
  test('15 Settings says who waits and links to where you answer', async (page) => {
    await show(page, 'follow-settings', 'two waiting');
    const section = page.locator('#settings-follow-requests');
    await section.getByText('2 people want to follow you.').waitFor({ timeout: 2000 });
    assert.equal(await section.getByRole('button').count(), 0, 'nothing is answered here');
    const links = await section.getByRole('link').evaluateAll((all) => all.map((a) => a.getAttribute('href')));
    assert.deepEqual(links, ['/notifications', '/profile']);
  });
  test('15 without requests Settings says nothing about them', async (page) => {
    await show(page, 'follow-settings', 'none');
    await page.getByRole('switch', { name: 'Require approval to follow you' }).waitFor();
    assert.equal(await page.locator('#settings-follow-requests').count(), 0);
  });
  test('15 a request you have read can still be answered in Notifications', async (page) => {
    await show(page, 'notifications', 'a read request');
    const card = page.locator('.notification-card', { hasText: 'leila' });
    await card.getByText('requested to follow you.').waitFor();
    await button(card, 'Accept', false).click({ timeout: 2000 });
    await card.getByText('started following you.').waitFor({ timeout: 2000 });
    assert.equal(await button(card, 'Accept', false).count(), 0, 'it is answered once');
    assert.deepEqual(await calls(page, 'decideFollow'), [['leila', true]]);
  });
  test('15 a declined request leaves Notifications', async (page) => {
    await show(page, 'notifications', 'a read request');
    const card = page.locator('.notification-card', { hasText: 'leila' });
    await button(card, 'Decline', false).click({ timeout: 2000 });
    await card.waitFor({ state: 'detached', timeout: 2000 });
    assert.deepEqual(await calls(page, 'decideFollow'), [['leila', false]]);
  });

  test('16 Find channels on an empty Home opens Discover', async (page) => {
    await show(page, 'home-empty', 'home');
    await page.evaluate(() => addEventListener('sp:discover', () => window.calls.push(['discover'])));
    assert.equal(await page.getByRole('link', { name: 'Find channels' }).count(), 0, 'it doesn’t go to Search');
    await button(page, 'Find channels').click();
    assert.equal((await calls(page, 'discover')).length, 1);
  });
};
