import { locale, t } from '#lib/i18n/index.ts';
import { MENTION, mentionName, type ChatLine } from '#lib/domain/chat.ts';

/** Display helpers ported from web's LiveChatPanel and utils/linkifyMessageBody. */

/** Clock time in the bubble; the day goes in a divider above, as in other messaging apps. */
export function formatMessageTime(ms: number): string {
  return new Date(ms).toLocaleTimeString(locale(), { hour: 'numeric', minute: '2-digit' });
}

export function messageDayKey(ms: number): string {
  return new Date(ms).toDateString();
}

export function messageDayLabel(ms: number): string {
  const date = new Date(ms);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return t('Today');
  if (date.toDateString() === yesterday.toDateString()) return t('Yesterday');
  const sameYear = date.getFullYear() === today.getFullYear();
  return date.toLocaleDateString(locale(), {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    ...(sameYear ? {} : { year: 'numeric' }),
  });
}

/** web's `messageIsRead`: in a direct chat, your own messages show ✓, or ✓✓ once the other
 * person has read up to them (`peerReadAt`, milliseconds). */
export function withReceipts(lines: ChatLine[], peerReadAt: number | null): ChatLine[] {
  return lines.map((l) =>
    l.own && !l.pending && l.kind === 'text'
      ? { ...l, receipt: peerReadAt !== null && peerReadAt >= l.createdAt ? 'read' : 'sent' }
      : l,
  );
}

/** web's `callLineText`: "Voice call · 4:12", "Call declined", or "Missed call" to the one
 * called and "No answer" to the caller. */
export function callLineText(line: ChatLine): string {
  if (line.call?.outcome === 'completed') {
    const total = Math.max(0, Math.round(line.call.seconds));
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const seconds = String(total % 60).padStart(2, '0');
    const length =
      hours > 0
        ? `${hours}:${String(minutes).padStart(2, '0')}:${seconds}`
        : `${minutes}:${seconds}`;
    return `${t('Voice call')} · ${length}`;
  }
  if (line.call?.outcome === 'declined') return t('Call declined');
  return line.own ? t('No answer') : t('Missed call');
}

/** Name once per run of messages from the same person, like a group chat elsewhere. */
export function showsAuthor(message: ChatLine, previous: ChatLine | undefined): boolean {
  // A photo stands apart from the bubble above it, so it always says whose it is (owner,
  // 2026-12-16: a photo with words under it in a service chat had no name).
  if (message.attachments.some((a) => a.kind === 'image')) return true;
  if (!previous || previous.author !== message.author || previous.kind !== 'text') return true;
  if (messageDayKey(previous.createdAt) !== messageDayKey(message.createdAt)) return true;
  return message.createdAt - previous.createdAt > 5 * 60_000;
}

/** Text, a link (`internal`: one of this app's own pages, opened in the same tab), or an
 * "@name" mention (web's `a.mention`). */
export type BodyPart =
  | { text: string; href?: undefined; internal?: undefined; mention?: undefined }
  | { text: string; href: string; internal: boolean; mention?: undefined }
  | { text: string; href?: undefined; internal?: undefined; mention: string };

/** web's internal paths, narrowed to the pages this app has (web's events, threads and posts
 * aren't ported, so their paths stay text). */
const PAGES = '(?:projects|messages|profile)';
const LINK = new RegExp(
  `(https?:\\/\\/[^\\s<]+|www\\.[^\\s<]+|\\/${PAGES}(?:\\/[^\\s<]+)?(?:\\?[^\\s<]+)?)`,
  'gi',
);
const TRAILING = /[.,;:!?'")\]}]+$/;
/** web's LABELLED_INTERNAL_LINE: "View request: /projects/x?…" on its own line reads as a
 * "View request" link, not a raw path. */
const LABELLED = new RegExp(`^([A-Za-z][A-Za-z ]{1,40}): (\\/${PAGES}\\S*)$`, 'gm');
/** web's withoutRawPaths' INTERNAL_PATH (all of web's pages, since previews only drop them). */
const RAW_PATH =
  /\/(?:projects|events|threads|messages|posts|profile|help-requests|communities|channels|invites)\/?\S*/;

/**
 * web linkifies bare URLs, internal paths and mentions with `{@html}`; here the body is split
 * into text, link and mention parts, so nothing a person writes is ever parsed as HTML.
 */
export function bodyParts(body: string, known?: (name: string) => boolean): BodyPart[] {
  const parts: BodyPart[] = [];
  let last = 0;
  for (const match of body.matchAll(LABELLED)) {
    const [whole, label = '', path = ''] = match;
    if (match.index > last) parts.push(...linkParts(body.slice(last, match.index), known));
    parts.push({ text: label, href: path, internal: true });
    last = match.index + whole.length;
  }
  if (last < body.length) parts.push(...linkParts(body.slice(last), known));
  return parts;
}

/** web's linkBareUrls, then mentions between the links. */
function linkParts(text: string, known?: (name: string) => boolean): BodyPart[] {
  const parts: BodyPart[] = [];
  let last = 0;
  for (const match of text.matchAll(LINK)) {
    const raw = match[0];
    const trailing = TRAILING.exec(raw)?.[0] ?? '';
    const core = raw.slice(0, raw.length - trailing.length);
    if (!core) continue;
    if (match.index > last) parts.push(...mentionParts(text.slice(last, match.index), known));
    const internal = core.startsWith('/');
    const href = !internal && core.toLowerCase().startsWith('www.') ? `https://${core}` : core;
    parts.push({ text: core, href, internal });
    last = match.index + core.length;
  }
  if (last < text.length) parts.push(...mentionParts(text.slice(last), known));
  return parts;
}

/**
 * web's withoutRawPaths, for chat-list previews: "View request: /projects/x?…" becomes
 * "View request", and a stray "Open /projects/x" loses the path.
 */
export function withoutRawPaths(text: string): string {
  return text
    .replace(LABELLED, (_line, label: string) => label)
    .replace(new RegExp(`\\s*\\bOpen ${RAW_PATH.source}`, 'g'), '')
    .replace(new RegExp(`\\s*${RAW_PATH.source}`, 'g'), '')
    .trim();
}
/** web's linkMentions, outside links only. */
/** "@Ann Tester" as one mention when someone is called that (`known`), else "@Ann" and text. */
function mentionParts(text: string, known?: (name: string) => boolean): BodyPart[] {
  const parts: BodyPart[] = [];
  let last = 0;
  for (const match of text.matchAll(MENTION)) {
    const [, prefix = '', words = ''] = match;
    const name = mentionName(words, known);
    if (!name) continue;
    const at = match.index + prefix.length;
    if (at > last) parts.push({ text: text.slice(last, at) });
    parts.push({ text: `@${name}`, mention: name });
    last = at + 1 + name.length;
  }
  if (last < text.length) parts.push({ text: text.slice(last) });
  return parts;
}

/** web LiveChatPanel's formatByteSize, for file bubbles. */
export function formatByteSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return t('{n} KB', { n: Math.max(1, Math.round(bytes / 1024)) });
  return t('{n} MB', { n: (bytes / (1024 * 1024)).toFixed(1) });
}

/** Copy a message's text; returns the error to show, or ''. */
export async function copyText(text: string): Promise<string> {
  try {
    await navigator.clipboard.writeText(text);
    return '';
  } catch {
    return t('Could not copy that message');
  }
}
