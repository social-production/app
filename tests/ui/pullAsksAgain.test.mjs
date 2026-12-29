// Pulling a page down asks everything it showed again (ADR 0206): never the answers the device kept
// for its next opening, and when one doesn't come the page keeps what it has.
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { fake } from './load.mjs';

const net = (globalThis.pullNet = { said: {}, asked: [], fails: '' });
fake('#lib/holo/connection.ts', `
  const net = globalThis.pullNet;
  export const isGuest = () => false;
  export const callZome = async () => undefined;
  export const callCell = async (cell, zome, fn) => {
    net.asked.push(fn);
    if (net.fails === fn) throw new Error('no answer');
    return net.said[fn];
  };`);

const { callCell } = await import('#lib/holo/calls.ts');
const { askPageAgain, startPage } = await import('#lib/holo/pageReads.ts');
const { forgetEveryAnswer } = await import('#lib/holo/keptAnswers.ts');

const cell = [new Uint8Array([1]), new Uint8Array([2])];
const read = (fn) => callCell(cell, 'project', fn, null);

/** The page has opened with "old" for each of these. */
async function opened(...fns) {
  for (const fn of fns) net.said[fn] = 'old';
  const page = startPage(() => {});
  await Promise.all(fns.map((fn) => read(fn).catch(() => undefined)));
  page.shown();
  net.asked = [];
  return page;
}

beforeEach(async () => {
  await forgetEveryAnswer();
  Object.assign(net, { said: {}, asked: [], fails: '' });
});

test('what somebody else changed comes with the pull, in one go', async () => {
  await opened('get_project', 'list_messages');
  net.said = { get_project: 'new', list_messages: 'new' };
  assert.equal(await askPageAgain(), true);
  assert.deepEqual(net.asked.sort(), ['get_project', 'list_messages']);
  // The page looks: everything is here already, and new.
  assert.deepEqual(await Promise.all([read('get_project'), read('list_messages')]), ['new', 'new']);
  assert.equal(net.asked.length, 2, 'not asked a third time');
});

test('also right after the page checked its kept answers', async () => {
  await opened('get_project');
  const again = startPage(() => {});
  assert.equal(await read('get_project'), 'old');
  again.shown();
  await again.check();
  net.said.get_project = 'new';
  await askPageAgain();
  assert.equal(await read('get_project'), 'new');
});

test('an answer that does not come fails the pull', async () => {
  await opened('get_project', 'list_messages');
  net.fails = 'list_messages';
  await assert.rejects(askPageAgain(), /no answer/);
});

test('a question that never had an answer does not', async () => {
  net.fails = 'get_listing';
  await opened('get_project', 'get_listing');
  assert.equal(await askPageAgain(), true);
  assert.deepEqual(net.asked, ['get_project']);
});

test('somebody who went to another page meanwhile sees nothing of it', async () => {
  await opened('get_project');
  const pulled = askPageAgain();
  startPage(() => {});
  assert.equal(await pulled, false);
});

test('what a tab asked for is asked again too', async () => {
  await opened('get_project');
  const tab = startPage(() => {}, true);
  net.said.list_links = 'old';
  await read('list_links');
  tab.shown();
  net.asked = [];
  await askPageAgain();
  assert.deepEqual(net.asked.sort(), ['get_project', 'list_links']);
});
