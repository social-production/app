// Deleting a private chat (ADR 0197): what is asked, and what happens on yes. Run by
// ../oddities.mjs; the real thing, between two devices, is in ../delete-chat.mjs.
import assert from 'node:assert/strict';

export default (test, { show, button, calls }) => {
  const dialog = (page) => page.getByRole('alertdialog');

  test('deleting: the menu has both choices, each saying what it does', async (page) => {
    await show(page, 'chat-menu', 'one person’s');
    const items = await page.getByRole('menuitem').allInnerTexts();
    assert.deepEqual(items.slice(-2).map((i) => i.trim().split(/\n+/)), [
      ['Hide chat', 'Until someone writes'],
      ['Delete chat', 'From all your devices'],
    ]);
  });
  test('deleting asks, and says who keeps it', async (page) => {
    await show(page, 'chat-menu', 'asks: delete');
    const card = dialog(page);
    await card.getByText('from all your devices, and you can’t bring them back').waitFor();
    await card.getByText('sam keeps their copy. Files you saved stay too.').waitFor();
    assert.deepEqual(await calls(page, 'erase'), []);
    await button(card, 'Delete').click();
    assert.equal((await calls(page, 'erase')).length, 1);
  });
  test('deleting says how many messages would never arrive', async (page) => {
    await show(page, 'chat-menu', 'asks: delete, unsent');
    await dialog(page).getByText('2 messages may not have reached sam yet. If you delete now, they may never arrive.').waitFor();
    await button(dialog(page), 'Keep').click();
    assert.deepEqual(await calls(page, 'erase'), []);
  });
  test('deleting waits while a request in the chat is open', async (page) => {
    await show(page, 'chat-menu', 'asks: delete, open request');
    await dialog(page).getByText('A request in this chat still waits for an answer.').waitFor();
    assert.equal(await button(dialog(page), 'Delete').isDisabled(), true);
  });
  test('leaving a group can delete its messages too, only when ticked', async (page) => {
    await show(page, 'chat-menu', 'asks: leave');
    await dialog(page).getByText('Someone in the group can add you back.').waitFor();
    await dialog(page).getByRole('checkbox', { name: /Also delete its messages/ }).check();
    assert.equal(await dialog(page).getByText('can add you back').count(), 0);
    await button(dialog(page), 'Leave').click();
    assert.deepEqual(await calls(page, 'leave'), [['g1', true]]);
  });
};
