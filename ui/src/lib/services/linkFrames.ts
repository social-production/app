import { t } from '#lib/i18n/index.ts';
import type { VoteChoice } from '#lib/domain/governance.ts';
import type {
  LinkHalf,
  LinkRequest,
  LinksFrame,
  ProjectLink,
  SideStatus,
} from '#lib/domain/links.ts';
import { NAME_COMING } from '#lib/domain/people.ts';
import type { Project } from '#lib/domain/projects.ts';
import { hashToString, type ActionHash, type AgentPubKey } from '#lib/holo/index.ts';

import { listedAt } from './listingSeeds.ts';

/** What the Links tab shows, from what each side's network answered (`links.ts` asks them). */

interface RequestWire {
  other: { listing: ActionHash; network_seed: string };
  relationship: string;
  summary: string;
  sever: ActionHash | null;
  source: ActionHash | null;
}

interface HalfWire {
  id: ActionHash;
  author: AgentPubKey;
  created_at: number;
  request: RequestWire;
  tally: {
    yes: number;
    no: number;
    population: number;
    required: number;
    my_vote: VoteChoice | null;
    settled: boolean;
  };
  status: SideStatus;
}

export interface SidesWire {
  network_seed: string;
  am_member: boolean;
  halves: HalfWire[];
}

interface PairWire {
  mine: HalfWire;
  theirs: HalfWire | null;
  status: SideStatus;
}

export interface ViewWire {
  active: { create: PairWire; sever: PairWire | null }[];
  historical: { create: PairWire; sever: PairWire | null }[];
  pending: PairWire[];
  past: PairWire[];
}

export interface Other {
  project: Project | null;
  amMember: boolean;
}

function half(w: HalfWire): LinkHalf {
  return {
    id: hashToString(w.id),
    author: hashToString(w.author),
    createdAt: w.created_at,
    relationship: w.request.relationship,
    summary: w.request.summary,
    yes: w.tally.yes,
    no: w.tally.no,
    population: w.tally.population,
    required: w.tally.required,
    status: w.status,
    myVote: w.tally.my_vote,
  };
}

const votable = (h: LinkHalf | null, member: boolean) => member && h?.status === 'Open';

function card(p: PairWire, here: Project, others: Map<string, Other>): LinkRequest {
  const otherId = hashToString(p.mine.request.other.listing);
  const other = others.get(otherId) ?? { project: null, amMember: false };
  const o = other.project;
  // Not read yet: the name this device knows it by, or a grey bar until it comes.
  const coming = !others.has(otherId);
  const title =
    o?.charter?.title ??
    (coming ? (listedAt(otherId)?.title ?? NAME_COMING) : t('Another project'));
  const [mine, theirs] = [half(p.mine), p.theirs ? half(p.theirs) : null];
  const proposedHere = p.mine.request.source === null;
  return {
    id: mine.id,
    sever: p.mine.request.sever !== null,
    relationship: mine.relationship,
    summary: mine.summary,
    proposedBy: proposedHere ? mine.author : (theirs?.author ?? mine.author),
    createdAt: mine.createdAt,
    status: p.status,
    proposedHere,
    target: {
      id: otherId,
      title,
      description: o?.charter?.description ?? '',
      mode: o?.charter?.mode ?? 'productive',
      stageLabel: o?.stage ?? '',
      locationLabel: o?.charter?.location_label ?? '',
      memberCount: o ? o.members.length : null,
    },
    thisSide: {
      projectId: here.id,
      projectTitle: here.charter?.title ?? '',
      half: mine,
      canVote: votable(mine, here.amMember),
    },
    otherSide: {
      projectId: otherId,
      projectTitle: title,
      half: theirs,
      canVote: votable(theirs, other.amMember),
      ...(coming ? { coming } : {}),
    },
  };
}

/** This project's own open votes, before any other project has answered. */
export function ownVotes(here: Project, mine: SidesWire, others: Map<string, Other>): LinksFrame {
  const open = mine.halves.filter((h) => h.status === 'Open' && h.request.sever === null);
  const pairs = open.map((h): PairWire => ({ mine: h, theirs: null, status: h.status }));
  return {
    active: [],
    historical: [],
    pending: pairs.map((p) => card(p, here, others)).reverse(),
    past: [],
    canPropose: here.amMember,
    waiting: linkedTo(mine),
  };
}

/** The places this side's halves name, once each. */
export const linkedTo = (mine: SidesWire): string[] => [
  ...new Set(mine.halves.map((h) => hashToString(h.request.other.listing))),
];

export function frameOf(
  view: ViewWire,
  here: Project,
  others: Map<string, Other>,
  waiting: string[],
): LinksFrame {
  const link = (l: ViewWire['active'][number]): ProjectLink => ({
    id: hashToString(l.create.mine.id),
    create: card(l.create, here, others),
    sever: l.sever ? card(l.sever, here, others) : null,
  });
  // This side said yes and the other hasn't answered: it may well be a standing link.
  const unsure = (p: PairWire): boolean =>
    p.mine.status === 'Approved' && waiting.includes(hashToString(p.mine.request.other.listing));
  return {
    active: view.active.map(link),
    historical: view.historical.map(link),
    pending: view.pending
      .filter((p) => !unsure(p))
      .map((p) => card(p, here, others))
      .reverse(),
    past: view.past.map((p) => card(p, here, others)),
    canPropose: here.amMember,
    ...(waiting.length ? { waiting } : {}),
  };
}
