import { locale, t } from '#lib/i18n/index.ts';

import { escapeHtml } from './chatCopy.ts';

/**
 * A page behind a password (ADR 0169): the saved page is encrypted in pieces and this one holds
 * them, asks for the password and shows the page. AES-256-GCM under a key made from the password
 * (PBKDF2, SHA-256), all from the browser itself, so the file works without the app. Each
 * piece is bound to its place and to whether it is the last, so none can be moved or dropped.
 */

/** OWASP's figure for PBKDF2 with SHA-256. */
const ROUNDS = 600_000;
const PIECE = 3 * 1024 * 1024;

export function base64(bytes: Uint8Array): string {
  let text = '';
  for (let at = 0; at < bytes.length; at += 0x8000) {
    text += String.fromCharCode(...bytes.subarray(at, at + 0x8000));
  }
  return btoa(text);
}

const place = (index: number, last: boolean): Uint8Array<ArrayBuffer> =>
  new TextEncoder().encode(`${index}${last ? '.' : ''}`);

/** The password is made canonical, so é typed on another keyboard still opens the file. */
async function keyFor(password: string, salt: Uint8Array<ArrayBuffer>): Promise<CryptoKey> {
  const typed = new TextEncoder().encode(password.normalize('NFC'));
  const base = await crypto.subtle.importKey('raw', typed, 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ROUNDS },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt'],
  );
}

/** Runs in the saved file. Kept small and plain: it must still work in browsers years on. */
const OPENER = `
const $=i=>document.getElementById(i),E=new TextEncoder,un=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
if(!(window.crypto&&crypto.subtle)){$('f').hidden=true;$('old').hidden=false}
$('f').onsubmit=async e=>{e.preventDefault();$('no').hidden=true;$('b').disabled=true;
const parts=[...document.querySelectorAll('script[type="text/plain"]')];
try{const base=await crypto.subtle.importKey('raw',E.encode($('p').value.normalize('NFC')),'PBKDF2',false,['deriveKey']);
const key=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:un(document.body.dataset.salt),iterations:+document.body.dataset.rounds},base,{name:'AES-GCM',length:256},false,['decrypt']);
const D=new TextDecoder;let page='';
for(let i=0;i<parts.length;i++){const b=un(parts[i].textContent),last=i===parts.length-1;
page+=D.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.subarray(0,12),additionalData:E.encode(i+(last?'.':''))},key,b.subarray(12)),{stream:!last})}
document.open();document.write(page);document.close()}
catch(x){$('no').hidden=false;$('b').disabled=false;$('p').select()}};`;

const STYLE = `body{max-width:420px;margin:0 auto;padding:64px 20px;background:#fff;color:#18181b;font:17px/1.5 system-ui,sans-serif}
h1{margin:0 0 20px;font-size:23px}label{display:block;font-weight:600}
input{box-sizing:border-box;width:100%;min-height:48px;margin:6px 0 14px;padding:0 13px;border:1px solid #a1a1aa;border-radius:13px;font:inherit}
button{min-height:48px;padding:0 26px;border:0;border-radius:99px;background:#2f8a57;color:#fff;font:inherit;font-weight:700}
button:disabled{opacity:.6}#no{color:#b3261e}`;

/** Join small strings into pieces of at most about PIECE bytes. */
async function* pieces(page: Iterable<string>): AsyncGenerator<Uint8Array<ArrayBuffer>> {
  const text = new Blob([...page]);
  for (let at = 0; at < text.size; at += PIECE) {
    yield new Uint8Array(await text.slice(at, at + PIECE).arrayBuffer());
  }
}

/** `page` behind `password`, as the parts of an HTML file. */
export async function lockPage(page: Iterable<string>, password: string): Promise<string[]> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await keyFor(password, salt);
  const plain: Uint8Array<ArrayBuffer>[] = [];
  for await (const piece of pieces(page)) plain.push(piece);
  const say = (text: string): string => escapeHtml(text);
  const out = [
    `<!doctype html><html lang="${locale()}"><head><meta charset="utf-8">` +
      `<meta name="viewport" content="width=device-width, initial-scale=1">` +
      `<title>${say(t('Saved chat'))}</title><style>${STYLE}</style></head>` +
      `<body data-salt="${base64(salt)}" data-rounds="${ROUNDS}">` +
      `<h1>${say(t('This copy has a password'))}</h1>` +
      `<noscript><p>${say(t('Open this file in a web browser, such as Chrome, Safari or Firefox, to type the password.'))}</p></noscript>` +
      `<form id="f"><label for="p">${say(t('What is the password?'))}</label>` +
      `<input id="p" type="password" autocomplete="off" autofocus>` +
      `<button id="b">${say(t('Open'))}</button>` +
      `<p id="no" role="alert" hidden>${say(t('That password didn’t open it. Check it and try again.'))}</p></form>` +
      `<p id="old" hidden>${say(t('This browser can’t open it. Try a newer one, or a computer.'))}</p>`,
  ];
  for (const [i, piece] of plain.entries()) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const additionalData = place(i, i === plain.length - 1);
    const shut = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData }, key, piece);
    const whole = new Uint8Array(12 + shut.byteLength);
    whole.set(iv);
    whole.set(new Uint8Array(shut), 12);
    out.push(`<script type="text/plain">${base64(whole)}</script>`);
  }
  out.push(`<script>${OPENER}</script></body></html>`);
  return out;
}
