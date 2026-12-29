// The pages that need an account, as the links to them know them (ADR 0204), are the ones whose
// route does.
import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import test from 'node:test';

import { MEMBER_PAGES } from '../src/lib/features/shell/memberPages.ts';

test('every page for members is in the list, and no other', () => {
  const root = new URL('../src/routes', import.meta.url).pathname.replaceAll('%20', ' ');
  const gated = globSync('**/+page.svelte', { cwd: root })
    .filter((file) =>
      /<AccountGate(?![^>]*\bguests\b)/.test(readFileSync(`${root}/${file}`, 'utf8')),
    )
    .map((file) => `/${file.replace(/\/?\+page\.svelte$/, '')}`);
  assert.deepEqual(gated.sort(), [...MEMBER_PAGES].sort());
});
