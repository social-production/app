import { assetVote, type AssetMotionWire } from '#lib/domain/assetVotes.ts';
import type { Proposal, ProposalKind, VoteChoice } from '#lib/domain/governance.ts';
import type { LeadChange } from '#lib/domain/planLeadNotifications.ts';
import type { PlanKind } from '#lib/domain/plans.ts';
import {
  callCell,
  hashToString,
  stringToHash,
  type ActionHash,
  type AgentPubKey,
} from '#lib/holo/index.ts';

import { inventory, projectFunds } from './assets.ts';
import { cellFor, type ProjectRef } from './projects.ts';
import { artIn, artOut } from './scopeImages.ts';

type KindWire =
  | Exclude<ProposalKind, { Phase: unknown } | { RemoveMember: unknown }>
  | { Phase: { to: string; plan: ActionHash | null; reason: string } }
  | { RemoveMember: { agent: AgentPubKey } }
  | { Asset: AssetMotionWire };

interface ProposalWire {
  id: ActionHash;
  author: AgentPubKey;
  kind: KindWire;
  created_at: number;
  yes: number;
  no: number;
  neutral: number;
  population: number;
  required: number;
  status: Proposal['status'];
  closed_at: number | null;
  my_vote: VoteChoice | null;
  settled: boolean;
  added: number;
  uncounted?: boolean;
  missing: number;
  challenge_until: number | null;
  can_challenge: boolean;
}

/** The name of an asset or fund a decision is about, from its hash. */
type Named = (id: unknown) => string | undefined;

/** Names for the assets and funds this project's asset decisions are about. */
async function assetNames(project: ProjectRef): Promise<Named> {
  const [items, funds] = await Promise.all([
    inventory(project).catch(() => []),
    projectFunds(project).catch(() => []),
  ]);
  const names = new Map<string, string>([
    ...items.map((a) => [a.id, a.name] as const),
    ...funds.map((f) => [f.id, f.title] as const),
  ]);
  return (id) => (id instanceof Uint8Array ? names.get(hashToString(id)) : undefined);
}

const governance = async <T>(project: ProjectRef, fn: string, payload?: unknown): Promise<T> =>
  callCell<T>(await cellFor(project), 'governance', fn, payload);

function kindOf(kind: KindWire, named: Named = () => undefined): ProposalKind {
  if ('Edit' in kind) {
    const { picture, cover, pins, ...rest } = kind.Edit as typeof kind.Edit & {
      pins?: ActionHash[] | null;
    };
    const pinned = pins ? pins.map(hashToString) : null;
    return { Edit: { ...rest, picture: artIn(picture), cover: artIn(cover), pins: pinned } };
  }
  if ('RemoveMember' in kind)
    return { RemoveMember: { agent: hashToString(kind.RemoveMember.agent) } };
  if ('Asset' in kind) return { Software: assetVote(kind.Asset, named) };
  if (!('Phase' in kind)) return kind;
  const { to, plan, reason } = kind.Phase;
  return { Phase: { to, plan: plan ? hashToString(plan) : null, reason } };
}

/**
 * Every proposal in a project except plans, links and software (they have their own boards),
 * newest first. Asset decisions (gifts, funds, requests, hand-overs) come from their own list and
 * join the same vote dock, so members can vote on them (ADR 0136).
 */
export async function listProposals(project: ProjectRef): Promise<Proposal[]> {
  const [general, assets] = await Promise.all([
    governance<ProposalWire[]>(project, 'list_proposals'),
    governance<ProposalWire[]>(project, 'asset_decisions').catch(() => []),
  ]);
  const wire = [...general, ...assets].sort((a, b) => b.created_at - a.created_at);
  const named = assets.length ? await assetNames(project) : undefined;
  return wire.map((p) => ({
    id: hashToString(p.id),
    author: hashToString(p.author),
    kind: kindOf(p.kind, named),
    createdAt: p.created_at,
    yes: p.yes,
    no: p.no,
    neutral: p.neutral,
    population: p.population,
    required: p.required,
    status: p.status,
    closedAt: p.closed_at,
    myVote: p.my_vote,
    settled: p.settled,
    added: p.added,
    uncounted: p.uncounted ?? false,
    missing: p.missing,
    challengeUntil: p.challenge_until,
    canChallenge: p.can_challenge,
  }));
}

/** Propose a change; the proposer's Yes comes with it (not for returns, as on web). A phase
 * move's plan is filled in by the zome (the current leading plan). */
export async function propose(projectId: string, kind: ProposalKind): Promise<void> {
  const wire: KindWire =
    'Phase' in kind
      ? { Phase: { to: kind.Phase.to, plan: null, reason: kind.Phase.reason } }
      : 'RemoveMember' in kind
        ? { RemoveMember: { agent: stringToHash(kind.RemoveMember.agent) } }
        : kind;
  // A scope's picture and cover travel as raw hashes (ADR 0109).
  const sent =
    'Edit' in kind
      ? {
          Edit: {
            ...kind.Edit,
            picture: artOut(kind.Edit.picture),
            cover: artOut(kind.Edit.cover),
            pins: kind.Edit.pins ? kind.Edit.pins.map(stringToHash) : null,
          },
        }
      : wire;
  await governance<ActionHash>(projectId, 'propose', sent);
}

/** Vote, or change your vote until the decision is made (ADR 0191). */
export async function castVote(
  projectId: string,
  proposal: string,
  choice: VoteChoice,
): Promise<void> {
  await governance<ActionHash>(projectId, 'vote', { proposal: stringToHash(proposal), choice });
}

/** Count the members a proposal's snapshot left out; it reopens with them (ADR 0040). */
export async function challengeCount(projectId: string, proposal: string): Promise<void> {
  await governance<ActionHash>(projectId, 'challenge', stringToHash(proposal));
}

/** Write the Outcome of a proposal its votes already decide (anyone may; validators recheck). */
export async function closeProposal(projectId: string, proposal: string): Promise<void> {
  await governance<ActionHash | null>(projectId, 'close_proposal', stringToHash(proposal));
}

interface LeadChangeWire {
  plan: ActionHash;
  author: AgentPubKey;
  kind: PlanKind;
  at: number;
  by: AgentPubKey;
}

/** Every time a plan took its kind's lead, oldest first (ADR 0072). */
export async function planLeadChanges(project: ProjectRef): Promise<LeadChange[]> {
  const wire = await governance<LeadChangeWire[]>(project, 'plan_lead_changes');
  return wire.map((c) => ({
    plan: hashToString(c.plan),
    author: hashToString(c.author),
    kind: c.kind,
    at: c.at,
    by: hashToString(c.by),
  }));
}
