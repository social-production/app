import { msg } from '#lib/i18n/index.ts';
import type { Stance } from './projects.ts';
import type { ChatAttachment, ChatMessage } from './chat.ts';
import type { Moderation } from './moderation.ts';

/** Threads and posts (ADR 0070): commons spaces with these charter modes. */
export const THREAD_MODE = 'thread';
export const POST_MODE = 'post';

/** web's CommentSort. */
export type CommentSort = 'oldest' | 'newest' | 'top';

/** web's VoteDirection: 1 up, -1 down, 0 none. */
export type VoteDirection = -1 | 0 | 1;

/** A comment's score and the viewer's vote (the discussion zome's `VoteView`). */
export interface CommentVotes {
  count: number;
  mine: VoteDirection;
}

/** web's DetailComment: a comment with its votes and nested replies. */
export interface DiscussionComment {
  id: string;
  author: string;
  body: string;
  /** Holochain microseconds. */
  createdAt: number;
  voteCount: number;
  activeVote: VoteDirection;
  /** Its report, when someone reported it (ADR 0071 part b). */
  moderation?: Moderation;
  replies: DiscussionComment[];
  /** Its photos (up to `COMMENT_PHOTOS_MAX`, ADR 0151). */
  attachments?: ChatAttachment[];
  /** Its author edited it (ADR 0151). */
  edited?: boolean;
  /** Its author deleted it; it stays as "Comment deleted" because it has replies. */
  deleted?: boolean;
  /** Shown at once while it is written (Profiles and Comments mockups §4). */
  sending?: boolean;
}

/** Photos on one comment (owner, 17 Dec). */
export const COMMENT_PHOTOS_MAX = 4;

/** The place of a deleted comment that has replies, so they still read in context. */
function deletedComment(id: string, createdAt: number): DiscussionComment {
  return {
    id,
    author: '',
    body: '',
    createdAt,
    voteCount: 0,
    activeVote: 0,
    replies: [],
    deleted: true,
  };
}

/**
 * web-backend's `get_comments` tree: a reply nests under the comment it answers (its
 * `reply_to`); one whose original was deleted nests under a "Comment deleted" stand-in.
 * Replies keep oldest first.
 */
export function commentTree(
  messages: ChatMessage[],
  votes: Record<string, CommentVotes>,
  moderation: Record<string, Moderation> = {},
): DiscussionComment[] {
  const ordered = [...messages].sort((a, b) => a.createdAt - b.createdAt);
  const byId = new Map<string, DiscussionComment>();
  for (const m of ordered) {
    const v = votes[m.id];
    byId.set(m.id, {
      id: m.id,
      author: m.author,
      body: m.body,
      createdAt: m.createdAt,
      voteCount: v?.count ?? 0,
      activeVote: v?.mine ?? 0,
      ...((moderation[m.id] ?? m.moderation)
        ? { moderation: moderation[m.id] ?? m.moderation }
        : {}),
      ...(m.attachments?.length ? { attachments: m.attachments } : {}),
      ...(m.edited ? { edited: true } : {}),
      replies: [],
    });
  }
  const roots: DiscussionComment[] = [];
  for (const m of ordered) {
    if (m.replyTo?.deleted && !byId.has(m.replyTo.id)) {
      const stand = deletedComment(m.replyTo.id, m.createdAt);
      byId.set(stand.id, stand);
      roots.push(stand);
    }
  }
  for (const m of ordered) {
    const node = byId.get(m.id);
    const parent = m.replyTo ? byId.get(m.replyTo.id) : undefined;
    if (!node) continue;
    if (parent && parent !== node) parent.replies.push(node);
    else roots.push(node);
  }
  return roots;
}

/** web's DiscussionPanel sort (top-level comments only). */
export function sortComments(list: DiscussionComment[], mode: CommentSort): DiscussionComment[] {
  return [...list].sort((a, b) => {
    if (mode === 'top') return b.voteCount - a.voteCount || b.createdAt - a.createdAt;
    if (mode === 'newest') return b.createdAt - a.createdAt;
    return a.createdAt - b.createdAt;
  });
}

/** Every comment in the tree, replies included. */
export function countComments(list: DiscussionComment[]): number {
  return list.reduce((n, c) => n + (c.sending ? 0 : 1) + countComments(c.replies), 0);
}

/** A post's charter title (posts show none): its first line, cut to 80 characters. */
export function postTitle(body: string): string {
  const line = body.trim().split('\n')[0]?.trim() ?? '';
  return [...line].slice(0, 80).join('') || msg('Post');
}

/** A comment's vote as the feed rows' VoteStrip shows it (owner, 2026-11-24). */
export const stanceOf = (v: VoteDirection): Stance | null =>
  v === 1 ? 'Demand' : v === -1 ? 'Oppose' : null;

/** VoteStrip's choice as the comment vote it writes. */
export const directionOf = (s: Stance | null): VoteDirection =>
  s === 'Demand' ? 1 : s === 'Oppose' ? -1 : 0;

/** The comments from a top-level one down to `id` (the opened comment last), or null. */
export function commentPath(tree: DiscussionComment[], id: string): DiscussionComment[] | null {
  for (const c of tree) {
    if (c.id === id) return [c];
    const below = commentPath(c.replies, id);
    if (below) return [c, ...below];
  }
  return null;
}
