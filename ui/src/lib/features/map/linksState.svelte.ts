/**
 * The map's links overlay (ADR 0154): loads `/index/links` while links are on, works out the
 * lines (`domain/linkWeb.ts`) and hands them to the map. A space with no place has no line on
 * the map (its links are on its Links tab, owner 19 Dec).
 */
import {
  linkedPlaces,
  linkLines,
  pinSpace,
  type LinkedPlace,
  type LinkLine,
  type LinkNode,
  type LinksPage,
} from '#lib/domain/linkWeb.ts';
import type { MapLinkLine } from '#lib/maps/adapter.ts';
import { listMapLinks } from '#lib/services/mapLinks.ts';
import { clearLinkFocus, mapLinks } from '#lib/stores/mapLinks.svelte.ts';

import type { MapPanelState } from './panelState.svelte.ts';
import { isAnother, nodeOf } from './tapped.ts';
import type { MapView } from './mapView.ts';

const REFRESH_MS = 60_000;
/** After a failed read: soon again, and it is only said once the second one fails too. */
const RETRY_MS = 6_000;
const uniq = (ids: string[]): string[] => ids.filter((x, i) => ids.indexOf(x) === i);

export class LinksState {
  page = $state<LinksPage | null>(null);
  grown = $state<readonly string[]>([]);
  whole = $state(false);
  /** Bumped on every camera move: which pins are on screen changes the lines shown. */
  camera = $state(0);
  error = $state('');

  constructor(
    private readonly s: MapPanelState,
    private readonly view: MapView,
  ) {}

  get on(): boolean {
    return mapLinks.prefs.on;
  }

  get focus(): LinkNode | null {
    return nodeOf(this.page, mapLinks.focus);
  }

  get lines(): LinkLine[] {
    if (!this.page || !this.on) return [];
    const id = mapLinks.focus;
    const focus = id ? { id, grown: this.grown, whole: this.whole } : null;
    return linkLines(this.page, mapLinks.prefs, focus);
  }

  /** The lines drawn now: with every link shown, only those whose pins are both on screen. */
  get shown(): LinkLine[] {
    void this.camera;
    const seen = this.seen();
    return this.lines.filter(
      ({ edge }) => this.visible(edge.a, seen) && this.visible(edge.b, seen),
    );
  }

  get linked(): LinkedPlace[] {
    const id = mapLinks.focus;
    return this.page && id ? linkedPlaces(this.page, mapLinks.prefs, id) : [];
  }

  /** Another pin (or a stack of them) is tapped: its own card shows in place of the links'. */
  get covered(): boolean {
    const item = this.s.allItems.find((i) => i.id === this.s.selectedId);
    return isAnother(item, mapLinks.focus) || (this.s.spotIds?.length ?? 0) > 1;
  }

  /** Load now and every minute while the map is open (a pin's card asks whether its space
   * has links even with the lines off); returns the stop. */
  start(): () => void {
    let stopped = false;
    let failed = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const load = async (): Promise<void> => {
      try {
        const page = await listMapLinks(mapLinks.prefs.past);
        if (stopped) return;
        [this.page, this.error, failed] = [page, '', 0];
        const live = page.edges.filter((e) => mapLinks.prefs.past || e.active);
        mapLinks.linked = uniq(live.flatMap((e) => [e.a, e.b]));
      } catch (e) {
        if (stopped) return;
        if (++failed === 2) this.error = e instanceof Error ? e.message : String(e);
      }
      if (!stopped) timer = setTimeout(() => void load(), failed ? RETRY_MS : REFRESH_MS);
    };
    void load();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }

  /** The links of a pin tapped while a web is shown are drawn too, in grey, while its card is
   * open. */
  tapped(markerId: string | null): void {
    const item = this.s.allItems.find((i) => i.id === markerId);
    const id = pinSpace(item?.href) ?? markerId;
    this.grown = id && isAnother(item, mapLinks.focus) ? [id] : [];
  }

  close(): void {
    clearLinkFocus();
    this.grown = [];
    this.whole = false;
    this.view.select(null);
    this.view.endWeb();
  }

  /** Every place in the web shown now, so the camera can fit them all. */
  points(): [number, number][] {
    const id = mapLinks.focus;
    if (!id) return [];
    const ids = [id, ...this.lines.flatMap(({ edge }) => [edge.a, edge.b])];
    return uniq(ids).flatMap((x) => {
      const at = this.where(x);
      return at ? [at] : [];
    });
  }

  /** Where a space is drawn: its place, or nowhere. */
  private where(id: string): [number, number] | null {
    const node = this.page?.nodes.find((n) => n.id === id);
    return node?.latitude != null && node.longitude != null
      ? [node.longitude, node.latitude]
      : null;
  }

  /**
   * The spaces whose own pins are on screen now: not off the edge, not inside a cluster's
   * count. With every link shown (no web asked for), a line is drawn only when both its pins
   * can be seen (owner, 19 Dec). `null`: no filter (a web was asked for).
   */
  private seen(): Record<string, true> | null {
    if (mapLinks.focus) return null;
    const b = this.view.adapter?.bounds?.();
    const hidden = this.view.adapter?.clustered?.() ?? [];
    const out: Record<string, true> = {};
    for (const i of this.s.allItems) {
      if (hidden.includes(i.id)) continue;
      const inside =
        !b ||
        (i.longitude >= b[0] && i.latitude >= b[1] && i.longitude <= b[2] && i.latitude <= b[3]);
      if (inside) out[pinSpace(i.href) ?? i.id] = true;
    }
    return out;
  }

  private visible(id: string, seen: Record<string, true> | null): boolean {
    return this.where(id) !== null && (!seen || !!seen[id]);
  }

  /** Send the lines to the map. */
  draw(): void {
    const out: MapLinkLine[] = [];
    for (const { edge, tone } of this.shown) {
      const from = this.where(edge.a);
      const to = this.where(edge.b);
      if (from && to) out.push({ from, to, kind: edge.kind, tone, active: edge.active });
    }
    this.view.adapter?.setLinks?.(out);
  }
}
