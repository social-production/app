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
  /** The places whose links were shown on the way here, to go back through. */
  trail: string[];
  token: number;
  /** Spaces with at least one link, so a pin's card can offer "Links". */
  linked: string[];
}>({
  prefs: read(),
  focus: null,
  trail: [],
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

/** Turn links on and focus `id`'s web (the caller opens the map on its place). `onward`: from
 * the links already shown, so "Back" returns to them. */
export function showLinksOf(id: string, onward = false): void {
  const from = mapLinks.focus;
  mapLinks.trail = onward && from && from !== id ? [...mapLinks.trail, from] : [];
  mapLinks.prefs.on = true;
  mapLinks.focus = id;
  mapLinks.token = Date.now();
  save();
}

/** Back to the links shown before these; gives the place they are of. */
export function backLinks(): string | null {
  const id = mapLinks.trail.at(-1);
  if (!id) return null;
  mapLinks.trail = mapLinks.trail.slice(0, -1);
  mapLinks.focus = id;
  mapLinks.token = Date.now();
  return id;
}

export function clearLinkFocus(): void {
  mapLinks.focus = null;
  mapLinks.trail = [];
}
