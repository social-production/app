import type { AssetItem, AssetRequestItem, FundItem } from '#lib/domain/assets.ts';
import { assetRequests, inventory, projectFunds, type AssetsVia } from '#lib/services/assets.ts';

export type AssetsLoaded = [AssetItem[], FundItem[], AssetRequestItem[]];

function fetchAssets(id: string, manager: boolean, via: AssetsVia): Promise<AssetsLoaded> {
  return Promise.all([
    manager ? inventory(id, via) : Promise.resolve([]),
    projectFunds(id, via),
    assetRequests(id, via),
  ]);
}

/**
 * A project's Assets tab data. The first look takes the seed's short cache, answered at once
 * (ADR 0157); signed in, your own cell then brings it up to the minute, so a request or
 * payment you just made shows. A reload after an action reads your own cell only.
 */
export function loadAssets(
  id: string,
  opts: { manager: boolean; first: boolean; signedIn: boolean },
  take: (got: AssetsLoaded) => void,
  fail: (e: unknown) => void,
): void {
  fetchAssets(id, opts.manager, opts.first ? 'auto' : 'own').then((got) => {
    take(got);
    if (opts.signedIn && opts.first) fetchAssets(id, opts.manager, 'own').then(take, () => {});
  }, fail);
}
