import { pinSpace, type LinksPage } from '#lib/domain/linkWeb.ts';
import type { MapMarkerItem } from '#lib/domain/mapMarkers.ts';

/** The space a pin is about, by every id it may go by: its page's, its own, its project's. */
export const spaceIds = (item: Pick<MapMarkerItem, 'href' | 'id' | 'parentId'>): string[] =>
  [pinSpace(item.href), item.id, item.parentId].filter((id): id is string => !!id);

/** Whether a tapped pin is some other place than the one whose links are shown: then its own
 * card shows, picture, sessions and all (owner, 23 Dec 2026). */
export const isAnother = (
  item: Pick<MapMarkerItem, 'href' | 'id' | 'parentId'> | undefined,
  focus: string | null,
): boolean => !!item && !!focus && !spaceIds(item).includes(focus);

/** The pin of a linked place, if it is on the map now. */
export const pinOf = (items: MapMarkerItem[], id: string): MapMarkerItem | undefined =>
  items.find((i) => i.entityType !== 'activity' && spaceIds(i).includes(id)) ??
  items.find((i) => spaceIds(i).includes(id));

export const nodeOf = (page: LinksPage | null, id: string | null | undefined) =>
  (id && page?.nodes.find((n) => n.id === id)) || null;
