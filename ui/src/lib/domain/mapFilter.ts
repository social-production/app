/**
 * The map's "Show" and "Whose" filters (owner, 2026-12-09): several types at once, and only
 * what you belong to. The gateway filters one type itself; several, and "Whose", are kept here.
 */
import type { MapMarkerItem, MarkerEntity } from './mapMarkers.ts';
import type { ProjectCard } from './projects.ts';

export type MapWhose = 'all' | 'scopes' | 'member';

/** `entityFilter` as stored: `all`, one type, or several joined by commas. */
export const mapTypes = (filter: string): string[] =>
  filter === 'all' ? [] : filter.split(',').filter(Boolean);

/** The filter the gateway gets: one type it can apply, else everything. */
export const gatewayFilter = (filter: string): string => {
  const types = mapTypes(filter);
  return types.length === 1 ? (types[0] ?? 'all') : 'all';
};

/** Tapping a type pill: Everything on its own; the last type off goes back to Everything. */
export function toggleMapType(filter: string, value: string): string {
  if (value === 'all') return 'all';
  const types = mapTypes(filter);
  const next = types.includes(value) ? types.filter((v) => v !== value) : [...types, value];
  return next.length === 0 ? 'all' : next.join(',');
}

const TYPE_OF: Record<Exclude<MarkerEntity, 'activity'>, string> = {
  event: 'events',
  meetup: 'meetups',
  project: 'projects',
  help_request: 'help_requests',
};

function typeOf(item: MapMarkerItem, byId: Map<string, MapMarkerItem>): string {
  if (item.entityType !== 'activity') return TYPE_OF[item.entityType];
  const parent = item.parentId ? byId.get(item.parentId) : undefined;
  if (parent && parent.entityType !== 'activity') return TYPE_OF[parent.entityType];
  return item.activitySource === 'event' ? 'events' : 'projects';
}

export interface Belonging {
  /** Network seeds of the projects, events and requests you're in. */
  seeds: Set<string>;
  /** `#channel` and `@community` tags of the spaces you joined. */
  tags: Set<string>;
}

export function keepMapItems(
  items: MapMarkerItem[],
  filter: string,
  whose: MapWhose,
  cards: Record<string, ProjectCard>,
  mine: Belonging,
): MapMarkerItem[] {
  const types = mapTypes(filter);
  const byId = new Map(items.map((i) => [i.id, i]));
  return items.filter((item) => {
    if (types.length > 1 && !types.includes(typeOf(item, byId))) return false;
    if (whose === 'all') return true;
    const card = cards[item.id] ?? (item.parentId ? cards[item.parentId] : undefined);
    if (!card) return false;
    if (whose === 'member') return mine.seeds.has(card.networkSeed);
    return card.tags.some((tag) => mine.tags.has(tag));
  });
}
