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

/** governance `DistributionView` as it comes over the wire (times in microseconds). */
interface DistributionWire {
  plan: ActionHash;
  rule: ShareRule;
  item: string;
  quantity: number | null;
  rotation: boolean;
  approved: boolean;
  waiting: number;
  on_list: boolean;
  hand_out: { activity: ActionHash; title: string; starts_at: number; ends_at: number } | null;
  order: AgentPubKey[];
  given: number;
  decided: boolean;
  received: AgentPubKey[];
  missed: AgentPubKey[];
}

const governance = async <T>(project: ProjectRef, fn: string, payload?: unknown): Promise<T> =>
  callCell<T>(await cellFor(project), 'governance', fn, payload);

/** The newest approved distribution plan with a rule: its list and hand-out (ADR 0141). */
export async function currentDistribution(project: ProjectRef): Promise<DistributionView | null> {
  const board = await listPlans(project);
  const plan = board.plans
    .filter((p) => p.approved && p.plan.kind === 'Distribution' && p.plan.distribution)
    .sort((a, b) => b.createdAt - a.createdAt)[0];
  if (!plan) return null;
  const w = await governance<DistributionWire | null>(
    project,
    'distribution',
    stringToHash(plan.id),
  );
  if (!w) return null;
  return {
    plan: hashToString(w.plan),
    rule: w.rule,
    item: w.item,
    quantity: w.quantity,
    rotation: w.rotation,
    approved: w.approved,
    waiting: w.waiting,
    onList: w.on_list,
    handOut: w.hand_out && {
      activity: hashToString(w.hand_out.activity),
      title: w.hand_out.title,
      startsAt: w.hand_out.starts_at,
      endsAt: w.hand_out.ends_at,
    },
    order: w.order.map(hashToString),
    given: w.given,
    decided: w.decided,
    received: w.received.map(hashToString),
    missed: w.missed.map(hashToString),
  };
}

/** "I'd like one": join the plan's interest list. */
export async function claimShare(project: ProjectRef, plan: string): Promise<void> {
  await governance<ActionHash>(project, 'claim_share', stringToHash(plan));
}

/** Leave the interest list. */
export async function withdrawShare(project: ProjectRef, plan: string): Promise<void> {
  await governance<null>(project, 'withdraw_share', stringToHash(plan));
}

const handOver = (activity: string, agent: string) => ({
  activity: stringToHash(activity),
  agent: stringToHash(agent),
});

/** Tick someone off at a hand-out: they received one and leave the list. */
export async function markReceived(
  project: ProjectRef,
  activity: string,
  agent: string,
): Promise<void> {
  await governance<ActionHash>(project, 'hand_over', handOver(activity, agent));
}

/** Undo your own tick. */
export async function undoReceived(
  project: ProjectRef,
  activity: string,
  agent: string,
): Promise<void> {
  await governance<null>(project, 'undo_hand_over', handOver(activity, agent));
}
