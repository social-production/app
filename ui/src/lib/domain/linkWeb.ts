/**
 * The map's links overlay (ADR 0154): which links to draw and how, from `/index/links`.
 * Voted links are solid; automatic ones (something moved) dashed with an arrow. With no
 * focus every link shows in green. With a focus (a Links tab's "Show links on the map") its
 * direct links are bright, the links of the pins tapped since ("grown") grey, and the rest
 * hidden, unless the whole web is asked for.
 */

export type LinkKind = 'voted' | 'lent' | 'used' | 'produce' | 'fund';

export const LINK_KINDS: LinkKind[] = ['voted', 'lent', 'used', 'produce', 'fund'];

export const LINK_KIND_LABELS: Record<LinkKind, string> = {
  voted: 'Voted links',
  lent: 'Commons lent',
  used: 'Commons given or used up',
  produce: 'Produce delivered',
  fund: 'Bought by a fund',
};

export interface LinkNode {
  id: string;
  title: string;
  mode: string;
  latitude: number | null;
  longitude: number | null;
}

export interface LinkEdge {
  /** Voted: either end. Automatic: from `a` to `b`. */
  a: string;
  b: string;
  kind: LinkKind;
  active: boolean;
  /** Milliseconds. */
  at: number;
}

export interface LinksPage {
  nodes: LinkNode[];
  edges: LinkEdge[];
}

export interface LinkPrefs {
  on: boolean;
  kinds: Record<LinkKind, boolean>;
  past: boolean;
}

export const DEFAULT_LINK_PREFS: LinkPrefs = {
  on: false,
  kinds: { voted: true, lent: true, used: true, produce: true, fund: true },
  past: false,
};

/** `direct`: the focus's own links; `far`: links further out; `all`: no focus. */
export type LinkTone = 'direct' | 'far' | 'all';

export interface LinkLine {
  edge: LinkEdge;
  tone: LinkTone;
}

export interface WebFocus {
  id: string;
  /** Pins tapped since: their links show too. */
  grown: readonly string[];
  whole: boolean;
}

/** Every space connected to `id`, however far (for "Show the whole web"). */
export function reachable(edges: LinkEdge[], id: string): Set<string> {
  const seen = new Set([id]);
  for (let added = true; added;) {
    added = false;
    for (const e of edges) {
      const [x, y] = seen.has(e.a) ? [e.a, e.b] : [e.b, e.a];
      if (seen.has(x) && !seen.has(y)) {
        seen.add(y);
        added = true;
      }
    }
  }
  return seen;
}

/** The lines to draw. */
export function linkLines(page: LinksPage, prefs: LinkPrefs, focus: WebFocus | null): LinkLine[] {
  const edges = page.edges.filter((e) => prefs.kinds[e.kind] && (prefs.past || e.active));
  if (!focus) return edges.map((edge) => ({ edge, tone: 'all' }));
  const touches = (e: LinkEdge, ids: ReadonlySet<string>): boolean => ids.has(e.a) || ids.has(e.b);
  const web = focus.whole ? reachable(edges, focus.id) : null;
  const direct = new Set([focus.id]);
  return edges.flatMap((edge): LinkLine[] => {
    if (touches(edge, direct)) return [{ edge, tone: 'direct' }];
    if (touches(edge, new Set(focus.grown)) || (web && touches(edge, web)))
      return [{ edge, tone: 'far' }];
    return [];
  });
}

/** The ends of `lines` with no place: the map's "Online" tray. */
export function trayNodes(page: LinksPage, lines: LinkLine[]): LinkNode[] {
  const ends = new Set(lines.flatMap((l) => [l.edge.a, l.edge.b]));
  return page.nodes.filter((n) => ends.has(n.id) && (n.latitude == null || n.longitude == null));
}

/** A space's direct links, for its card on the map ("5 direct links"). */
export function directCount(page: LinksPage, prefs: LinkPrefs, id: string): number {
  return linkLines(page, prefs, { id, grown: [], whole: false }).filter((l) => l.tone === 'direct')
    .length;
}

/** The listing id in a pin's page address (`/projects/<id>`, `/events/<id>`, …). */
export function pinSpace(href: string | null | undefined): string | null {
  const m = /^\/(?:projects|events|help-requests|services|posts|threads)\/([^/?#]+)/.exec(
    href ?? '',
  );
  return m?.[1] ? decodeURIComponent(m[1]) : null;
}
