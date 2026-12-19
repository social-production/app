/**
 * The map's links overlay settings (ADR 0154), kept on this device, and a space whose web a
 * page wants shown (a Links tab's "Show links on the map"): the shell opens the map and the
 * links layer focuses it, so no feature imports another (as `mapFocus`, ADR 0085).
 */
import { DEFAULT_LINK_PREFS, type LinkKind, type LinkPrefs } from '#lib/domain/linkWeb.ts';

const KEY = 'sp.mapLinks.v1';

function read(): LinkPrefs {
  try {
    const raw = JSON.parse(globalThis.localStorage?.getItem(KEY) ?? 'null') as Partial<LinkPrefs>;
    if (!raw) return structuredClone(DEFAULT_LINK_PREFS);
    return {
      on: !!raw.on,
      past: !!raw.past,
      kinds: { ...DEFAULT_LINK_PREFS.kinds, ...(raw.kinds ?? {}) },
    };
  } catch {
    return structuredClone(DEFAULT_LINK_PREFS);
  }
}

export const mapLinks = $state<{
  prefs: LinkPrefs;
  focus: string | null;
  token: number;
  /** Spaces with at least one link, so a pin's card can offer "Links". */
  linked: string[];
}>({
  prefs: read(),
  focus: null,
  token: 0,
  linked: [],
});

function save(): void {
  try {
    globalThis.localStorage?.setItem(KEY, JSON.stringify(mapLinks.prefs));
  } catch {
    // private mode: the settings last this visit
  }
}

export function setLinksOn(on: boolean): void {
  mapLinks.prefs.on = on;
  if (!on) mapLinks.focus = null;
  save();
}

export function setLinkKind(kind: LinkKind, on: boolean): void {
  mapLinks.prefs.kinds[kind] = on;
  save();
}

export function setPastLinks(on: boolean): void {
  mapLinks.prefs.past = on;
  save();
}

/** Turn links on and focus `id`'s web (the caller opens the map on its place). */
export function showLinksOf(id: string): void {
  mapLinks.prefs.on = true;
  mapLinks.focus = id;
  mapLinks.token = Date.now();
  save();
}

export function clearLinkFocus(): void {
  mapLinks.focus = null;
}
