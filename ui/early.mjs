// eslint-disable-next-line @typescript-eslint/ban-ts-comment -- a Node build helper, not app code
// @ts-nocheck: a Node build helper; the UI's tsconfig has no Node types.
// After the build: let index.html start these things before the app's code runs (ADR 0173).
// - Connect to the seed node, which takes a few round trips, while the code downloads.
// - Ask it to let a signed-in browser back in: its first call, which every other one waits for.
// - Fetch the opened page's own files. Without this the browser learns of them only once the app
//   has started and matched the address, a second trip after the first.
// Every page is served the same index.html, so a small script picks the files by address.
import { readFileSync, writeFileSync } from 'node:fs';

import { encode } from '@msgpack/msgpack';
import { loadEnv } from 'vite';

const HTML = 'build/index.html';
const NODES = '.svelte-kit/generated/build/client-optimized';
const manifest = JSON.parse(readFileSync('.svelte-kit/output/client/.vite/manifest.json', 'utf8'));
let html = readFileSync(HTML, 'utf8');

/** Every file the page node `n` needs, with all they import. */
function filesOf(n) {
  const files = new Set();
  const seen = new Set();
  const add = (key) => {
    const part = manifest[key];
    if (!part || seen.has(key)) return;
    seen.add(key);
    files.add(part.file);
    for (const css of part.css ?? []) files.add(css);
    for (const key of part.imports ?? []) add(key);
  };
  add(`${NODES}/nodes/${n}.js`);
  return [...files].filter((file) => !html.includes(file));
}

// The router's own table: `"/projects/[id]": [34]`, with any layouts after the page's number.
const table = readFileSync(`${NODES}/app.js`, 'utf8').split('export const dictionary')[1] ?? '';
const routes = [...table.split('};')[0].matchAll(/"(\/[^"]*)": \[~?(\d+)/g)];
if (routes.length === 0) throw new Error('early.mjs: no routes found; has SvelteKit moved them?');

const files = [];
const pages = {};
for (const [, path, node] of routes) {
  // `/projects/[id]` is written `/projects/*`.
  pages[path.replace(/\[[^\]]+\]/g, '*')] = filesOf(node).map((file) => {
    const at = files.indexOf(file);
    return at < 0 ? files.push(file) - 1 : at;
  });
}
if (pages['/projects/*'].length === 0) throw new Error('early.mjs: a project page has no files.');

const script = `(function(f,p){var a=location.pathname.replace(/(.)\\/$/,'$1');
var l=p[a]||p[a.replace(/[^/]+$/,'*')]||[];l.forEach(function(i){var e=document.createElement('link'),c=/css$/.test(f[i]);
e.rel=c?'preload':'modulepreload';if(c)e.as='style';e.href='/'+f[i];document.head.appendChild(e)})
})(${JSON.stringify(files)},${JSON.stringify(pages)})`;

const gateway = loadEnv('production', '.', 'VITE_').VITE_SP_GATEWAYS?.split(',')[0]?.trim();
// A browser that was signed in opens its socket at once too (holo/earlySocket.ts).
const socket = gateway
  ? `try{if(localStorage.getItem('sp.account')&&!window.__TAURI_INTERNALS__)spSocket=new WebSocket('${new URL('/ws', gateway.replace(/^http/, 'ws')).href}')}catch(e){}`
  : '';
// Once both are here: say who this is and ask for the account's cells, in the client's own words
// (msgpack), so the first page's reads can go as soon as the app runs (ADR 0205).
const word = (value) => [...encode(value)];
const cells = word({ id: 0, type: 'request', data: encode({ type: 'app_info', data: null }) });
const identify = `function(t){var n=t.length,b=${JSON.stringify(word('token'))}.concat(n<16?[144|n]:[220,n>>8,n&255]);
b.unshift(129);t.forEach(function(x){x>127&&b.push(204);b.push(x)});var m=b.length;
return new Uint8Array(${JSON.stringify([0x82, ...word('type'), ...word('authenticate'), ...word('data')])}.concat(m<256?[196,m]:[197,m>>8,m&255],b))}`;
// The same call as `gatewayApi.resume`, with the public key `rememberResume` keeps; `takeEarlyResume`
// picks up the answer. Whatever goes wrong here, the app asks for itself as before.
const resume = gateway
  ? `try{var k=JSON.parse(localStorage.getItem('sp.resume'));if(k&&window.spSocket&&k.gateway===${JSON.stringify(gateway)}&&!window.__TAURI_INTERNALS__){
spResume=fetch('${new URL('/session/resume', gateway).href}',{method:'POST',body:JSON.stringify({signingKey:k.signingKey})}).catch(function(){});
spMessages=[];spSocket.onmessage=function(e){spMessages.push(e)};var identify=${identify};
spResume.then(function(r){return r&&r.ok&&r.clone().json()}).then(function(j){var s=window.spSocket;if(!j||!s||!Array.isArray(j.token))return;
var go=function(){if(window.spSocket!==s||s.readyState!==1)return;s.send(identify(j.token));s.send(new Uint8Array(${JSON.stringify(cells)}));spToken=j.token};
s.readyState?go():s.addEventListener('open',go)}).catch(function(){})}}catch(e){}`
  : '';
const connect = gateway
  ? `<link rel="preconnect" href="${new URL(gateway).origin}" crossorigin />`
  : '';
html = html.replace(
  '</title>',
  () => `</title>${connect}<script>${socket}${resume}${script}</script>`,
);
if (!html.includes('modulepreload')) throw new Error('early.mjs: index.html has no title.');
writeFileSync(HTML, html);
