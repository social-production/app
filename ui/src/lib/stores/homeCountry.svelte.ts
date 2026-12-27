import type { PickedArea } from '#lib/domain/homeCountry.ts';

const KEY = 'sp_home_country';

/** The country of the place last picked as Home area on this device: the profile keeps only its
 * words ("Fitzroy, Victoria"), and the commons asks which country it is in. */
export function readHomeCountry(): PickedArea | null {
  try {
    const kept = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<PickedArea> | null;
    return typeof kept?.area === 'string' && typeof kept.country === 'string'
      ? { area: kept.area, country: kept.country }
      : null;
  } catch {
    return null;
  }
}

export function keepHomeCountry(picked: PickedArea): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(picked));
  } catch {
    // Storage can be off (private windows); the commons then can't tell the country.
  }
}
