// Your own message never shows as somebody else's while the app finds out who you are, so its menu has
// Delete; and not finding out at once is made up for with the next refresh.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import './load.mjs';

const { ChatState } = await import('../../ui/src/lib/components/chat/chatState.svelte.ts');
const { BubbleMenuState } = await import('../../ui/src/lib/components/chat/bubbleMenuState.svelte.ts');

globalThis.document ??= { hidden: false, visibilityState: 'visible', addEventListener() {}, removeEventListener() {} };
globalThis.window ??= globalThis;
const mine = { id: 'm1', author: 'ann', body: 'Hello', replyTo: null, createdAt: 1000 };

function chat(viewer) {
  return new ChatState(
    { list: async () => [mine], names: async () => ({}), viewer, explain: String, post: async () => {}, remove: async () => {} },
    {},
  );
}

test('a chat shows once the app knows which messages are yours', async () => {
  let know;
  const state = chat(() => new Promise((done) => (know = done)));
  state.start(() => true);
  await new Promise((r) => setTimeout(r, 5));
  assert.equal(state.loaded, false, 'your own message never shows as somebody else’s first');
  know({ agent: 'ann', name: 'Ann', paused: false });
  await new Promise((r) => setTimeout(r, 5));
  assert.equal(state.loaded, true);
  const menu = new BubbleMenuState(() => state.lines);
  menu.open = { message: state.lines[0], x: 0, y: 0 };
  assert.equal(menu.message.own, true);
  state.dispose();
});

test('who you are is asked again when it could not be found out', async () => {
  let asked = 0;
  const state = chat(async () => {
    if (++asked === 1) throw new Error('busy');
    return { agent: 'ann', name: 'Ann', paused: false };
  });
  state.start(() => true);
  await new Promise((r) => setTimeout(r, 5));
  assert.equal(state.lines[0].own, false);
  await state.refresh();
  await new Promise((r) => setTimeout(r, 5));
  assert.equal(state.lines[0].own, true);
  assert.equal(asked, 2);
  state.dispose();
});
