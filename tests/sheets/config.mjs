// How the sheet gallery is built: the app's own components and styles, with SvelteKit and the
// network replaced by stand-ins (kit/, fakes.mjs). Everything a person sees is the real thing.
import { createRequire } from 'node:module';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { FAKED } from './faked.mjs';

const here = dirname(fileURLToPath(import.meta.url));
export const ui = resolve(here, '../../ui');
const lib = `${ui}/src/lib/`;
const need = createRequire(`${ui}/package.json`);
const load = (name) => import(pathToFileURL(need.resolve(name)).href);

/** `#lib/services/x.ts` → a module with the real exports, except the ones fakes.mjs stands in for. */
const standIns = {
  name: 'sheet-gallery',
  enforce: 'pre',
  async resolveId(id, importer) {
    const kit = /^\$app\/(navigation|paths|state)$/.exec(id);
    if (kit) return `${here}/kit/${kit[1]}.mjs`;
    const path = id.startsWith('#lib/')
      ? lib + id.slice(5)
      : id.startsWith('.') && importer?.startsWith(lib)
        ? resolve(dirname(importer.split('?')[0]), id)
        : null;
    if (!path) return null;
    const [file, query] = path.split('?');
    const name = file.startsWith(lib) ? file.slice(lib.length) : '';
    if (!query && FAKED[name] && !importer?.endsWith('?faked')) return `${file}?faked`;
    return existsSync(file) ? path : null;
  },
  load(id) {
    if (!id.endsWith('?faked')) return null;
    const file = id.slice(0, -'?faked'.length);
    const name = file.slice(lib.length);
    return [
      `export * from ${JSON.stringify(file)};`,
      `import { fakes } from ${JSON.stringify(`${here}/fakes.mjs`)};`,
      ...FAKED[name].map((f) => `export const ${f} = (...a) => (globalThis.calls?.push([${JSON.stringify(f)}, ...a]), fakes[${JSON.stringify(`${name}:${f}`)}](...a));`),
    ].join('\n');
  },
};

export async function config(outDir) {
  const { svelte, vitePreprocess } = await load('@sveltejs/vite-plugin-svelte');
  const { rightToLeft } = await import(`${ui}/right-to-left.js`);
  const { LANGUAGES } = await import(`${ui}/src/lib/i18n/languages.ts`);
  const words = {
    name: 'words',
    async generateBundle() {
      for (const { value } of LANGUAGES.filter((l) => l.value !== 'en')) {
        const file = await import(`${ui}/src/lib/i18n/${value}.ts`);
        this.emitFile({
          type: 'asset',
          fileName: `words/${value}.js`,
          source: `self.spWords=${JSON.stringify(file[value])};self.spWordsFor="${value}";`,
        });
      }
    },
  };
  return {
    root: here,
    configFile: false,
    logLevel: 'error',
    publicDir: `${ui}/static`,
    css: { postcss: { plugins: [rightToLeft] } },
    plugins: [standIns, words, svelte({ configFile: false, preprocess: vitePreprocess(), compilerOptions: { runes: true } })],
    build: { outDir, emptyOutDir: true, minify: false, target: 'esnext', chunkSizeWarningLimit: 1e6 },
  };
}
export const vite = () => load('vite');
