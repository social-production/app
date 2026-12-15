import { getContext, setContext } from 'svelte';
import type { PlaceValue } from '#lib/domain/places.ts';

/**
 * Names a spot on the map ("12 Smith Street, Fitzroy") for "Place it on the map": the shell
 * provides the gateway's reverse lookup, since components don't call services (CODE_RULES).
 */
export interface PlaceNames {
  reverse: (latitude: number, longitude: number) => Promise<PlaceValue[]>;
}

const KEY = Symbol('place-names');

export function providePlaceNames(names: PlaceNames): void {
  setContext(KEY, names);
}

/** None outside the shell: the pin then keeps the typed name, or "Pinned spot". */
export function placeNames(): PlaceNames | undefined {
  return getContext<PlaceNames | undefined>(KEY);
}
