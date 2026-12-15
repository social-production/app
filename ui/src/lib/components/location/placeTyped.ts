import type { PlaceValue } from '#lib/domain/places.ts';

/**
 * Where a portaled suggestion list sits: above the field when it fits, else below, inside the
 * window (web's LocationPicker).
 */
export function listStyleFor(trigger: DOMRect, menu: DOMRect): string {
  const left = Math.max(8, Math.min(trigger.left, window.innerWidth - trigger.width - 8));
  let top = trigger.top - menu.height - 4;
  if (top < 8) top = trigger.bottom + 4;
  top = Math.max(8, Math.min(top, window.innerHeight - menu.height - 8));
  return `top: ${top}px; left: ${left}px; width: ${trigger.width}px;`;
}

/**
 * A typed place name with no picked result gets the search's first hit as its spot, so it
 * still shows on the map; the name stays as typed and the spot counts as approximate
 * (walkthrough, 2026-12-15). Nothing found, or the search fails: it stays a name only.
 */
export async function locateTyped(
  label: string,
  search: (query: string, limit: number) => Promise<PlaceValue[]>,
): Promise<PlaceValue | null> {
  const hit = (await search(label, 1).catch(() => []))[0];
  if (!hit || hit.latitude == null || hit.longitude == null || hit.isOnline) return null;
  return { ...hit, mode: 'physical', displayLabel: label, precision: 'approximate' };
}

/** A spot dropped on the map, named from the map (owner, 2026-12-15). */
export function pinnedPlace(
  value: PlaceValue,
  spot: { latitude: number; longitude: number },
  named: PlaceValue | null,
  fallbackLabel: string,
): PlaceValue {
  return {
    ...value,
    mode: 'physical',
    isOnline: false,
    displayLabel: pinnedLabel(value, named, fallbackLabel),
    region: named?.region ?? value.region,
    country: named?.country ?? value.country,
    providerPlaceId: null,
    latitude: spot.latitude,
    longitude: spot.longitude,
    precision: 'exact',
  };
}

/** A pinned spot's name: the map's own name for it ("12 Smith Street, Fitzroy"), after a name
 * the person typed that the search couldn't find ("Bob's shed, 12 Smith Street, Fitzroy"). */
function pinnedLabel(value: PlaceValue, named: PlaceValue | null, fallback: string): string {
  const typed = value.displayLabel.trim();
  const found = named?.displayLabel.trim() ?? '';
  if (!found) return typed || fallback;
  const ownName = value.latitude == null || value.precision === 'approximate';
  return typed && ownName && !found.startsWith(typed) ? `${typed}, ${found}` : found;
}
