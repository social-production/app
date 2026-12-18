import { getContext, setContext } from 'svelte';

import type { DiscussionComment } from '#lib/domain/discussions.ts';

/**
 * Edit and Delete on your own comments (ADR 0151). The discussion panel provides them from its
 * page's handlers; each comment's ⋮ menu reads them (only its author sees the rows).
 */
export interface CommentActions {
  edit: (comment: DiscussionComment) => void;
  remove: (comment: DiscussionComment) => void;
}

const KEY = Symbol('comment-actions');

export function provideCommentActions(actions: CommentActions): void {
  setContext(KEY, actions);
}

export function commentActions(): CommentActions | undefined {
  return getContext<CommentActions | undefined>(KEY);
}
