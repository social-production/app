import {
  isActivity,
  type RegionCard,
  type RegionItem,
  type RegionQuery,
} from '#lib/domain/regionFeed.ts';
import { placeIndex } from '#lib/holo/index.ts';

import { myStances, withMine } from './myVotes.ts';

/** web's `getRegionFeedPage` against the gateway's `/index/region` (ADR 0084). */
export async function regionFeed(q: RegionQuery): Promise<{ items: RegionItem[]; total: number }> {
  const mine = myStances(); // asked with the feed, not after it
  const page = await placeIndex<{ items: RegionItem[]; total: number }>('region', {
    lat: String(q.lat),
    lon: String(q.lon),
    radius_km: String(Math.round(q.radiusKm)),
    sort: q.sort,
    window: q.window,
    filter: q.filter,
    include_online: String(q.includeOnline),
    order: q.order,
    offset: String(q.offset),
    limit: String(q.limit ?? 20),
    tzOffset: String(-new Date().getTimezoneOffset()),
  });
  const cards = withMine(
    page.items.filter((i): i is RegionCard => !isActivity(i)),
    await mine,
  );
  const byId = new Map(cards.map((c) => [c.id, c]));
  const items = page.items.map((i): RegionItem => (isActivity(i) ? i : (byId.get(i.id) ?? i)));
  return { ...page, items };
}
