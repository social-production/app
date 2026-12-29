// Pages that show what has come instead of waiting for the slowest read (owner, 29 Dec 2026: "the
// app is very slow overall"): a post before its comments, chats before a sleeping one, and
// both again from what this device last read. The services are stood in for.
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { fake } from './load.mjs';

const net = (globalThis.net = { comments: null, project: null, chats: {}, moderation: null, names: {} });
const kept = new Map();
globalThis.localStorage = {
  get length() { return kept.size; },
  key: (i) => [...kept.keys()][i] ?? null,
  getItem: (key) => kept.get(key) ?? null,
  setItem: (key, value) => void kept.set(key, value),
  removeItem: (key) => void kept.delete(key),
};
const never = new Promise(() => {});
const N = 'const net = globalThis.net;';
const none = 'async () => undefined';

fake('#lib/holo/index.ts', `export const rememberedAccount = () => 'me'; export class GatewayError extends Error {}`);
fake('#lib/services/account.ts', `export const rememberedAccount = () => 'me';`);
fake('#lib/services/errors.ts', 'export const explain = (e) => String(e);');
fake('#lib/services/priority.ts', 'export const pageFirst = (id, task) => task();');
fake('#lib/services/moderation.ts', `${N} export const getModeration = async () => net.moderation; export const getMessageModeration = async () => ({});`);
fake('#lib/services/people.ts', `export const myAgent = async () => 'me'; export const namesOf = async (all) => Object.fromEntries(all.map((a) => [a, a.toUpperCase()]));`);
fake('#lib/services/names.ts', `${N} export const namesAsTheyCome = async (all, show) => all.forEach((a) => show(a, net.names[a] ?? a.toUpperCase()));`);
fake('#lib/services/blocks.ts', 'export const blockedSet = async () => new Set(); export const blockedSince = async () => new Map();');
fake('#lib/services/chat.ts', `export const deleteMessage = ${none}, queued = (f) => f();`);
fake('#lib/services/discussions.ts', `${N} export const addComment = ${none}, voteComment = ${none}, listComments = () => net.comments;`);
fake('#lib/services/projects.ts', `${N} export const getProject = () => net.project, setSignal = ${none};`);
fake('#lib/services/profileNotes.ts', `export const noteComment = ${none}, unnoteComment = ${none};`);
fake('#lib/services/spaceEdits.ts', `export const editComment = ${none}, spaceDeleted = async () => false, spaceVersion = async () => null;`);
fake('#lib/stores/authNotice.svelte.ts', 'export const requireViewer = () => true;');
fake(
  '#lib/services/messages.ts',
  `${N}
   export const myChats = async () => Object.keys(net.chats).map((seed) => ({ seed, at: 1 }));
   export const chatSummary = (seed) => net.chats[seed];
   export const addGroupMember = ${none}, contacts = async () => [], leaveGroup = ${none}, removeGroupMember = ${none}, renameGroup = ${none}, setChatPrefs = ${none};`,
);
fake('#lib/services/groupAdmin.ts', `export const setGroupManager = ${none}, setGroupPicture = ${none};`);
fake('#lib/services/chatList.ts', 'export const noteChats = () => {};');
fake('#lib/services/newChat.ts', `export const sendNewChat = ${none};`);
fake('#lib/services/deletedChats.ts', `export const deleteChat = ${none}, deleteLeftGroup = ${none};`);
fake('#lib/services/lateMessages.ts', `export const moveLateMessages = ${none};`);
fake('#lib/components/actions/visibilityPoll.ts', 'export const startVisibilityPoll = () => () => {};');

const { DiscussionState } = await import('#lib/features/projects/discussions/discussionState.svelte.ts');
const { InboxState } = await import('#lib/features/messages/inboxState.svelte.ts');

const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const VISIBLE = { state: 'visible', report: null };
const post = { id: 'post', creator: 'ann', charter: { title: 'Bread', mode: 'personal-post' } };
const comment = { id: 'c1', author: 'bob', body: 'Yum', createdAt: 1, voteCount: 0, activeVote: 0, replies: [] };
const chat = (id, author) => ({
  id, kind: 'direct', title: null, members: ['me', author], member: true, hidden: false, blank: false,
  pinned: false, muted: false, unread: 0, invitedAt: 1, last: { author, preview: 'hi', kind: 'text', createdAt: 2 },
});

beforeEach(() => {
  kept.clear();
  net.moderation = VISIBLE;
  net.names = {};
});

test('a post shows while its comments are still being read', async () => {
  net.project = Promise.resolve(post);
  net.comments = never;
  const page = new DiscussionState('post');
  void page.open();
  await wait(20);
  assert.equal(page.project?.charter.title, 'Bread');
  assert.equal(page.names.ann, 'ANN');
  assert.equal(page.commentsRead, false, 'the page must not say there are no comments yet');
});

test('a post seen before shows at once, a covered one never does', async () => {
  net.project = Promise.resolve(post);
  net.comments = Promise.resolve([comment, { ...comment, id: 'c2', body: 'Rude', moderation: { state: 'removed', report: null } }]);
  await new DiscussionState('post').open();
  net.project = never;
  const again = new DiscussionState('post');
  void again.open();
  assert.equal(again.project?.charter.title, 'Bread');
  assert.deepEqual(again.comments.map((c) => c.body), ['Yum', '']);

  kept.clear();
  net.project = Promise.resolve(post);
  net.moderation = { state: 'removed', report: null };
  await new DiscussionState('post').open();
  assert.equal(kept.size, 0);
});

test('a name kept with a post is still asked for again', async () => {
  net.project = Promise.resolve(post);
  net.comments = Promise.resolve([comment]);
  await new DiscussionState('post').open();

  net.names = { ann: 'Anneke', bob: 'Deleted account' };
  const again = new DiscussionState('post');
  await again.open();
  assert.deepEqual({ ...again.names }, { ann: 'Anneke', bob: 'Deleted account' });
  const kept3 = new DiscussionState('post');
  net.project = never;
  net.names = {};
  void kept3.open();
  assert.match([...kept.values()].join(), /Anneke.*Deleted account/, 'and the new one is kept');
});

test('a private space leaves nothing in the browser', async () => {
  const id = 'abc.private.xyz';
  net.project = Promise.resolve({ ...post, id });
  net.comments = Promise.resolve([comment]);
  await new DiscussionState(id).open();
  assert.equal(kept.size, 0);

  // What an earlier version of the app kept goes when the page is next opened.
  kept.set(`project-page:me:${id}`, JSON.stringify({ at: Date.now(), page: { project: post, comments: [comment], names: {} } }));
  net.project = never;
  const again = new DiscussionState(id);
  void again.open();
  assert.equal(again.project, undefined);
  assert.equal(kept.size, 0);
});

test('a chat that takes its time does not hide the others', async () => {
  let answer;
  net.chats = { a: Promise.resolve(chat('a', 'ann')), b: new Promise((done) => (answer = done)) };
  const inbox = new InboxState();
  void inbox.refresh();
  await wait(600);
  assert.deepEqual(inbox.chats.map((c) => c.id), ['a']);
  assert.equal(inbox.title(inbox.chats[0]), 'ANN');
  assert.equal(inbox.loaded, false);
  answer(chat('b', 'bob'));
  await wait(0);
  assert.equal(inbox.chats.length, 2);
});

test('the chat list opens on what was last read', async () => {
  net.chats = { a: Promise.resolve(chat('a', 'ann')) };
  await new InboxState().refresh();
  const again = new InboxState();
  assert.deepEqual(again.chats.map((c) => c.id), ['a']);
  assert.equal(again.loaded, true);
});
