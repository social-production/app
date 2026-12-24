import { locale, t } from '#lib/i18n/index.ts';

/**
 * What moderators did, for anyone to read (ADR 0184): child abuse material removed by one of
 * them alone, items more than half of them put back, and pull requests merged on platform
 * software after a vote. Never what was removed.
 */

/** `sp_takedown::KINDS`. */
export type TakedownKind =
  'project' | 'event' | 'request' | 'thread' | 'post' | 'comment' | 'message';

export interface Takedown {
  id: string;
  by: string;
  at: number;
  kind: TakedownKind;
  putBack: { at: number; yes: number; of: number } | null;
  /** Moderators for putting it back, of those who may decide. */
  yes: number;
  of: number;
  mine: boolean | null;
  mayVote: boolean;
}

export type BoardAct =
  | { type: 'removed'; id: string; at: number; takedown: Takedown }
  | { type: 'put-back'; id: string; at: number; takedown: Takedown }
  | {
      type: 'merged';
      id: string;
      at: number;
      by: string;
      title: string;
      yes: number;
      no: number;
      /** The software space and pull request, for its vote's link. */
      project: string;
      pullRequest: string;
    };

/** A removal, and when it was undone, as separate lines: newest first with the merges. */
export function boardActs(
  takedowns: Takedown[],
  merges: Extract<BoardAct, { type: 'merged' }>[],
): BoardAct[] {
  const acts: BoardAct[] = [...merges];
  for (const takedown of takedowns) {
    acts.push({ type: 'removed', id: takedown.id, at: takedown.at, takedown });
    if (takedown.putBack)
      acts.push({ type: 'put-back', id: `${takedown.id}:back`, at: takedown.putBack.at, takedown });
  }
  return acts.sort((a, b) => b.at - a.at);
}

/** "mara_k removed a post". Whole sentences, so each language can agree the words. */
export function removedLine(kind: TakedownKind, name: string): string {
  switch (kind) {
    case 'project':
      return t('{name} removed a project', { name });
    case 'event':
      return t('{name} removed an event', { name });
    case 'request':
      return t('{name} removed a request', { name });
    case 'thread':
      return t('{name} removed a thread', { name });
    case 'post':
      return t('{name} removed a post', { name });
    case 'comment':
      return t('{name} removed a comment', { name });
    default:
      return t('{name} removed a message', { name });
  }
}

export function putBackLine(kind: TakedownKind): string {
  switch (kind) {
    case 'project':
      return t('Moderators put a project back');
    case 'event':
      return t('Moderators put an event back');
    case 'request':
      return t('Moderators put a request back');
    case 'thread':
      return t('Moderators put a thread back');
    case 'post':
      return t('Moderators put a post back');
    case 'comment':
      return t('Moderators put a comment back');
    default:
      return t('Moderators put a message back');
  }
}

/** The urgent screen's heading for what was reported: "Post by river_w". */
export function reportedLine(kind: TakedownKind, name: string): string {
  switch (kind) {
    case 'project':
      return t('Project by {name}', { name });
    case 'event':
      return t('Event by {name}', { name });
    case 'request':
      return t('Request by {name}', { name });
    case 'thread':
      return t('Thread by {name}', { name });
    case 'post':
      return t('Post by {name}', { name });
    case 'comment':
      return t('Comment by {name}', { name });
    default:
      return t('Message by {name}', { name });
  }
}

const day = (at: Date): string => at.toDateString();

/** "Today, 2:14 pm", "Yesterday", then "21 Dec". */
export function actedAt(micros: number, now = new Date()): string {
  const at = new Date(micros / 1000);
  if (day(at) === day(now)) {
    const time = at.toLocaleTimeString(locale(), { hour: 'numeric', minute: '2-digit' });
    return t('Today, {time}', { time });
  }
  const before = new Date(now);
  before.setDate(before.getDate() - 1);
  if (day(at) === day(before)) return t('Yesterday');
  const year = at.getFullYear() === now.getFullYear() ? {} : { year: 'numeric' as const };
  return at.toLocaleDateString(locale(), { day: 'numeric', month: 'short', ...year });
}
