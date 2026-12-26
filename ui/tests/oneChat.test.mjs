// A private chat that one of you deleted goes on in a new one, shown as one conversation
// (ADR 0197). Run: npm run test -w ui
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { freshNonce, isFresh, joinChats, lateMessages } from '../src/lib/domain/oneChat.ts';
import { JoinedMessages } from '../src/lib/domain/joinedMessages.ts';

const A = 'maria.direct.abcdefghijklmnopqrstuvwx';
const B = `maria.direct.${freshNonce('abcdefghijklmnopqrstuvwx')}`;
const C = `jordan.direct.${freshNonce('abcdefghijklmnopqrstuvwx')}`;
const said = (author, createdAt) => ({ author, createdAt, preview: 'x', kind: 'text' });
const chat = (id, invitedAt, more = {}) => ({
  id,
  kind: 'direct',
  creator: id.split('.')[0],
  members: ['maria', 'jordan'],
  last: null,
  unread: 0,
  invitedAt,
  member: true,
  pinned: false,
  muted: false,
  hidden: false,
  ...more,
});

test('a new chat after a deletion says so in its address, and only then', () => {
  assert.equal(isFresh(A), false);
  assert.equal(isFresh(B), true);
  assert.equal(isFresh('maria.group._abcdefghijklmnopqrstuvwx'), false);
});

test('the other person sees one conversation: the new chat, with the old one before it', () => {
  const old = chat(A, 1, { last: said('maria', 5), unread: 2, muted: true });
  const [one, ...rest] = joinChats([chat(B, 9), old], 'jordan');
  assert.equal(rest.length, 0);
  assert.equal(one.id, B, 'new messages go to the new chat');
  assert.deepEqual(
    one.earlier.map((c) => c.id),
    [A],
  );
  assert.equal(one.last.createdAt, 5, 'the list still shows the last message');
  assert.equal(one.unread, 2);
  assert.equal(one.muted, true, 'your settings go with it');
  assert.equal(one.blank, false);
});

test('whoever deleted it has nothing in the list until someone writes', () => {
  assert.equal(joinChats([chat(B, 9)], 'maria')[0].blank, true);
  assert.equal(joinChats([chat(B, 9, { last: said('jordan', 10) })], 'maria')[0].blank, false);
});

test('a hidden chat stays hidden when the other person deletes it', () => {
  const old = chat(A, 1, { last: said('maria', 5), hidden: true });
  assert.equal(joinChats([old, chat(B, 9)], 'jordan')[0].hidden, true);
  const wrote = chat(B, 9, { last: said('maria', 10) });
  assert.equal(joinChats([old, wrote], 'jordan')[0].hidden, false);
});

test('both deleting ends in the same newest chat', () => {
  assert.equal(joinChats([chat(B, 9), chat(C, 11)], 'maria')[0].id, C);
  assert.equal(joinChats([chat(C, 11), chat(B, 9)], 'jordan')[0].id, C);
});

test('groups, other people and two ordinary chats stay as they are', () => {
  const group = chat('maria.group.abcdefghijklmnopqrstuvwx', 1, { kind: 'group' });
  const other = chat('sam.direct.abcdefghijklmnopqrstuvwx', 2, { members: ['sam', 'jordan'] });
  const twice = chat('jordan.direct.abcdefghijklmnopqrstuvwx', 3);
  const all = joinChats([group, other, chat(A, 1), twice], 'jordan');
  assert.equal(all.length, 4);
});

test('what you wrote in the old chat after they deleted it is late', () => {
  const head = joinChats([chat(A, 1), chat(B, 9)], 'jordan')[0];
  const mine = (id, createdAt, more = {}) => ({
    id,
    author: 'jordan',
    createdAt,
    kind: 'text',
    ...more,
  });
  const all = [mine('before', 5), mine('after', 10), mine('theirs', 11, { author: 'maria' })];
  assert.deepEqual(
    lateMessages(head, all, null, 'jordan').map((m) => m.id),
    ['after'],
  );
  assert.deepEqual(lateMessages(head, all, 10, 'jordan'), [], 'they had read it');
  const byMe = joinChats([chat(A, 1), chat(C, 9)], 'jordan')[0];
  assert.deepEqual(lateMessages(byMe, all, null, 'jordan'), [], 'only when they deleted it');
});

/** Chats of `sizes` messages, read 200 at a time, as the zome does. */
function joined(sizes, by = 'maria', me = 'jordan') {
  const chats = sizes.map((n, c) =>
    Array.from({ length: n }, (_, i) => ({
      id: `${c}-${i}`,
      author: 'maria',
      createdAt: c * 1e6 + i,
    })),
  );
  const parts = sizes.map((_, c) => ({ seed: `s${c}`, freshBy: c ? by : null, at: c * 1e6 }));
  const read = {
    list: async (seed) => chats[Number(seed[1])].slice(-200),
    older: async (seed, before) => {
      const all = chats[Number(seed[1])];
      const end = before ? all.findIndex((m) => m.id === before.id) : all.length;
      const messages = all.slice(Math.max(0, end - 200), end);
      const first = messages[0];
      return {
        messages,
        next: end - 200 > 0 ? { id: first.id, at: first.createdAt } : null,
        missing: 0,
      };
    },
  };
  return new JoinedMessages(parts, me, 'maria', read);
}

test('short chats show whole, with a line where it was deleted', async () => {
  const all = joined([2, 1]);
  const shown = await all.list();
  assert.deepEqual(
    shown.map((m) => m.id),
    ['0-0', '0-1', 'deleted-1', '1-0'],
  );
  assert.equal(shown[2].kind, 'deleted');
  assert.equal(shown[0].earlier, 's0', 'the old ones can’t be answered');
  assert.equal(shown[3].earlier, undefined);
  assert.equal(all.seedOf('0-1'), 's0');
  assert.equal(all.seedOf('1-0'), 's1');
});

test('whoever deleted it sees the line with nothing above', async () => {
  const mine = new JoinedMessages([{ seed: 's1', freshBy: 'maria', at: 1 }], 'maria', 'jordan', {
    list: async () => [],
    older: async () => ({ messages: [], next: null, missing: 0 }),
  });
  assert.deepEqual(
    (await mine.list()).map((m) => [m.kind, m.author, m.body]),
    [['deleted', 'maria', 'jordan']],
  );
});

test('scrolling back goes from one chat into the one before, missing none', async () => {
  const all = joined([450, 330]);
  let shown = await all.list();
  assert.equal(shown.length, 200);
  let next = { id: shown[0].id, at: shown[0].createdAt };
  for (let i = 0; next && i < 9; i++) {
    const page = await all.older(next);
    shown = [...page.messages, ...shown];
    next = page.next;
  }
  assert.equal(shown.length, 450 + 1 + 330);
  assert.equal(new Set(shown.map((m) => m.id)).size, shown.length);
  assert.equal(shown[450].kind, 'deleted');
});
