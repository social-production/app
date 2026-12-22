import { t } from '#lib/i18n/index.ts';
import type { Distribution, ShareRule } from '#lib/domain/distribution.ts';
import type { VoteChoice } from '#lib/domain/governance.ts';
import {
  amountOf,
  useByMicros,
  type Batch,
  type BatchForm,
  type StockItem,
  type StockStatus,
} from '#lib/domain/stock.ts';
import {
  callCell,
  hashToString,
  stringToHash,
  type ActionHash,
  type AgentPubKey,
} from '#lib/holo/index.ts';

import { distributionOf } from './distribution.ts';
import { listPlans } from './plans.ts';
import { cellFor, cellOf, type ProjectRef } from './projects.ts';

/**
 * Produced batches (ADR 0141, owner 9 Dec): registering one, the stock under the Activity
 * calendar, use-by checks, and deliveries between projects (the sending project files the batch
 * and mirrors it into the receiving one, whose members vote that it arrived).
 */

interface RefWire {
  listing: ActionHash;
  network_seed: string;
}

interface BatchWire {
  item: string;
  amount: number;
  unit: string;
  photo: Uint8Array | null;
  use_by: number | null;
  method: string;
  to: { project: RefWire; name: string; service: boolean } | null;
  from: { project: RefWire; name: string; batch: ActionHash } | null;
  follows: ActionHash | null;
  each: number;
  holder: ActionHash | null;
  durable: boolean;
}

interface ArrivalWire {
  delivery: ActionHash;
  method: string;
}

interface DecisionWire {
  id: ActionHash;
  author: AgentPubKey;
  kind: { Batch: BatchWire } | { Arrival: ArrivalWire };
  created_at: number;
  yes: number;
  no: number;
  population: number;
  required: number;
  status: 'Open' | 'Passed' | 'Rejected';
  my_vote: string | null;
}

const governance = async <T>(project: ProjectRef, fn: string, payload?: unknown): Promise<T> =>
  callCell<T>(await cellFor(project), 'governance', fn, payload);

function batchOf(w: BatchWire): Batch {
  return {
    item: w.item,
    amount: w.amount,
    unit: w.unit,
    photo: w.photo ? hashToString(w.photo) : null,
    useBy: w.use_by,
    method: w.method as ShareRule | '',
    to: w.to && {
      project: hashToString(w.to.project.listing),
      seed: w.to.project.network_seed,
      name: w.to.name,
      service: w.to.service,
    },
    from: w.from && {
      project: hashToString(w.from.project.listing),
      seed: w.from.project.network_seed,
      name: w.from.name,
      batch: hashToString(w.from.batch),
    },
    follows: w.follows ? hashToString(w.follows) : null,
    each: w.each,
    holder: w.holder ? hashToString(w.holder) : null,
    durable: w.durable,
  };
}

/** The newest approved distribution plan's methods, if the project has one. */
export async function planMethods(project: ProjectRef): Promise<Distribution | null> {
  const board = await listPlans(project);
  const plan = board.plans
    .filter((p) => p.approved && p.plan.kind === 'Distribution' && p.plan.distribution)
    .sort((a, b) => b.createdAt - a.createdAt)[0];
  return plan?.plan.distribution ?? null;
}

/** Whether the receiving project said a delivery of `batch` arrived (null: can't tell now). */
async function deliveredThere(b: Batch, batch: string): Promise<boolean | null> {
  if (!b.to) return null;
  try {
    const at = await governance<number | null>(b.to.project, 'arrived_from', stringToHash(batch));
    return at !== null;
  } catch {
    return null;
  }
}

async function statusOf(w: DecisionWire, b: Batch, id: string): Promise<StockStatus> {
  if (b.from) return 'incoming';
  if (w.status === 'Open') return 'voting';
  if (w.status === 'Rejected') return 'rejected';
  if (b.method === 'deliver') return (await deliveredThere(b, id)) ? 'delivered' : 'on-the-way';
  return 'in-stock';
}

function tally(w: DecisionWire): StockItem['vote'] {
  return {
    yes: w.yes,
    no: w.no,
    required: w.required,
    population: w.population,
    myVote: w.my_vote as VoteChoice | null,
  };
}

