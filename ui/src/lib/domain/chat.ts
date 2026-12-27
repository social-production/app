import type { Moderation } from './moderation.ts';

/** Mirrors the project DNA's discussion zome (ADR 0038). Times are Holochain micros. */

/** sp_core::chat::MESSAGE_MAX. */
export const MESSAGE_MAX = 4_000;

/** A photo or file on a direct or group message (web's MessageAttachment, ADR 0049). */
export interface ChatAttachment {
  kind: 'image' | 'file';
  name: string;
  mime: string;
  size: number;
  /** The parts holding its bytes, in order; empty on a copy still being sent. */
  chunks: string[];
  /** A copy being sent shows the file picked on this device. */
  localUrl?: string;
}

/** The original a reply quotes. */
export interface ChatQuote {
  id: string;
  /** `null` while the original can't be reached. */
  author: string | null;
  preview: string;
  deleted: boolean;
}

export interface ChatMessage {
  id: string;
  author: string;
  body: string;
  createdAt: number;
  replyTo: ChatQuote | null;
  /** Direct and group chats only: a leave shows as a system line, a finished call as a call
   * line (direct chats, ADR 0051), edits and pins as marks. */
  kind?: ChatKindOfLine;
  edited?: boolean;
  pinned?: boolean;
  attachments?: ChatAttachment[];
  call?: CallLine | null;
  /** A moderator removed it (ADR 0184): it has no words, and says so before its report is read. */
  moderation?: Moderation;
  /** The deleted chat it is from: shown, but no longer answered, edited or pinned. */
  earlier?: string;
}

/** A message's place in its chat, for asking what came before it (ADR 0171). */
export interface ChatPlace {
  /** Holochain micros. */
  at: number;
  id: string;
}

/** Older messages, oldest first. */
export interface OlderMessages {
  messages: ChatMessage[];
  /** Ask for what comes before this next; null once the chat's first message is reached. */
  next: ChatPlace | null;
  /** Messages in this stretch that nobody online has right now. */
  missing: number;
}

/** `deleted`: one of the two deleted the chat before this one (ADR 0197). */
export type ChatKindOfLine = 'text' | 'system' | 'call' | 'deleted';

/** web's `callOutcome` and `callDurationSeconds`. */
export interface CallLine {
  outcome: 'completed' | 'missed' | 'declined';
  seconds: number;
}

/** One message as the chat panel shows it (web's LiveChatPanel `ChatMessage`). */
export interface ChatLine {
  id: string;
  author: string;
  authorName: string;
  body: string;
  /** Milliseconds. */
  createdAt: number;
  own: boolean;
  /** Being sent: not on the network yet. */
  pending: boolean;
  replyToId: string | null;
  replyAuthor: string | null;
  replyPreview: string | null;
  /** `system`: "<author> left the group."; `call`: web's "Voice call · 4:12" line. */
  kind: ChatKindOfLine;
  edited: boolean;
  pinned: boolean;
  attachments: ChatAttachment[];
  call: CallLine | null;
  /** Your own message in a direct chat: web's ✓ (sent) or ✓✓ (the other person read it). */
  receipt?: 'sent' | 'read';
  /** From a chat the other person deleted (`ChatMessage.earlier`). */
  earlier?: string | undefined;
  /** Its report, in a space's chat (ADR 0071 part b). */
  moderation?: Moderation;
}

const NAME_RUN = "[\\p{L}\\p{M}\\p{N}_'’.-]+";
/** "@" and up to five words after it (ADR 0153: names may have spaces, in any alphabet). Which
 * of those words are the name depends on who exists: see [`mentionName`]. */
export const MENTION = new RegExp(
  `(^|[^\\p{L}\\p{M}\\p{N}_])@(${NAME_RUN}(?: ${NAME_RUN}){0,4})`,
  'gu',
);

/** Who "@Ann Tester said" names: the longest run of words `known` accepts ("Ann Tester" if
 * there is one, else "Ann"); without `known`, or when nobody matches, the first word. A name never ends in - _ ' . so
 * "@Ann." means Ann. */
export function mentionName(words: string, known?: (name: string) => boolean): string | null {
  const parts = words.split(' ');
  for (let n = known ? parts.length : 1; n >= 1; n--) {
    const name = parts
      .slice(0, n)
      .join(' ')
      .replace(/[-_'’.]+$/u, '');
    if (name && (!known || known(name))) return name;
  }
  return known ? mentionName(words) : null;
}

/** The usernames a message mentions, lowercased (web-backend `_mentioned_user_ids`). */
export function mentionsOf(body: string, known?: (name: string) => boolean): string[] {
  const names = [...body.matchAll(MENTION)].map((m) => mentionName(m[2] ?? '', known));
  return [...new Set(names.filter((n): n is string => !!n).map((n) => n.toLowerCase()))];
}
