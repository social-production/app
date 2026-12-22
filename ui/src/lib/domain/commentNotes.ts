import { msg, t } from '#lib/i18n/index.ts';
import type { VoteDirection } from './discussions.ts';
import type { CharterMode } from './projects.ts';

/** `NOTE_MAX`: a comment note keeps the comment's first 280 characters (ADR 0107). */
export const EXCERPT_MAX = 280;

/** A comment someone wrote, as a feed row shows it (Profiles and Comments mockups §3). */
export interface CommentActivity {
  /** The note's id (the row's key). */
  id: string;
  author: string;
  authorName: string;
  /** Microseconds, as feed cards. */
  createdAt: number;
  excerpt: string;
  /** Its message carries photos (ADR 0151): the row reads and shows them. */
  photos?: boolean;
  /** The message in the space's chat (the row opens it). */
  message: string;
  /** Whom a reply answers, by name. */
  replyToName: string | null;
  /** `seed`: its network, for its picture. */
  space: { id: string; title: string; mode: CharterMode; tag: string; seed?: string };
  /** A thread's or post's comment: its votes, replies and your vote (owner, 2026-11-24). */
  counts?: CommentCounts;
}

export interface CommentCounts {
  /** Up votes minus down votes. */
  score: number;
  replies: number;
  mine: VoteDirection;
}

/** A photo-only message's note text (ADR 0151): feed rows show its photos and no words. */
export const PHOTO_NOTE = '📷';
/** Ends a note whose message has words and photos, so its row knows to read the photos. */
const PHOTO_MARK = ` ${PHOTO_NOTE}`;

/** The note text for a message with these words and this many photos. */
export function noteExcerpt(body: string, photos: number): string {
  const words = excerptOf(body);
  if (photos === 0) return words;
  if (!words) return PHOTO_NOTE;
  return `${words.slice(0, EXCERPT_MAX - PHOTO_MARK.length)}${PHOTO_MARK}`;
}

/** A note's words, and whether its message has photos. */
export function readExcerpt(text: string): { excerpt: string; photos: boolean } {
  if (text === PHOTO_NOTE) return { excerpt: '', photos: true };
  if (text.endsWith(PHOTO_MARK))
    return { excerpt: text.slice(0, -PHOTO_MARK.length), photos: true };
  return { excerpt: text, photos: false };
}

/** The opening words a note keeps: one line of whitespace, cut on a word if it is long. */
export function excerptOf(body: string): string {
  const flat = body.replace(/\s+/g, ' ').trim();
  if (flat.length <= EXCERPT_MAX) return flat;
  const cut = flat.slice(0, EXCERPT_MAX - 1);
  const space = cut.lastIndexOf(' ');
  return `${space > EXCERPT_MAX / 2 ? cut.slice(0, space) : cut}…`;
}

/** Threads and posts hold comments; every other space holds a chat. */
export const inChat = (mode: CharterMode): boolean => mode !== 'thread' && mode !== 'post';

/** The type word on the quoted card. */
export function spaceKind(mode: CharterMode): string {
  const words: Partial<Record<CharterMode, string>> = {
    thread: msg('Thread'),
    post: msg('Post'),
    event: msg('Event'),
    'help-request': msg('Request'),
    proposal: msg('Proposal'),
    channel: t('Channel'),
    community: t('Community'),
  };
  return words[mode] ?? t('Project');
}