async function itemOf(
  project: ProjectRef,
  w: DecisionWire & { kind: { Batch: BatchWire } },
  arrival: DecisionWire | undefined,
): Promise<StockItem> {
  const id = hashToString(w.id);
  const batch = batchOf(w.kind.Batch);
  let status = await statusOf(w, batch, id);
  const voting = status === 'incoming' && arrival && 'Arrival' in arrival.kind ? arrival : null;
  if (voting) status = 'arriving';
  const inStock = status === 'in-stock' || status === 'incoming';
  const view = inStock ? await distributionOf(project, id) : null;
  if (status === 'incoming' && view) status = 'in-stock';
  if (view?.goneOff) status = 'gone-off';
  const check =
    batch.useBy === null
      ? null
      : await governance<[boolean, AgentPubKey, number] | null>(
          project,
          'use_by_check',
          stringToHash(id),
        );
  return {
    id,
    batch: view && batch.from ? { ...batch, method: view.rule } : batch,
    author: hashToString(w.author),
    createdAt: w.created_at / 1000,
    status,
    vote: voting ? tally(voting) : w.status === 'Open' && !batch.from ? tally(w) : null,
    arrival:
      voting && 'Arrival' in voting.kind
        ? { id: hashToString(voting.id), method: voting.kind.Arrival.method as ShareRule }
        : null,
    view,
    check: check && { goneOff: check[0], by: hashToString(check[1]), at: check[2] },
  };
}

/** Every batch, newest first, with its vote, list or delivery state. */
export async function listStock(project: ProjectRef): Promise<StockItem[]> {
  const wire = await governance<DecisionWire[]>(project, 'batch_decisions');
  const open = new Map<string, DecisionWire>();
  for (const w of wire) {
    if ('Arrival' in w.kind && w.status === 'Open') {
      open.set(hashToString(w.kind.Arrival.delivery), w);
    }
  }
  const batches = wire.filter(
    (w): w is DecisionWire & { kind: { Batch: BatchWire } } => 'Batch' in w.kind,
  );
  const items = await Promise.all(
    batches.map((w) => itemOf(project, w, open.get(hashToString(w.id)))),
  );
  return items.sort((a, b) => b.createdAt - a.createdAt);
}

export interface Here {
  id: string;
  seed: string;
  name: string;
}

/** Register a batch (with the proposer's Yes); a delivery is mirrored into the project it goes
 * to, whose members vote that it arrived. `photo` is a `putScopeImage` hash. */
export async function proposeBatch(here: Here, f: BatchForm, photo: string | null): Promise<void> {
  const amount = amountOf(f.amount);
  if (amount === null || f.method === '') throw new Error(t('Say how much, and how it’s shared.'));
  const to = f.method === 'deliver' && f.to ? await cellOf(f.to.id) : null;
  const wire = (method: string, from: BatchWire['from']): BatchWire => ({
    item: f.item.trim(),
    amount,
    unit: f.unit.trim(),
    photo: photo ? stringToHash(photo) : null,
    use_by: useByMicros(f.useBy),
    method,
    to:
      to && f.to && !from
        ? {
            project: { listing: stringToHash(f.to.id), network_seed: to.seed },
            name: f.to.name,
            service: f.service,
          }
        : null,
    from,
    follows: !from && f.follows ? stringToHash(f.follows) : null,
    each: amountOf(f.each) ?? 1,
    holder: f.holder ? stringToHash(f.holder) : null,
    durable: f.durable,
  });
  const id = await governance<ActionHash>(here.id, 'propose', { Batch: wire(f.method, null) });
  if (f.to && f.method === 'deliver') {
    const from = {
      project: { listing: stringToHash(here.id), network_seed: here.seed },
      name: here.name,
      batch: id,
    };
    await governance<ActionHash>(f.to.id, 'propose', { Batch: wire('', from) });
  }
}

/** A member checks a batch past its use-by date. */
export async function checkUseBy(project: ProjectRef, batch: string, goneOff: boolean) {
  await governance<ActionHash>(project, 'check_use_by', {
    batch: stringToHash(batch),
    gone_off: goneOff,
  });
}

/** A member here proposes a delivery arrived, and how it is shared; members vote on it. */
export async function markArrived(project: ProjectRef, batch: string, method: ShareRule) {
  await governance<ActionHash>(project, 'propose', {
    Arrival: { delivery: stringToHash(batch), method },
  });
}
