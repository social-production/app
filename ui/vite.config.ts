import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

import { rightToLeft } from './right-to-left.js';
import { sodiumForWorker } from './sodium-for-worker.js';
import { wordsPerLanguage } from './words.js';

/** Static SPA: the same build is served by the seed node, wrapped by Tauri, and packed
 *  into the .webhapp. No server code — all data comes from a Holochain node. */
/** Type size (Settings › Appearance) scales every written size, not only body text: each
 *  `font-size` and `line-height` given in px, rem or clamp() is multiplied by `--text-scale` at build
 *  time, so ported and component styles follow the setting without being edited. */
const scaleText = {
  postcssPlugin: 'sp-text-scale',
  Declaration(decl: { prop: string; value: string }) {
    if (decl.prop !== 'font-size' && decl.prop !== 'line-height') return;
    if (/^(-?[0-9.]+(px|rem)|clamp\(.*\))$/.test(decl.value.trim())) {
      decl.value = `calc(${decl.value.trim()} * var(--text-scale, 1))`;
    }
  },
};

export default defineConfig({
  css: { postcss: { plugins: [scaleText, rightToLeft] } },
  plugins: [
    sodiumForWorker,
    wordsPerLanguage,
    sveltekit({
      adapter: adapter({ fallback: 'index.html' }),
      compilerOptions: { runes: true },
    }),
  ],
});
