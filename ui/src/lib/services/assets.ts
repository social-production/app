import type { AssetItem, AssetRequestItem, FundItem, Getting } from '#lib/domain/assets.ts';
import { callCell, hashToString, type ActionHash, type AgentPubKey } from '#lib/holo/index.ts';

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
    buyer: w.receipt_by ? hashToString(w.receipt_by) : null,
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
