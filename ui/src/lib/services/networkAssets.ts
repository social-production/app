import type { AssetItem, FundItem } from '#lib/domain/assets.ts';

import type { HoldingBody } from '#lib/domain/holding.ts';

import { managerTitle, managingBodies, type Manager } from './assetRequests.ts';
import { listHoldingBodies } from './holding.ts';
import { inventory, projectFunds } from './assets.ts';

/**
 * The network's assets and funds (ADR 0136, approved mockup "Main", 3 Dec): every asset
 * management project's inventory and funds, read from each. There are few such projects, so the
 * screen gathers them itself rather than asking an index.
 */

export interface NetworkAsset extends AssetItem {
  /** The asset management project's listing id and title. */
  manager: string;
  managerTitle: string;
  /** The holding body's legal name. */
  holder: string;
  /** Its holder is frozen: the asset is moving to another body. */
  frozen: boolean;
}

export interface NetworkFund extends FundItem {
  manager: string;
  managerTitle: string;
}

export interface ManagerRow extends Manager {
  assets: number;
  funds: number;
}

export interface NetworkAssets {
  assets: NetworkAsset[];
  funds: NetworkFund[];
  managers: ManagerRow[];
}

/** Whatever a manager can't be read for is left out, not fatal. */
async function quietly<T>(p: Promise<T[]>): Promise<T[]> {
  return p.catch(() => []);
}

/** `bodies`: the holding bodies if the caller is reading them already (the Assets page). */
export async function networkAssets(bodies?: Promise<HoldingBody[]>): Promise<NetworkAssets> {
  const managing = managingBodies(await (bodies ?? listHoldingBodies()));
  // A project's title, inventory and funds only need its id: read them side by side.
  const rows = await Promise.all(
    managing.map(async (body) => {
      const id = body.project;
      const [title, a, f] = await Promise.all([
        managerTitle(body),
        quietly(inventory(id)),
        quietly(projectFunds(id)),
      ]);
      const m: Manager = { id, title, body };
      const frozen = body.standing === 'frozen';
      return {
        assets: a.map((x) => ({
          ...x,
          manager: id,
          managerTitle: title,
          holder: body.legalName,
          holderId: body.id,
          frozen,
        })),
        funds: f.map((x) => ({ ...x, manager: id, managerTitle: title })),
        row: { ...m, assets: a.length, funds: f.length },
      };
    }),
  );
  // A fund raised by one project for another's assets is listed by both; keep it once.
  const seen = new Set<string>();
  const funds = rows
    .flatMap((r) => r.funds)
    .filter((f) => (seen.has(f.id) ? false : (seen.add(f.id), true)));
  return {
    assets: rows.flatMap((r) => r.assets).sort((a, b) => a.name.localeCompare(b.name)),
    funds: funds.sort((a, b) => a.deadline - b.deadline),
    managers: rows.map((r) => r.row).sort((a, b) => a.title.localeCompare(b.title)),
  };
}
