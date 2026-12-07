import type { AssetItem, AssetRequestItem, FundItem } from '#lib/domain/assets.ts';
import { callCell, hashToString, type ActionHash } from '#lib/holo/index.ts';

import { cellFor, type ProjectRef } from './projects.ts';

/** A project's assets, funds and requests (ADR 0136), from its `assets` zome. */
const assets = async <T>(project: ProjectRef, fn: string, payload?: unknown): Promise<T> =>
  callCell<T>(await cellFor(project), 'assets', fn, payload);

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
  };
  status: string;
  won: boolean;
  handed_over: boolean;
}

const ms = (micros: number) => Math.floor(micros / 1000);

export async function inventory(project: ProjectRef): Promise<AssetItem[]> {
  const wire = await assets<AssetWire[]>(project, 'inventory', null);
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
  }));
}

export async function projectFunds(project: ProjectRef): Promise<FundItem[]> {
  const wire = await assets<FundWire[]>(project, 'funds', null);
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
  }));
}

export async function assetRequests(project: ProjectRef): Promise<AssetRequestItem[]> {
  const wire = await assets<RequestWire[]>(project, 'requests', null);
  return wire.map((w) => ({
    id: hashToString(w.id),
    asset: hashToString(w.request.asset),
    count: w.request.count,
    useUp: w.request.use_up,
    from: ms(w.request.from),
    until: w.request.until === null ? null : ms(w.request.until),
    forUser: w.request.for_user,
    note: w.request.note,
    status: w.status,
    won: w.won,
    handedOver: w.handed_over,
    mirrored: w.request.source !== null,
  }));
}
