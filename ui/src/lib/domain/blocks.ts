/** A person you blocked (ADR 0133), and when (milliseconds). */
export interface BlockRow {
  agent: string;
  at: number;
}

/** Items by blocked authors, folded away: what's shown and how many were folded. */
export function foldBlocked<T>(
  items: T[],
  author: (item: T) => string,
  blocked: Set<string>,
): { shown: T[]; folded: number } {
  if (!blocked.size) return { shown: items, folded: 0 };
  const shown = items.filter((i) => !blocked.has(author(i)));
  return { shown, folded: items.length - shown.length };
}

/**
 * A chat your app turns away (ADR 0133): a direct chat with someone you blocked, or a group a
 * blocked person invited you to after you blocked them.
 */
export function chatTurnedAway(
  chat: { kind: string; creator: string; members: string[]; invitedAt: number },
  me: string,
  blocked: Map<string, number>,
): boolean {
  if (!blocked.size) return false;
  if (chat.kind === 'direct') return chat.members.some((m) => m !== me && blocked.has(m));
  const since = blocked.get(chat.creator);
  return since !== undefined && chat.invitedAt >= since;
}
