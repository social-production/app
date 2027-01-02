import './load.mjs';

import assert from 'node:assert/strict';
import { test } from 'node:test';

const { historyEntries } = await import('#lib/domain/history.ts');

const vote = (id, status, title) => ({
  id, status, kind: { Software: { label: 'Commons', title, description: '', reason: '' } },
  author: 'ann', createdAt: id, yes: 2, no: 0, required: 2, population: 2, myVote: null,
});

test('History lists what was decided about commons, and what is open', () => {
  const entries = historyEntries([vote(1, 'Passed', 'Lend: Drill'), vote(2, 'Open', 'Buy: Saw')], [], String);
  assert.deepEqual(entries.map((e) => [e.id, e.status, e.kindLabel]), [[2, 'open', 'Buy: Saw'], [1, 'approved', 'Lend: Drill']]);
});
