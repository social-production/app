// The map's code is 1 MB: as much as the rest of a project page together. No page may wait for it
// before showing (owner, 29 Dec 2026), so nothing a page loads up front may import it.
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const SRC = fileURLToPath(new URL('../../ui/src/', import.meta.url));

/** The files `file` loads with it: static imports of code, not types and not `import(…)`. */
function imports(file) {
  const found = [];
  const code = readFileSync(file, 'utf8');
  for (const [, clause, from] of code.matchAll(/^\s*(?:import|export)\s+([^;'"]*?from\s+)?['"]([^'"]+)['"]/gm)) {
    if (clause?.startsWith('type ')) continue;
    if (from === 'maplibre-gl') found.push(from);
    else if (from.startsWith('#lib/')) found.push(join(SRC, 'lib', from.slice(5)));
    else if (from.startsWith('.')) found.push(resolve(dirname(file), from));
  }
  return found;
}

/** The way from `page` to the map's code, or null. */
function wayToMap(page) {
  const from = new Map([[page, null]]);
  for (const file of from.keys()) {
    if (file === 'maplibre-gl') {
      const way = [];
      for (let at = file; at; at = from.get(at)) way.unshift(at.replace(SRC, ''));
      return way.join(' > ');
    }
    if (!/\.(svelte|ts)$/.test(file) || !existsSync(file)) continue;
    for (const next of imports(file)) if (!from.has(next)) from.set(next, file);
  }
  return null;
}

const pages = readdirSync(join(SRC, 'routes'), { recursive: true })
  .filter((name) => name.endsWith('.svelte'))
  .map((name) => join(SRC, 'routes', name));

test('no page loads the map before it shows', () => {
  assert.ok(pages.length > 20);
  assert.deepEqual(pages.map(wayToMap).filter(Boolean), []);
});
