// eslint-disable-next-line @typescript-eslint/ban-ts-comment -- a Node build helper, not app code
// @ts-nocheck: a Node build helper; the UI's tsconfig has no Node types.
// Each language's words are one small script of their own (ADR 0166): app.html loads only the
// chosen language's, before the app starts, so ten languages cost nobody a bigger download and
// English never flashes first. Built into the output, and made on request in dev.
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

import { LANGUAGES } from './src/lib/i18n/languages.ts';

const FOLDER = '_app/immutable/words/';
const codes = LANGUAGES.map((l) => l.value).filter((code) => code !== 'en');
// Vite bundles this file elsewhere before running it, so the path starts at `ui/`, not here.
const catalogue = (code) => pathToFileURL(resolve(`src/lib/i18n/${code}.ts`)).href;
const script = (code, words) => `self.spWords=${JSON.stringify(words)};self.spWordsFor="${code}";`;

/** @type {import('vite').Plugin} */
export const wordsPerLanguage = {
  name: 'sp-words-per-language',
  configureServer(server) {
    server.middlewares.use(async (req, res, next) => {
      const path = (req.url ?? '').split('?')[0].slice(1);
      const code = codes.find((c) => path === `${FOLDER}${c}.js`);
      if (!code) return next();
      const file = await server.ssrLoadModule(`/src/lib/i18n/${code}.ts`);
      res.setHeader('Content-Type', 'text/javascript');
      res.end(script(code, file[code]));
    });
  },
  async generateBundle() {
    if (this.environment && this.environment.name !== 'client') return;
    for (const code of codes) {
      const file = await import(catalogue(code));
      const source = script(code, file[code]);
      this.emitFile({ type: 'asset', fileName: `${FOLDER}${code}.js`, source });
    }
  },
};
