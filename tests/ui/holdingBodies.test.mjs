// The sheets that record a gift and start a fund wait for the holding bodies (29 Dec 2026: "Send for
// votes" stayed grey for minutes). They come from the seed's quick copy; the person's own cell, which takes long
// on a busy node, only decides what the copy doesn't know. The services are stood in for.
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { fake } from './load.mjs';

const net = (globalThis.net = { own: null, quick: null, titles: {} });
fake('#lib/holo/index.ts', 'export const callCell = async () => undefined, stringToHash = (key) => key;');
fake('#lib/services/holding.ts', 'export const listHoldingBodies = () => globalThis.net.own, listHoldingBodiesFast = () => globalThis.net.quick;');
fake('#lib/services/loans.ts', 'export const loanFlags = async () => [], loanKey = async (s) => s, PRIVATE_EVENT = "";');
fake('#lib/services/people.ts', "export const myAgent = async () => 'me';");
fake('#lib/services/projects.ts', `export const cellFor = async (id) => id, getProject = (id) => globalThis.net.titles[id] ?? Promise.resolve({ charter: { title: 'Commons of ' + id } });`);
const services = await import('#lib/services/assetRequests.ts');

const body = (id, standing = 'approved') => ({ id, project: `p-${id}`, legalName: id, standing });
const never = new Promise(() => {});
const wait = () => new Promise((done) => setTimeout(done, 10));
const soon = (task) => Promise.race([task, wait().then(() => 'still waiting')]);
beforeEach(() => Object.assign(net, { own: never, quick: Promise.resolve([body('a'), body('b')]), titles: {} }));

test('a gift knows its holding body while your own cell is still reading', async () => {
  assert.equal((await soon(services.holdingBodyOf('p-b')))?.id, 'b');
});

test('a body you opened a moment ago comes from your own cell', async () => {
  net.quick = Promise.resolve([body('a')]);
  net.own = Promise.resolve([body('a'), body('new')]);
  assert.equal((await services.holdingBodyOf('p-new'))?.id, 'new');
  assert.equal(await services.holdingBodyOf('p-none'), null);
});

test('without the quick copy your own cell answers', async () => {
  net.quick = Promise.reject(new Error('offline'));
  net.own = Promise.resolve([body('a')]);
  assert.equal((await services.holdingBodyOf('p-a'))?.id, 'a');
});

test('the managers to choose from show as they come, then as your own cell has them', async () => {
  let answer;
  net.own = new Promise((done) => (answer = done));
  net.titles['p-b'] = never;
  const shown = [];
  const all = services.assetManagers((soFar) => shown.push(soFar.map((m) => m.id)));
  await wait();
  assert.deepEqual(shown, [['p-a']], 'one slow title holds up only itself');
  answer([body('a', 'ended'), body('c')]);
  assert.deepEqual((await all).map((m) => m.id), ['p-c']);
});
