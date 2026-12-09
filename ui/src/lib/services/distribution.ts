import type { DistributionView, ShareRule } from '#lib/domain/distribution.ts';
import {
  callCell,
  hashToString,
  stringToHash,
  type ActionHash,
  type AgentPubKey,
} from '#lib/holo/index.ts';

import { cellFor, type ProjectRef } from './projects.ts';

/** governance `DistributionView` as it comes over the wire (times in microseconds). */
interface DistributionWire {
  batch: ActionHash;
  rule: ShareRule;
  item: string;
  unit: string;
  amount: number;
  each: number;
  durable: boolean;
  holder: ActionHash | null;
  rotation: boolean;
  in_stock: number;
  gone_off: boolean;
  waiting: number;
  on_list: boolean;
  hand_out: { activity: ActionHash; title: string; starts_at: number; ends_at: number } | null;
  order: AgentPubKey[];
  given: number;
  decided: boolean;
  received: AgentPubKey[];
  missed: AgentPubKey[];
  ticks: {
    tick: ActionHash;
    who: AgentPubKey;
    by: AgentPubKey;
    amount: number;
    disputed: boolean;
    mine: boolean;
    can_dispute: boolean;
    my_dispute: boolean;
    returned: boolean;
  }[];
  hands_out: boolean;
  share: number;
  left: number | null;
  spare: number | null;
  walk_ups: number;
}

const governance = async <T>(project: ProjectRef, fn: string, payload?: unknown): Promise<T> =>
  callCell<T>(await cellFor(project), 'governance', fn, payload);

/** A batch in stock: its method, its list and the hand-out serving it now (ADR 0141). */
export async function distributionOf(
  project: ProjectRef,
  batch: string,
): Promise<DistributionView | null> {
  const w = await governance<DistributionWire | null>(project, 'distribution', stringToHash(batch));
  return w && viewOf(w);
}

function viewOf(w: DistributionWire): DistributionView {
  return {
    batch: hashToString(w.batch),
    rule: w.rule,
    item: w.item,
    unit: w.unit,
    amount: w.amount,
    rotation: w.rotation,
    each: w.each,
    durable: w.durable,
    holder: w.holder ? hashToString(w.holder) : null,
    inStock: w.in_stock,
    goneOff: w.gone_off,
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
    ticks: w.ticks.map((k) => ({
      tick: hashToString(k.tick),
      who: hashToString(k.who),
      by: hashToString(k.by),
      amount: k.amount,
      disputed: k.disputed,
      mine: k.mine,
      canDispute: k.can_dispute,
      myDispute: k.my_dispute,
      returned: k.returned,
    })),
    handsOut: w.hands_out,
    share: w.share,
    left: w.left,
    spare: w.spare,
    walkUps: w.walk_ups,
  };
}

/** "I'd like one": join a batch's interest list. */
export async function claimShare(project: ProjectRef, batch: string): Promise<void> {
  await governance<ActionHash>(project, 'claim_share', stringToHash(batch));
}

/** Leave a batch's interest list. */
export async function withdrawShare(project: ProjectRef, batch: string): Promise<void> {
  await governance<null>(project, 'withdraw_share', stringToHash(batch));
}

/** Where a tick happens: a batch at a hand-out activity. */
export interface HandOutRef {
  project: ProjectRef;
  batch: string;
  activity: string;
}

/** Tick someone off at a hand-out (yourself, or anyone when you took a role there): they
 * received one of the batch, or `amount`, and leave its list. */
export async function markReceived(
  at: HandOutRef,
  agent: string,
  amount: number | null,
): Promise<void> {
  await governance<ActionHash>(at.project, 'hand_over', {
    batch: stringToHash(at.batch),
    activity: stringToHash(at.activity),
    agent: stringToHash(agent),
    amount,
  });
}

/** Undo your own tick. */
export async function undoReceived(at: HandOutRef, agent: string): Promise<void> {
  await governance<null>(at.project, 'undo_hand_over', {
    activity: stringToHash(at.activity),
    batch: stringToHash(at.batch),
    agent: stringToHash(agent),
  });
}

const disputeInput = (at: HandOutRef, tick: string) => ({
  activity: stringToHash(at.activity),
  tick: stringToHash(tick),
});

/** "That didn't happen": dispute a tick. */
export async function disputeTick(at: HandOutRef, tick: string): Promise<void> {
  await governance<ActionHash>(at.project, 'dispute_hand_over', disputeInput(at, tick));
}

/** Withdraw your own dispute. */
export async function undoDispute(at: HandOutRef, tick: string): Promise<void> {
  await governance<null>(at.project, 'undo_dispute', disputeInput(at, tick));
}

/** A lent thing came back (ADR 0144): whoever took a role at the hand-out under way takes it. */
export async function takeBack(at: HandOutRef, tick: string): Promise<void> {
  await governance<ActionHash>(at.project, 'take_back', disputeInput(at, tick));
}
