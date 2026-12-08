import type { AssetItem, FundItem } from '#lib/domain/assets.ts';

import { assetManagers, type Manager } from './assetRequests.ts';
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

export async function networkAssets(): Promise<NetworkAssets> {
  const managers = await assetManagers();
  const rows = await Promise.all(
    managers.map(async (m) => {
      const [a, f] = await Promise.all([quietly(inventory(m.id)), quietly(projectFunds(m.id))]);
      const frozen = m.body.standing === 'frozen';
      return {
        assets: a.map((x) => ({
          ...x,
          manager: m.id,
          managerTitle: m.title,
          holder: m.body.legalName,
          frozen,
        })),
        funds: f.map((x) => ({ ...x, manager: m.id, managerTitle: m.title })),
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
    managers: rows.map((r) => r.row),
  };
}
