// Pages that show in one go (owner, 29 Dec 2026: "the whole page should load before anything
// displays"): a post with its comments and everybody's name, the chats with theirs. The services
// are stood in for.
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { fake } from './load.mjs';

const net = (globalThis.net = { nameWait: null, comments: null, project: null, chats: {}, moderation: null, names: {}, listed: [] });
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
fake('#lib/stores/pageGate.svelte.ts', 'export const pageGate = { closed: false, whenWhole: (task) => (task(), () => {}) };');
fake('#lib/services/errors.ts', 'export const explain = (e) => String(e);');
fake('#lib/services/priority.ts', 'export const pageFirst = (id, task) => task(), untilRead = (task) => task(), pageLists = () => {};');
fake('#lib/services/moderation.ts', `${N} export const getModeration = async () => net.moderation; export const getMessageModeration = async () => ({});`);
fake('#lib/services/people.ts', `export const myAgent = async () => 'me'; export const namesOf = async (all) => Object.fromEntries(all.map((a) => [a, a.toUpperCase()]));`);
fake('#lib/services/names.ts', `${N} export const namesFor = async (all, show) => { await net.nameWait; all.forEach((a) => show(a, net.names[a] ?? a.toUpperCase())); };`);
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
   export const listChatMessages = async (seed) => (net.listed.push(seed), []);
   export const addGroupMember = ${none}, contacts = async () => ((net.readAll = true), net.people), leaveGroup = ${none}, removeGroupMember = ${none}, renameGroup = ${none}, setChatPrefs = ${none};`,
);
fake('#lib/services/groupAdmin.ts', `export const setGroupManager = ${none}, setGroupPicture = ${none};`);
fake('#lib/services/chatList.ts', 'export const noteChats = () => {};');
fake('#lib/services/notices.ts', `${N} export const onNotice = (hear) => ((net.hear = hear), () => (net.hear = null));`);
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
  net.nameWait = null;
});

test('a post shows with its comments and their names, not before', async () => {
  let comments, names;
  net.project = Promise.resolve(post);
  net.comments = new Promise((done) => (comments = done));
  net.nameWait = new Promise((done) => (names = done));
  const page = new DiscussionState('post');
  void page.open();
  await wait(20);
  assert.equal(page.project, undefined);
  comments([comment]);
  await wait(20);
  assert.equal(page.project, undefined, 'nothing while a name is missing');
  names();
  await wait(20);
  assert.equal(page.project?.charter.title, 'Bread');
  assert.deepEqual([page.names.ann, page.names.bob, page.commentsRead], ['ANN', 'BOB', true]);
  assert.equal(kept.size, 0, 'this page writes nothing in the browser by itself');
});

test('the chats show together, with their names', async () => {
  let answer, names;
  net.chats = { a: Promise.resolve(chat('a', 'ann')), b: new Promise((done) => (answer = done)) };
  net.nameWait = new Promise((done) => (names = done));
  const inbox = new InboxState();
  void inbox.refresh();
  await wait(600);
  assert.deepEqual([inbox.chats.length, inbox.loaded], [0, false]);
  answer(chat('b', 'bob'));
  await wait(20);
  assert.equal(inbox.chats.length, 0, 'nothing while a name is missing');
  names();
  await wait(20);
  assert.deepEqual([inbox.chats.length, inbox.loaded, inbox.title(inbox.chats[0])], [2, true, 'ANN']);
});

test('the chat list opens on what was last read', async () => {
  net.chats = { a: Promise.resolve(chat('a', 'ann')) };
  await new InboxState().refresh();
  const again = new InboxState();
  assert.deepEqual(again.chats.map((c) => c.id), ['a']);
  assert.equal(again.loaded, true);
});

test('the chat a page opens on asks for its messages beside its summary, and no other chat does', async () => {
  let summary;
  net.listed = [];
  net.chats = { one: new Promise((done) => (summary = done)), two: chat('two', 'cat') };
  const inbox = new InboxState();
  const opening = inbox.refresh('one');
  await wait(5);
  assert.deepEqual(net.listed, ['one'], 'asked before the summary is here');
  summary(chat('one', 'bob'));
  await opening;
  await inbox.refresh();
  assert.deepEqual(net.listed, ['one']);
});

test('told of a message, the open list looks at once, and again in case the notice came first', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const settle = () => new Promise((done) => setImmediate(done));
  net.chats = { a: Promise.resolve(chat('a', 'ann')) };
  const inbox = new InboxState();
  inbox.start();
  await settle();
  assert.deepEqual(inbox.chats.map((c) => c.id), ['a']);
  net.hear({ kind: 'vote', link: '/projects/x' });
  net.hear({ kind: 'message', link: '/messages?conversation=b' });
  await settle();
  assert.equal(inbox.chats.length, 1, 'the chat itself is not here yet');
  net.chats.b = Promise.resolve(chat('b', 'bob'));
  t.mock.timers.tick(2_500);
  await settle();
  assert.equal(inbox.chats.length, 2);
  inbox.dispose();
  assert.equal(net.hear, null);
});

test('somebody who joined since is found under New message', async (t) => {
  t.mock.timers.enable({ apis: ['Date'] });
  const inbox = new InboxState();
  net.people = [{ agent: 'ann', name: 'ann' }];
  assert.equal((await inbox.search('bob')).length, 0);
  net.people = [...net.people, { agent: 'bob', name: 'bob' }];
  t.mock.timers.tick(30_001);
  assert.equal((await inbox.search('bob')).length, 1);
});

test('a chat with somebody new reads that person, not everybody', async () => {
  net.readAll = false;
  assert.deepEqual(await new InboxState().person('bob'), { agent: 'bob', name: 'BOB' });
  assert.equal(net.readAll, false);
});
