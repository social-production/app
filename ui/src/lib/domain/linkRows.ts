import { LINK_KINDS, type LinkEdge, type LinkKind, type LinksPage } from './linkWeb.ts';
import type { ProjectLink } from './links.ts';

/** One place on a Links tab: the link members voted, and what has moved between the two. */
export interface LinkRow {
  id: string;
  title: string;
  mode: string;
  kinds: LinkKind[];
  /** The voted link with its actions, once the tab's own read has it. */
  voted: ProjectLink | null;
  /** What moved, latest first. */
  moved: LinkEdge[];
  /** Whether anything between them still stands. */
  active: boolean;
  /** The latest of it all, in milliseconds. */
  at: number;
}

/**
 * Everything `id` is linked to, one row a place (drawing "Links and commons, tidied", owner
 * 23 Dec 2026: the same name was listed five times). `links` is null while the tab's own read is
 * on its way, and `waiting` lists the places it hasn't heard from yet; the index's voted links
 * show meanwhile.
 */
export function linkRows(
  id: string,
  page: LinksPage | null,
  links: ProjectLink[] | null,
  waiting: string[] = [],
): LinkRow[] {
  const rows: Record<string, LinkRow> = {};
  const rowOf = (other: string, title: string, mode: string): LinkRow =>
    (rows[other] ??= {
      id: other,
      title,
      mode,
      kinds: [],
      voted: null,
      moved: [],
      active: false,
      at: 0,
    });
  const add = (row: LinkRow, kind: LinkKind, active: boolean, at: number): void => {
    row.kinds = LINK_KINDS.filter((k) => k === kind || row.kinds.includes(k));
    row.active ||= active;
    row.at = Math.max(row.at, at);
  };
  for (const link of links ?? []) {
    const { target, createdAt } = link.create;
    const row = rowOf(target.id, target.title, target.mode);
    row.voted = link;
    add(row, 'voted', true, createdAt / 1000);
  }
  for (const edge of page?.edges ?? []) {
    if (edge.a !== id && edge.b !== id) continue;
    const other = edge.a === id ? edge.b : edge.a;
    const read = links && !waiting.includes(other);
    if (edge.kind === 'voted' && (read || !edge.active)) continue;
    const node = page?.nodes.find((n) => n.id === other);
    if (!node || other === id) continue;
    const row = rowOf(other, node.title, node.mode);
    add(row, edge.kind, edge.active, edge.at);
    if (edge.kind !== 'voted') row.moved = [...row.moved, edge].sort((x, y) => y.at - x.at);
  }
  return Object.values(rows).sort(
    (x, y) =>
      Number(y.active) - Number(x.active) || Number(!!y.voted) - Number(!!x.voted) || y.at - x.at,
  );
}
