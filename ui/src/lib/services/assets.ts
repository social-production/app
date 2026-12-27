import type { AssetItem, AssetRequestItem, FundItem, Getting } from '#lib/domain/assets.ts';
import {
  callCell,
  hashToString,
  publicRead,
  type ActionHash,
  type AgentPubKey,
} from '#lib/holo/index.ts';

import { cellFor, publicSeedOf, type ProjectRef } from './projects.ts';

/**
 * Where a read comes from: `public` is the seed's short cache of public spaces (ADR 0157),
 * answered at once for everyone; `own` is this person's own cell, up to the minute but slow;
 * `auto` tries the cache and falls back to the cell.
 */
export type AssetsVia = 'auto' | 'own';

/** A project's assets, funds and requests (ADR 0136), from its `assets` zome. */
const own = async <T>(project: ProjectRef, fn: string, payload?: unknown): Promise<T> =>
  callCell<T>(await cellFor(project), 'assets', fn, payload);

async function read<T>(project: ProjectRef, fn: string, via: AssetsVia): Promise<T> {
  if (via === 'auto') {
    const seed = await publicSeedOf(project).catch(() => null);
    if (seed) {
      try {
        return await publicRead<T>(seed, 'assets', fn, null);
      } catch {
        // Not on the seed yet, or refused: read it ourselves.
      }
    }
  }
  return own<T>(project, fn);
}

interface AssetWire {
  id: ActionHash;
  asset: {
    name: string;
    category: string;
    counting: string;
    count: number;
    unit: string | null;
    description: string;
    place: { label: string } | null;
    photos?: Uint8Array[];
    holder: ActionHash;
    source: 'Donated' | Record<string, unknown>;
  };
  status: string;
  lent: number;
  damage_reports: number;
}

interface FundWire {
  id: ActionHash;
  fund: {
    title: string;
    description: string;
    currency: string;
    use_up: boolean;
    deadline: number;
    holder: ActionHash;
  };
  total: number;
  raised: number;
  donors: number;
  stage: string;
  band: string;
  owed: { donation: ActionHash; amount: number }[];
  receipt_by?: AgentPubKey | null;
}

interface RequestWire {
  id: ActionHash;
  request: {
    asset: ActionHash;
    count: number;
    use_up: boolean;
    from: number;
    until: number | null;
    for_user: boolean;
    note: string;
    source: ActionHash | null;
    getting?: Getting;
    for_space?: { seed: string; name: string } | null;
  };
  status: string;
  won: boolean;
  handed_over: boolean;
  author: AgentPubKey;
  sent: ActionHash | null;
  received: ActionHash | null;
  returned: ActionHash | null;
  steps?: {
    id: ActionHash;
    side: 'Sent' | 'Received' | 'Returned';
    signer: AgentPubKey;
    at: number;
    note: string;
    photos: ActionHash[];
  }[];
  state: string | null;
  days_overdue: number;
  flags: number;
  asset_name?: string;
}

const ms = (micros: number) => Math.floor(micros / 1000);

export async function inventory(
  project: ProjectRef,
  via: AssetsVia = 'auto',
): Promise<AssetItem[]> {
  const wire = await read<AssetWire[]>(project, 'inventory', via);
  return wire.map((w) => ({
    id: hashToString(w.id),
    name: w.asset.name,
    category: w.asset.category,
    counting: w.asset.counting,
    count: w.asset.count,
    unit: w.asset.unit,
    description: w.asset.description,
    placeLabel: w.asset.place?.label ?? '',
    status: w.status,
    lent: w.lent,
    damageReports: w.damage_reports,
    donated: w.asset.source === 'Donated',
    photo: w.asset.photos?.[0] ? hashToString(w.asset.photos[0]) : null,
    holderId: hashToString(w.asset.holder),
  }));
}

export async function projectFunds(
  project: ProjectRef,
  via: AssetsVia = 'auto',
): Promise<FundItem[]> {
  const wire = await read<FundWire[]>(project, 'funds', via);
  return wire.map((w) => ({
    id: hashToString(w.id),
    title: w.fund.title,
    description: w.fund.description,
    total: w.total,
    raised: w.raised,
    currency: w.fund.currency,
    donors: w.donors,
    useUp: w.fund.use_up,
    deadline: ms(w.fund.deadline),
    stage: w.stage,
    band: w.band,
    holder: hashToString(w.fund.holder),
    owed: w.owed.map((o) => ({ donation: hashToString(o.donation), amount: o.amount })),
    buyer: w.receipt_by ? hashToString(w.receipt_by) : null,
  }));
}

export async function assetRequests(
  project: ProjectRef,
  via: AssetsVia = 'auto',
): Promise<AssetRequestItem[]> {
  const wire = await read<RequestWire[]>(project, 'requests', via);
  return wire.map((w) => ({
    id: hashToString(w.id),
    asset: hashToString(w.request.asset),
    count: w.request.count,
    useUp: w.request.use_up,
    from: ms(w.request.from),
    until: w.request.until === null ? null : ms(w.request.until),
    forUser: w.request.for_user,
    note: w.request.note,
    getting: w.request.getting ?? 'Collect',
    status: w.status,
    won: w.won,
    handedOver: w.handed_over,
    mirrored: w.request.source !== null,
    custodian: hashToString(w.author),
    forSpace: w.request.for_space?.name ?? null,
    returned: w.returned ? hashToString(w.returned) : null,
    sent: w.sent ? hashToString(w.sent) : null,
    received: w.received ? hashToString(w.received) : null,
    steps: (w.steps ?? []).map((x) => ({
      id: hashToString(x.id),
      side: x.side,
      signer: hashToString(x.signer),
      at: ms(x.at),
      note: x.note,
      photos: x.photos.map(hashToString),
    })),
    state: w.state,
    daysOverdue: w.days_overdue,
    flags: w.flags,
    assetName: w.asset_name ?? '',
  }));
}
