import { countryCode } from './holdingGuides.ts';

/** A place that was picked for an area, which knows its country ("Australia"). */
export interface PickedArea {
  area: string;
  country: string | null;
}

/**
 * The country code of a Home area ("Fitzroy, Victoria"), for the commons. The profile keeps only
 * the words, so it comes from the last of them when that names a country, else from a place
 * picked for this very area. Two letters are left alone: DE is Germany and also Delaware.
 */
export function countryOfArea(area: string, picked: PickedArea[]): string | null {
  const words = area.trim();
  if (!words) return null;
  const last = words.split(',').at(-1)?.trim() ?? '';
  const named = last.length > 2 ? countryCode(last) : /^uk$/i.test(last) ? 'GB' : null;
  return named ?? countryCode(picked.find((p) => p.area.trim() === words)?.country);
}

/** "76, Greeves Street, Fitzroy, Melbourne, Victoria, 3065, Australia" → "Fitzroy, Melbourne": no
 * numbers, no state or country, the two smallest places left. */
export function townOf(label: string): string {
  const parts = label
    .split(',')
    .map((p) => p.trim())
    .filter((p) => p && !/^\d/.test(p));
  const local = parts.length > 3 ? parts.slice(0, -2) : parts;
  return local.slice(-2).join(', ') || label;
}
