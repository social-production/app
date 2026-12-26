// Lets Node's test runner load the UI's own files: TypeScript, Svelte state (`.svelte.ts`) and the
// `#lib/…` imports. `fake('#lib/…', source)` puts a stand-in for one module before the first import
// that needs it. Import this file first.
import { readFileSync } from 'node:fs';
import { registerHooks, stripTypeScriptTypes } from 'node:module';
import { fileURLToPath } from 'node:url';

import { compileModule } from 'svelte/compiler';

const LIB = new URL('../../ui/src/lib/', import.meta.url);
const fakes = new Map();

export function fake(name, source) {
  fakes.set(new URL(name.replace('#lib/', ''), LIB).href, source);
}

registerHooks({
  resolve(name, context, next) {
    if (name.startsWith('#lib/')) return { url: new URL(name.slice(5), LIB).href, shortCircuit: true };
    if (name.startsWith('.') && context.parentURL?.startsWith(LIB.href))
      return { url: new URL(name, context.parentURL).href, shortCircuit: true };
    return next(name, context);
  },
  load(url, context, next) {
    if (fakes.has(url)) return { format: 'module', source: fakes.get(url), shortCircuit: true };
    if (!url.startsWith(LIB.href)) return next(url, context);
    const filename = fileURLToPath(url);
    let source = stripTypeScriptTypes(readFileSync(filename, 'utf8'), { mode: 'transform' });
    // `server` output has no effects to schedule: state is plain values.
    if (filename.endsWith('.svelte.ts'))
      source = compileModule(source, { filename, generate: 'server' }).js.code;
    return { format: 'module', source, shortCircuit: true };
  },
});
