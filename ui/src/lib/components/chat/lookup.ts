/** A quick look-up over plain ids: not state, so not one of Svelte's reactive sets. */
export const lookup = (ids: string[]): ReadonlySet<string> => new Set(ids);
