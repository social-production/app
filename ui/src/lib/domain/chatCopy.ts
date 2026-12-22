import { locale, t } from '#lib/i18n/index.ts';

/**
 * The file "Save a copy" makes (approved drawing "Keep a copy", 23 Dec 2026; ADR 0169): one web
 * page that opens in any browser with no internet and no app, and prints. Everything people
 * wrote is escaped, and the page may load nothing and run nothing from outside itself.
 */

export interface CopyFile {
  name: string;
  image: boolean;
  /** Its contents as a data: address; null when no computer that has it could be reached. */
  data: string | null;
}

export interface CopyLine {
  /** Whoever wrote it, or null for a line about the chat itself (someone left, a call). */
  author: string | null;
  /** Milliseconds. */
  at: number;
  body: string;
  /** What it answers, as the chat quotes it. */
  quote: string | null;
  files: CopyFile[];
  /** Files on this message that were left out by choice. */
  leftOut: number;
}

export interface CopyChat {
  title: string;
  lines: CopyLine[];
}

const ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};
export const escapeHtml = (text: string): string =>
  text.replace(/[&<>"']/g, (c) => ENTITIES[c] ?? c);

const day = (at: number): string =>
  new Date(at).toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' });

const moment = (at: number): string =>
  new Date(at).toLocaleString(locale(), {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

const STYLE = `
:root{color-scheme:light}
body{max-width:640px;margin:0 auto;padding:28px 18px 64px;background:#fff;color:#18181b;font:17px/1.5 Georgia,"Times New Roman",serif;overflow-wrap:anywhere}
h1,h2{margin:0;font-size:25px;line-height:1.25}h2{margin-top:56px}
.when,small,nav{color:#63636b;font:14px/1.45 system-ui,sans-serif}
.when{margin:6px 0 20px}nav{margin:20px 0}nav a{display:block;padding:6px 0;color:#1f6b42}
.m{padding:11px 0;border-top:1px solid #e4e4e7;break-inside:avoid}
.m small{display:block}.m p{margin:2px 0 0;white-space:pre-wrap}
blockquote{margin:4px 0;padding-left:10px;border-left:3px solid #d4d4d8;color:#63636b;font-size:15px}
img{display:block;max-width:100%;max-height:80vh;margin-top:8px;border-radius:10px}
.file{display:inline-block;margin-top:6px;color:#1f6b42}
.gone{margin-top:6px;color:#63636b;font-style:italic}
`;

/** The page may show its own pictures and nothing else: no script, no request, no form. */
const POLICY = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; form-action 'none'">`;

function fileHtml(f: CopyFile): string {
  const name = escapeHtml(f.name);
  if (!f.data) {
    return `<div class="gone">${escapeHtml(t('{name} could not be saved', { name: f.name }))}</div>`;
  }
  return f.image
    ? `<img alt="${name}" src="${f.data}">`
    : `<a class="file" download="${name}" href="${f.data}">${name}</a>`;
}

function lineHtml(line: CopyLine): string {
  const head = line.author === null ? moment(line.at) : `${line.author}, ${moment(line.at)}`;
  const quote = line.quote ? `<blockquote>${escapeHtml(line.quote)}</blockquote>` : '';
  const body = line.body ? `<p>${escapeHtml(line.body)}</p>` : '';
  const out = line.leftOut
    ? `<div class="gone">${escapeHtml(t('Photos and files left out: {n}', { n: line.leftOut }))}</div>`
    : '';
  const files = line.files.map(fileHtml).join('');
  return `<div class="m"><small>${escapeHtml(head)}</small>${quote}${body}${files}${out}</div>`;
}

const span = (lines: CopyLine[]): string => {
  const [first, last] = [lines[0], lines[lines.length - 1]];
  if (!first || !last) return t('No messages');
  const [from, to] = [day(first.at), day(last.at)];
  return from === to ? from : t('{from} to {to}', { from, to });
};

/** The page, in pieces, so a chat full of photos is never one huge string. */
export function* copyPage(chats: CopyChat[], savedBy: string, now: number): Generator<string> {
  const [only] = chats;
  const single = chats.length === 1 && only ? only : null;
  const title = single ? single.title : t('Your chats');
  const saved = t('Saved by {name} on {date}.', { name: savedBy, date: day(now) });
  const about = single ? `${span(single.lines)}. ${saved}` : saved;
  yield `<!doctype html><html lang="${locale()}"><head><meta charset="utf-8">` +
    `${POLICY}<meta name="viewport" content="width=device-width, initial-scale=1">` +
    `<title>${escapeHtml(title)}</title><style>${STYLE}</style></head><body>` +
    `<h1>${escapeHtml(title)}</h1><div class="when">${escapeHtml(about)}</div>`;
  if (!single) {
    const links = chats.map((c, i) => `<a href="#c${i}">${escapeHtml(c.title)}</a>`);
    yield `<nav>${links.join('')}</nav>`;
  }
  for (const [i, chat] of chats.entries()) {
    if (!single) {
      const when = escapeHtml(span(chat.lines));
      yield `<h2 id="c${i}">${escapeHtml(chat.title)}</h2><div class="when">${when}</div>`;
    }
    for (const line of chat.lines) yield lineHtml(line);
  }
  yield '</body></html>';
}

/** A file name any computer accepts. */
export function copyName(title: string, now: number): string {
  const plain = title
    .replace(/[^\p{L}\p{M}\p{N} ._-]+/gu, '')
    .replace(/^[. ]+|[. ]+$/g, '')
    .slice(0, 60);
  const date = new Date(now).toISOString().slice(0, 10);
  return `${plain || 'chat'} ${date}.html`;
}
