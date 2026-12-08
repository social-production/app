import type { DistributionView, ShareRule } from '#lib/domain/distribution.ts';
import {
  callCell,
  hashToString,
  stringToHash,
  type ActionHash,
  type AgentPubKey,
} from '#lib/holo/index.ts';

import { listPlans } from './plans.ts';
import { cellFor, type ProjectRef } from './projects.ts';

/** governance `DistributionView` as it comes over the wire. */
interface DistributionWire {
  plan: ActionHash;
  rule: ShareRule;
  item: string;
  quantity: number | null;
  closes_after: number | null;
  draw_after: number | null;
  started: number | null;
  closes: number | null;
  draw: number | null;
  rotation: boolean;
  approved: boolean;
  active: boolean;
  order: AgentPubKey[];
  given: number;
  decided: boolean;
  missed: AgentPubKey[];
  claimed: boolean;
}

const governance = async <T>(project: ProjectRef, fn: string, payload?: unknown): Promise<T> =>
  callCell<T>(await cellFor(project), 'governance', fn, payload);

/** The newest approved distribution plan with a rule, with its queue or draw (ADR 0141). */
export async function currentDistribution(project: ProjectRef): Promise<DistributionView | null> {
  const board = await listPlans(project);
  const plan = board.plans
    .filter((p) => p.approved && p.plan.kind === 'Distribution' && p.plan.distribution)
    .sort((a, b) => b.createdAt - a.createdAt)[0];
  if (!plan) return null;
  const wire = await governance<DistributionWire | null>(
    project,
    'distribution',
    stringToHash(plan.id),
  );
  if (!wire) return null;
  return {
    ...wire,
    plan: hashToString(wire.plan),
    order: wire.order.map(hashToString),
    missed: wire.missed.map(hashToString),
  };
}

/** Ask for a share: enter the draw, join the queue or signal for an equal share. */
export async function claimShare(project: ProjectRef, plan: string): Promise<void> {
  await governance<ActionHash>(project, 'claim_share', stringToHash(plan));
}

/** Take your claim back, while the rule still allows it. */
export async function withdrawShare(project: ProjectRef, plan: string): Promise<void> {
  await governance<null>(project, 'withdraw_share', stringToHash(plan));
}
