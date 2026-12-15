// eslint-disable-next-line @typescript-eslint/ban-ts-comment -- a Node build helper, not app code
// @ts-nocheck: a Node build helper; the UI's tsconfig has no Node types.
// The service worker opens sealed relay notices (ADR 0150) with libsodium, the same copy
// `@holochain/client` uses. A worker can't import the app's bundles, so both UMD files are
// served as they are at `/sodium/`: built into the output, and from node_modules in dev.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const files = {
  'sodium/libsodium.js': 'libsodium',
  'sodium/libsodium-wrappers.js': 'libsodium-wrappers',
};
const source = (name) => readFileSync(require.resolve(name));

/** @type {import('vite').Plugin} */
export const sodiumForWorker = {
  name: 'sp-sodium-for-worker',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      const name = files[(req.url ?? '').slice(1)];
      if (!name) return next();
      res.setHeader('Content-Type', 'text/javascript');
      res.end(source(name));
    });
  },
  generateBundle() {
    if (this.environment && this.environment.name !== 'client') return;
    for (const [fileName, name] of Object.entries(files)) {
      this.emitFile({ type: 'asset', fileName, source: source(name) });
    }
  },
};
