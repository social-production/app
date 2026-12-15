import type { DetailTabId } from '#lib/domain/projects.ts';

/**
 * Where a link into a project page lands (web's query parameters, kept so old links work):
 * - `?comment=…` opens the chat on that message;
 * - `?open=vote&voteTarget=…&voteKind=…` opens a vote: edits and updates vote in the Details
 *   tab's dock, plans open their own sheet in Take part, everything else votes in Take part;
 * - `?activity=…` opens Take part on that activity (ADR 0056);
 * - `?linkRequest=…` opens the Links tab on that request;
 * - `?tab=…` opens a tab by name; anything else lands on Details.
 */
export interface DetailLink {
  tab: DetailTabId;
  /** The vote a link asked to open, whatever its kind. */
  voteLink: string | null;
  /** The vote belongs to the Details tab (an edit or an update). */
  detailsVote: boolean;
  /** The vote is a plan's: its sheet opens in Take part. */
  planVote: string | null;
  linkRequest: string | null;
  comment: string | null;
}

const TABS: DetailTabId[] = ['participation', 'assets', 'chat', 'links', 'history'];

export function detailLink(params: Pick<URLSearchParams, 'get'>): DetailLink {
  const voteLink = params.get('open') === 'vote' ? params.get('voteTarget') : null;
  const voteKind = params.get('voteKind') ?? '';
  const detailsVote = voteKind === 'edit' || voteKind === 'update';
  const linkRequest = params.get('linkRequest');
  const comment = params.get('comment');
  const named = params.get('tab');
  const tab: DetailTabId = comment
    ? 'chat'
    : voteLink && detailsVote
      ? 'context'
      : voteLink || params.get('activity')
        ? 'participation'
        : linkRequest
          ? 'links'
          : (TABS.find((t) => t === named) ?? 'context');
  return {
    tab,
    voteLink,
    detailsVote,
    planVote: voteKind === 'plan' ? voteLink : null,
    linkRequest,
    comment,
  };
}
