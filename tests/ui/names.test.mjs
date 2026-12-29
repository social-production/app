// Names while they load (owner, 29 Dec 2026: "someone" turned into the name): one this device
// knows shows at once, a slow one holds nobody else's up, and "Someone" waits until the last try.
import assert from 'node:assert/strict';
import { beforeEach, mock, test } from 'node:test';

import { fake } from './load.mjs';

const seed = (globalThis.seed = { account: 'me', people: {}, holds: new Set(), fails: new Set() });
globalThis.localStorage = {
  kept: new Map(),
  getItem(key) { return this.kept.get(key) ?? null; },
  setItem(key, value) { this.kept.set(key, value); },
  removeItem(key) { this.kept.delete(key); },
};

fake(
  '#lib/holo/index.ts',
  `const seed = globalThis.seed;
   export class GatewayError extends Error {}
   export const notReached = () => true;
   export const stringToHash = (key) => key;
   export const hashToString = (key) => key;
   export const rememberedAccount = () => seed.account;
   export const callZome = async (role, zome, fn, asked) => {
     if (fn !== 'get_people') throw new Error('not asked here: ' + fn);
     if (asked.some((a) => seed.fails.has(a))) throw new Error('no peer');
     if (asked.some((a) => seed.holds.has(a))) return new Promise(() => {});
     return asked.map((a) => ({
       profile: seed.people[a] ? { name: seed.people[a], bio: '', home_area: '', avatar: null } : null,
       standing: { level: 'New', founder: false, grant: null, vouchers: [] },
     }));
   };`,
);

const { namesAsTheyCome } = await import('#lib/services/names.ts');
const { getPerson, namesOf } = await import('#lib/services/people.ts');

const settle = async () => {
  for (let i = 0; i < 50; i++) await Promise.resolve();
};
let n = 0;
/** Somebody new for each test: a read is shared for a few seconds. */
const somebody = (name) => {
  const agent = `agent${++n}`;
  if (name) seed.people[agent] = name;
  return agent;
};
const shown = () => {
  const all = [];
  return Object.assign(all, { add: (agent, name) => all.push(name) });
};

beforeEach(() => {
  mock.timers.reset();
  seed.holds.clear();
  seed.fails.clear();
});

test('a name read before shows at once, while the server is still being asked', async () => {
  const ann = somebody('Ann');
  await getPerson(ann);
  await settle();
  seed.holds.add(ann);
  mock.timers.enable({ apis: ['Date'], now: Date.now() + 60_000 }); // the shared read is over
  const seen = shown();
  void namesAsTheyCome([ann], seen.add);
  assert.deepEqual([...seen], ['Ann']);
  assert.equal((await Promise.race([namesOf([ann]), settle().then(() => ({}))]))[ann], 'Ann');
});

test('a name that changed replaces the known one', async () => {
  const ann = somebody('Ann');
  await getPerson(ann);
  await settle();
  seed.people[ann] = 'Anna';
  mock.timers.enable({ apis: ['Date'], now: Date.now() + 120_000 });
  const seen = shown();
  await namesAsTheyCome([ann], seen.add);
  assert.deepEqual([...seen], ['Ann', 'Anna']);
});

test('somebody who cannot be read holds nobody else up', async () => {
  const [ann, lost] = [somebody('Ann'), somebody('Lost')];
  await getPerson(ann);
  seed.fails.add(lost);
  assert.deepEqual(await namesOf([ann, lost]), { [ann]: 'Ann' });
});

test('"Someone" only after the last try', async () => {
  const lost = somebody('Lost');
  seed.fails.add(lost);
  mock.timers.enable({ apis: ['setTimeout'] });
  const seen = shown();
  await namesAsTheyCome([lost], seen.add);
  for (const wait of [2_000, 5_000, 10_000]) {
    mock.timers.tick(wait);
    await settle();
  }
  assert.deepEqual([...seen], []);
  mock.timers.tick(20_000);
  await settle();
  assert.deepEqual([...seen], ['Someone']);
});

test('names are kept on the device for the next start, and go when the account signs out', async () => {
  const ann = somebody('Ann');
  await getPerson(ann);
  await new Promise((done) => setTimeout(done, 700));
  assert.match(localStorage.getItem('sp_names') ?? '', /"Ann"/);
  const { forgetNames } = await import('#lib/services/nameBook.ts');
  seed.account = null;
  forgetNames();
  assert.equal(localStorage.getItem('sp_names'), null);
  const seen = shown();
  seed.holds.add(ann);
  void namesAsTheyCome([ann], seen.add);
  assert.deepEqual([...seen], []);
  seed.account = 'me';
});
