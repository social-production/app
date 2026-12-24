import type { Proposal, VoteChoice } from './governance.ts';
import type { LinkRequest, LinkSide, LinksFrame } from './links.ts';
import type { PlanView } from './plans.ts';
import type { StockItem } from './stock.ts';
import { votedProposal, type SoftwareGovernance, type SoftwareTally } from './software.ts';

/**
 * Your answers laid over what the network says (ADR 0190): a vote that still waits for Undo, or
 * that the page hasn't read back yet, already reads as yours on every card, also when it changes an
 * earlier one (ADR 0191). Counts stay as read, and a decision that is made shows the vote it counted.
 */
export type Answers = Record<string, VoteChoice>;

const said = (open: boolean, mine: VoteChoice | null, answer: VoteChoice | undefined) =>
  (open ? (answer ?? mine) : (mine ?? answer)) ?? null;

export const proposalsAnswered = <T extends Pick<Proposal, 'id' | 'myVote' | 'status'>>(
  list: T[],
  answers: Answers,
): T[] => list.map((p) => ({ ...p, myVote: said(p.status === 'Open', p.myVote, answers[p.id]) }));

export const plansAnswered = (plans: PlanView[], answers: Answers): PlanView[] =>
  plans.map((p) => ({
    ...p,
    tally: { ...p.tally, myVote: said(p.tally.status === 'Open', p.tally.myVote, answers[p.id]) },
  }));

export function softwareAnswered(
  g: SoftwareGovernance | null,
  answers: Answers,
): SoftwareGovernance | null {
  if (!g) return null;
  const tally = (t: SoftwareTally, id: string): SoftwareTally => ({
    ...t,
    myVote: said(t.status === 'Open', t.myVote, answers[id]),
  });
  return {
    ...g,
    pullRequests: g.pullRequests.map((p) => ({ ...p, tally: tally(p.tally, votedProposal(p)) })),
    capabilityRequests: g.capabilityRequests.map((c) => ({ ...c, tally: tally(c.tally, c.id) })),
    repositoryRequests: g.repositoryRequests.map((r) => ({ ...r, tally: tally(r.tally, r.id) })),
  };
}

/** A batch's vote, or the vote that a delivery arrived. */
export const stockAnswered = (items: StockItem[], answers: Answers): StockItem[] =>
  items.map((s) => {
    const answer = answers[s.arrival?.id ?? s.id];
    return s.vote && answer ? { ...s, vote: { ...s.vote, myVote: answer } } : s;
  });

function sideAnswered(side: LinkSide, answers: Answers): LinkSide {
  if (!side.half) return side;
  const { id, status, myVote } = side.half;
  return {
    ...side,
    half: { ...side.half, myVote: said(status === 'Open', myVote, answers[id]) },
  };
}

const requestAnswered = (r: LinkRequest, answers: Answers): LinkRequest => ({
  ...r,
  thisSide: sideAnswered(r.thisSide, answers),
  otherSide: sideAnswered(r.otherSide, answers),
});

export const linksAnswered = (
  frame: LinksFrame | undefined,
  answers: Answers,
): LinksFrame | undefined =>
  frame && {
    ...frame,
    active: frame.active.map((l) => ({
      ...l,
      sever: l.sever && requestAnswered(l.sever, answers),
    })),
    pending: frame.pending.map((r) => requestAnswered(r, answers)),
  };
