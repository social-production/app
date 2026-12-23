import { msg, t } from '#lib/i18n/index.ts';

/**
 * The map's links overlay (ADR 0154): which links to draw and how, from `/index/links`.
 * Voted links are solid; automatic ones (something moved) dashed with an arrow. With no
 * focus every link shows in green. With a focus (a Links tab's "Show links on the map") its
 * direct links are bright, the links of the pins tapped since ("grown") grey, and the rest
 * hidden, unless the whole web is asked for.
 */

export type LinkKind = 'voted' | 'lent' | 'used' | 'produce' | 'fund';

export const LINK_KINDS: LinkKind[] = ['voted', 'lent', 'used', 'produce', 'fund'];

/** The kinds as people see them (owner, 23 Dec 2026: "don't make too many divisions"): what was
 * used up and what was produced are both simply given. */
export const LINK_GROUPS: { label: string; kinds: LinkKind[]; toUs: string }[] = [
  { label: msg('Voted'), kinds: ['voted'], toUs: msg('Voted') },
  { label: msg('Lent'), kinds: ['lent'], toUs: msg('Lent to us') },
  { label: msg('Given'), kinds: ['used', 'produce'], toUs: msg('Given to us') },
  { label: msg('Bought by a fund'), kinds: ['fund'], toUs: msg('Bought by a fund') },
];

export const linkLabel = (kind: LinkKind, toUs = false): string => {
  const group = LINK_GROUPS.find((g) => g.kinds.includes(kind));
  return group ? t(toUs ? group.toUs : group.label) : '';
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

/** A place `id` is linked to, once, with every way it is. */
export interface LinkedPlace {
  node: LinkNode;
  kinds: LinkKind[];
  /** Whether any of those links still stands. */
  active: boolean;
  /** The latest of them, in milliseconds. */
  at: number;
}

/** What `id` is linked to, one entry a place, voted links first, then the latest. */
export function linkedPlaces(page: LinksPage, prefs: LinkPrefs, id: string): LinkedPlace[] {
  const out = new Map<string, LinkedPlace>();
  for (const { edge, tone } of linkLines(page, prefs, { id, grown: [], whole: false })) {
    if (tone !== 'direct') continue;
    const other = edge.a === id ? edge.b : edge.a;
    const node = page.nodes.find((n) => n.id === other);
    if (!node || other === id) continue;
    const had = out.get(other);
    out.set(other, {
      node,
      kinds: LINK_KINDS.filter((k) => k === edge.kind || had?.kinds.includes(k)),
      active: edge.active || !!had?.active,
      at: Math.max(edge.at, had?.at ?? 0),
    });
  }
  const voted = (p: LinkedPlace): number => Number(p.kinds.includes('voted'));
  return [...out.values()].sort((x, y) => voted(y) - voted(x) || y.at - x.at);
}

/** "Members voted to link · Lent". */
export const howLinked = (link: Pick<LinkedPlace, 'kinds'>): string =>
  link.kinds
    .map((k) => (k === 'voted' ? t('Members voted to link') : linkLabel(k)))
    .filter((word, i, all) => all.indexOf(word) === i)
    .join(' · ');

/** The listing id in a pin's page address (`/projects/<id>`, `/events/<id>`, …). */
export function pinSpace(href: string | null | undefined): string | null {
  const m = /^\/(?:projects|events|help-requests|services|posts|threads)\/([^/?#]+)/.exec(
    href ?? '',
  );
  return m?.[1] ? decodeURIComponent(m[1]) : null;
}
