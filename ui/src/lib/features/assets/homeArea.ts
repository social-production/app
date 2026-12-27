import { countryOfArea } from '#lib/domain/homeCountry.ts';
import { getPerson, myAgent } from '#lib/services/people.ts';
import { readDefaultLocation } from '#lib/stores/defaultLocation.svelte.ts';
import { readHomeCountry } from '#lib/stores/homeCountry.svelte.ts';

export interface HomeArea {
  /** Your profile's Home area; empty when you added none. */
  area: string;
  /** Its country's code, when it can be told. */
  country: string | null;
}

/**
 * Where you live, for the commons: the Home area on your profile, the one people are asked to
 * add. Its country comes from picking it here, or from the starting place of Region and the map
 * when that is the same town.
 */
export async function homeArea(): Promise<HomeArea> {
  const me = await myAgent();
  const area = (await getPerson(me)).profile?.home_area.trim() ?? '';
  const start = readDefaultLocation(me)?.place;
  const town = area.split(',')[0]?.trim() ?? '';
  const same = !!town && start?.displayLabel.split(',')[0]?.trim() === town;
  const picked = [readHomeCountry(), same ? { area, country: start?.country ?? null } : null];
  return {
    area,
    country: countryOfArea(
      area,
      picked.filter((p) => p !== null),
    ),
  };
}
