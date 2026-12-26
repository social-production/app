// A message hidden after child abuse reports (ADR 0184) stays hidden in the chat before a deleted
// one's successor (ADR 0197), and isn't in a saved copy (ADR 0169).
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { fake } from './load.mjs';

const reported = { old1: 'r1', new1: 'r2' };
const voted = [];
globalThis.hidden = {
  read: async (seed, ids) => {
    assert.ok(ids.every((id) => id.startsWith(seed.split('.')[2].replace('_', ''))), 'each chat is asked about its own');
    return Object.fromEntries(
      ids.filter((id) => reported[id]).map((id) => [
        id,
        { state: 'hidden', report: { id: reported[id], reason: 'child-abuse', resolution: 'open' } },
      ]),
    );
  },
  vote: async (seed, report, yes) => void voted.push([seed, report, yes]),
  list: async (seed) =>
    ['1', '2'].map((n) => ({ id: seed.split('.')[2].replace('_', '') + n, author: 'x', body: n, replyTo: null, createdAt: 1 })),
};
fake('#lib/services/chatReports.ts', `export const chatModeration = globalThis.hidden.read;
  export const voteOnChatReport = globalThis.hidden.vote;`);
fake('#lib/services/messages.ts', `export const listChatMessages = globalThis.hidden.list;
  export const deleteChatMessage = async () => {}; export const markChatRead = async () => {};`);
fake('#lib/services/olderMessages.ts', `export const olderChatMessages = async () => ({ messages: [], next: null, missing: 0 });`);
fake('#lib/services/attachments.ts', `export const attachmentBlob = async () => null;`);
fake('#lib/services/priority.ts', `export const chatFirst = (_, f) => f;`);

const { joinedChat } = await import('../../ui/src/lib/features/messages/joinedChat.ts');
const { isCovered, withoutCovered } = await import('../../ui/src/lib/domain/moderation.ts');

const old = { id: 'ann.direct.old', invitedAt: 1, unread: 0, members: ['ann', 'bob'], creator: 'ann' };
const chat = { ...old, id: 'ann.direct._new', invitedAt: 2, earlier: [old] };

test('a hidden message in the chat before stays hidden, and a vote on it goes there', async () => {
  const joined = joinedChat(chat, 'bob');
  const shown = await joined.list();
  const ids = shown.filter((m) => m.kind !== 'deleted').map((m) => m.id);
  assert.deepEqual(ids, ['old1', 'old2', 'new1', 'new2']);
  const byId = await joined.reports.read(ids);
  assert.deepEqual(ids.filter((id) => isCovered(byId[id])), ['old1', 'new1']);
  await joined.reports.vote('r1', false);
  await joined.reports.vote('r2', true);
  assert.deepEqual(voted, [['ann.direct.old', 'r1', false], ['ann.direct._new', 'r2', true]]);
});

test('a saved copy says that it was hidden, without its words, files or a quote of it', () => {
  const byId = { a: { state: 'hidden', report: { id: 'r', reason: 'child-abuse', resolution: 'open' } } };
  const line = (id, more = {}) => ({ id, body: `words of ${id}`, replyTo: null, attachments: [{ name: 'p' }], ...more });
  const kept = withoutCovered(
    [line('a'), line('b', { replyTo: { id: 'a', preview: 'words of a' } }), line('c', { moderation: { state: 'removed', report: null } }), line('d')],
    byId,
    { covered: 'hidden', removed: 'removed' },
  );
  assert.deepEqual(kept.map((m) => m.body), ['hidden', 'words of b', 'removed', 'words of d']);
  assert.deepEqual(kept.map((m) => m.attachments.length), [0, 1, 0, 1]);
  assert.ok(!JSON.stringify(kept).includes('words of a'));
});
