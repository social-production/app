/** Links between projects (web's Links tab, ADR 0042). Each project votes on its own half. */

import { t } from '#lib/i18n/index.ts';
import type { VoteChoice } from './governance.ts';
import type { CharterMode } from './projects.ts';

export type SideStatus = 'Open' | 'Approved' | 'Rejected';

/** One project's half of a request with its votes (web's ProjectManualLinkVoteState). */
export interface LinkHalf {
  id: string;
  author: string;
  createdAt: number;
  relationship: string;
  summary: string;
  yes: number;
  no: number;
  population: number;
  required: number;
  status: SideStatus;
  myVote: VoteChoice | null;
}

/** One side of a request: the project, its half (null until it arrives) and the viewer. */
export interface LinkSide {
  projectId: string;
  projectTitle: string;
  half: LinkHalf | null;
  /** The viewer is a member of this project and hasn't voted on this open half. */
  canVote: boolean;
  /** This side's votes are still being read (not: it has none). */
  coming?: boolean;
}

/** web's DetailLinkTargetDetail: the other project as its card shows it. */
export interface LinkTarget {
  id: string;
  title: string;
  description: string;
  mode: CharterMode;
  stageLabel: string;
  locationLabel: string;
  memberCount: number | null;
}

/** web's DetailLinkRequest, seen from this project. */
export interface LinkRequest {
  id: string;
  sever: boolean;
  relationship: string;
  summary: string;
  proposedBy: string;
  createdAt: number;
  status: SideStatus;
  /** This project's half was proposed here (web's "source"). */
  proposedHere: boolean;
  target: LinkTarget;
  thisSide: LinkSide;
  otherSide: LinkSide;
}

/** An approved link; `sever` is its open sever vote. */
export interface ProjectLink {
  id: string;
  create: LinkRequest;
  sever: LinkRequest | null;
}

/** web's DetailLinksFrameData. */
export interface LinksFrame {
  active: ProjectLink[];
  historical: ProjectLink[];
  pending: LinkRequest[];
  past: LinkRequest[];
  canPropose: boolean;
  /** Linked places whose side is still being read: links with them aren't settled here yet. */
  waiting?: string[];
}

export const LINKS_INTRO = t(
  'Use links to connect this with related projects, events and requests.',
);

function percent(half: Pick<LinkHalf, 'yes' | 'no'>): number {
  const total = half.yes + half.no;
  return total > 0 ? Math.round((half.yes / total) * 100) : 0;
}

/** web's `resultNote`; a half not received yet is an app addition (no server delivers it). */
export function resultNote(half: LinkHalf | null): string {
  if (!half) return t('Waiting for this project to receive the request.');
  if (half.status === 'Approved') return t('Approved on this side.');
  return half.status === 'Open'
    ? t('Waiting for more approvals.')
    : t('This side can no longer approve the request.');
}

/** web's `side_vote_label`. */
function sideVoteLabel(half: LinkHalf | null): string {
  return half
    ? `${percent(half)}% · ${t('{yes} yes / {no} no', { yes: half.yes, no: half.no })}`
    : `0% · ${t('{yes} yes / {no} no', { yes: 0, no: 0 })}`;
}

/** web's `sideVoteLines`: proposing project first. */
export function sideVoteLines(r: LinkRequest): string[] {
  const [source, target] = r.proposedHere ? [r.thisSide, r.otherSide] : [r.otherSide, r.thisSide];
  return [source, target].map((s) => `${s.projectTitle}: ${sideVoteLabel(s.half)}`);
}

/** web's status labels ("Open", "Approved", "Rejected"; "Sever open" while a sever runs). */
export function statusLabel(r: LinkRequest): string {
  return r.sever && r.status === 'Open' ? t('Sever open') : r.status;
}

/** Every request in a frame once: pending, past, and each link's create and sever votes. */
export function allRequests(frame: LinksFrame): LinkRequest[] {
  const links = [...frame.active, ...frame.historical];
  const all = [
    ...frame.pending,
    ...frame.past,
    ...links.flatMap((l) => (l.sever ? [l.create, l.sever] : [l.create])),
  ];
  return all.filter((r, i) => all.findIndex((s) => s.id === r.id) === i);
}

/** web-backend's `thisSideLabel` / `otherSideLabel`: "Title: 50% · 1 yes / 1 no". */
export function sideLine(side: LinkSide): string {
  return `${side.projectTitle}: ${sideVoteLabel(side.half)}`;
}
