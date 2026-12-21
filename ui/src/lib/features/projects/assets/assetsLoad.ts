import { t } from '#lib/i18n/index.ts';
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
  // A read that never answers (an account still waking) would leave the tab loading forever:
  // after 15 s say so, with Try again, and still show the answer if it comes later.
  let answered = false;
  const slow = setTimeout(() => {
    if (!answered) fail(new Error(t('This is taking too long to load.')));
  }, 15_000);
  fetchAssets(id, opts.manager, opts.first ? 'auto' : 'own').then(
    (got) => {
      answered = true;
      clearTimeout(slow);
      take(got);
      if (opts.signedIn && opts.first) fetchAssets(id, opts.manager, 'own').then(take, () => {});
    },
    (e: unknown) => {
      answered = true;
      clearTimeout(slow);
      fail(e);
    },
  );
}
