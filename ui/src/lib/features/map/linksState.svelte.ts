/**
 * The map's links overlay (ADR 0154): loads `/index/links` while links are on, works out the
 * lines (`domain/linkWeb.ts`) and hands them to the map. Lines to a space with no place run
 * to its chip in the "Online" tray, so they are re-placed whenever the camera moves.
 */
import {
  directCount,
  linkLines,
  pinSpace,
  trayNodes,
  type LinkLine,
  type LinkNode,
  type LinksPage,
} from '#lib/domain/linkWeb.ts';
import type { MapLinkLine } from '#lib/maps/adapter.ts';
import { listMapLinks } from '#lib/services/mapLinks.ts';
import { clearLinkFocus, mapLinks } from '#lib/stores/mapLinks.svelte.ts';

import type { MapPanelState } from './panelState.svelte.ts';
import type { MapView } from './mapView.ts';

const REFRESH_MS = 60_000;

export class LinksState {
  page = $state<LinksPage | null>(null);
  grown = $state<readonly string[]>([]);
  whole = $state(false);
  /** Bumped on every camera move: which pins are on screen changes the lines shown. */
  camera = $state(0);
  error = $state('');
  /** The tray's chips by space id, for placing their lines. */
  chips: Record<string, HTMLElement | undefined> = {};

  constructor(
    private readonly s: MapPanelState,
    private readonly view: MapView,
  ) {}

  get on(): boolean {
    return mapLinks.prefs.on;
  }

  get focus(): LinkNode | null {
    const id = mapLinks.focus;
    return (id && this.page?.nodes.find((n) => n.id === id)) || null;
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

  get tray(): LinkNode[] {
    return this.page ? trayNodes(this.page, this.shown) : [];
  }

  get direct(): number {
    const id = mapLinks.focus;
    return this.page && id ? directCount(this.page, mapLinks.prefs, id) : 0;
  }

  /** Load now and every minute while on; returns the stop. */
  start(): () => void {
    let stopped = false;
    const load = async (): Promise<void> => {
      try {
        const page = await listMapLinks(mapLinks.prefs.past);
        if (!stopped) [this.page, this.error] = [page, ''];
      } catch (e) {
        if (!stopped) this.error = e instanceof Error ? e.message : String(e);
      }
    };
    void load();
    const timer = setInterval(() => void load(), REFRESH_MS);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }

  /** A pin tapped while a web is shown grows the web by that space's links. */
  tapped(markerId: string | null): void {
    if (!markerId || !mapLinks.focus || !this.page) return;
    const item = this.s.allItems.find((i) => i.id === markerId);
    const id = pinSpace(item?.href) ?? markerId;
    if (id === mapLinks.focus || this.grown.includes(id)) return;
    if (this.page.nodes.some((n) => n.id === id)) this.grown = [...this.grown, id];
  }

  close(): void {
    clearLinkFocus();
    this.grown = [];
    this.whole = false;
  }

  /** Where a space is drawn: its place, or its tray chip under the camera now. */
  private where(id: string, box: DOMRect | undefined): [number, number] | null {
    const node = this.page?.nodes.find((n) => n.id === id);
    if (!node) return null;
    if (node.latitude != null && node.longitude != null) return [node.longitude, node.latitude];
    const chip = this.chips[id]?.getBoundingClientRect();
    if (!chip || !box) return null;
    const x = chip.left + chip.width / 2 - box.left;
    const y = chip.top + chip.height / 2 - box.top;
    return this.view.adapter?.unproject?.(x, y) ?? null;
  }

  /**
   * The spaces whose pins are on the map and on screen now. With every link shown (no web
   * asked for), a line is drawn only when both its pins can be seen (owner, 19 Dec); a space
   * with no place counts as seen, in the tray. `null`: no filter (a web was asked for).
   */
  private seen(): Record<string, true> | null {
    if (mapLinks.focus) return null;
    const b = this.view.adapter?.bounds?.();
    const out: Record<string, true> = {};
    for (const i of this.s.allItems) {
      const inside =
        !b ||
        (i.longitude >= b[0] && i.latitude >= b[1] && i.longitude <= b[2] && i.latitude <= b[3]);
      if (inside) out[pinSpace(i.href) ?? i.id] = true;
    }
    return out;
  }

  private visible(id: string, seen: Record<string, true> | null): boolean {
    if (!seen || seen[id]) return true;
    const node = this.page?.nodes.find((n) => n.id === id);
    return !!node && (node.latitude == null || node.longitude == null);
  }

  /** Send the lines to the map. */
  draw(container: HTMLElement | undefined): void {
    const box = container?.getBoundingClientRect();
    const out: MapLinkLine[] = [];
    for (const { edge, tone } of this.shown) {
      const from = this.where(edge.a, box);
      const to = this.where(edge.b, box);
      if (from && to) out.push({ from, to, kind: edge.kind, tone, active: edge.active });
    }
    this.view.adapter?.setLinks?.(out);
  }
}
