// The Links tab (owner, 29 Dec 2026: "ages to load", then "the whole page should load before
// anything displays"): every linked place is asked at once and the list comes whole. The networks'
// answers are stood in for.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { fake } from './load.mjs';

const net = (globalThis.net = { sides: {}, held: {}, asked: [] });
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
fake(
  '#lib/holo/index.ts',
  `const net = globalThis.net;
   export const hashToString = (key) => key;
   export const stringToHash = (key) => key;
   export const callCell = async (cell, zome, fn, payload) => {
     net.asked.push(cell + '.' + fn);
     if (net.held[cell]) await net.held[cell];
     if (fn === 'link_sides') return net.sides[cell];
     // As the zome pairs them: a link stands once both sides said yes.
     const others = new Set(payload.map((s) => s.network_seed));
     const view = { active: [], historical: [], pending: [], past: [] };
     for (const mine of net.sides[cell].halves) {
       const there = others.has(mine.request.other.network_seed);
       const theirs = there ? net.sides[mine.request.other.listing].halves[0] : null;
       const both = mine.status === 'Approved' && theirs?.status === 'Approved';
       if (both) view.active.push({ create: { mine, theirs, status: 'Approved' }, sever: null });
       else view.pending.push({ mine, theirs, status: 'Open' });
     }
     return view;
   };`,
);
fake('#lib/services/governance.ts', 'export const closeProposal = async () => undefined;');
fake(
  '#lib/services/projects.ts',
  `const net = globalThis.net;
   export const cellOf = async (id) => ({ cell: id, seed: id + '-seed' });
   export const feed = async () => ({ items: [] });
   export const getProject = async (id) => {
     if (net.held[id]) await net.held[id];
     return { id, amMember: false, members: ['x'], stage: '', charter: { title: 'Project ' + id, mode: 'productive' } };
   };`,
);

const { listLinks, readLinksAhead } = await import('#lib/services/links.ts');

const half = (id, other, status) => ({
  id,
  author: 'ann',
  created_at: 1,
  request: { other: { listing: other, network_seed: `${other}-seed` }, relationship: '', summary: '', sever: null, source: null },
  tally: { yes: 1, no: 0, population: 3, required: 2, my_vote: null, settled: false },
  status,
});
const side = (id, halves) => ({ network_seed: `${id}-seed`, am_member: true, halves });
const here = { id: 'here', amMember: true, charter: { title: 'Here' } };
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

test('the list comes in one go, with what every linked place says', async () => {
  net.sides = {
    here: side('here', [half('a', 'near', 'Approved'), half('vote', 'far', 'Open')]),
    near: side('near', [half('a2', 'here', 'Approved')]),
    far: side('far', [half('v2', 'here', 'Open')]),
  };
  let arrive;
  net.held = { far: new Promise((done) => (arrive = done)) };
  const later = [];
  let frame;
  void listLinks(here, (next) => later.push(next)).then((all) => (frame = all));
  await wait(1700);
  assert.equal(frame, undefined, 'nothing is given before the slow place has answered');
  arrive();
  await wait(20);
  assert.deepEqual(frame.active.map((l) => l.create.target.title), ['Project near']);
  assert.equal(frame.pending[0].otherSide.half.id, 'v2');
  assert.equal(frame.pending[0].target.title, 'Project far');
  assert.deepEqual(later, [], 'and it is not given a second time');
});

test('opened on its Links tab, the votes are asked for before the project is in, and only once', async () => {
  net.sides = { here: side('here', [half('vote', 'far', 'Open')]), far: side('far', [half('v2', 'here', 'Open')]) };
  net.held = {};
  net.asked = [];
  const own = () => net.asked.filter((call) => call === 'here.link_sides').length;
  readLinksAhead('here');
  await wait(5);
  assert.equal(own(), 1);
  assert.equal((await listLinks(here)).pending.length, 1);
  assert.equal(own(), 1, 'the read on its way is used');
  await listLinks(here);
  assert.equal(own(), 2, 'the next look asks again');
});
