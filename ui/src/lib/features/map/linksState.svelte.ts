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
  grown = $state<ReadonlySet<string>>(new Set());
  whole = $state(false);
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

  get tray(): LinkNode[] {
    return this.page ? trayNodes(this.page, this.lines) : [];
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
    if (id === mapLinks.focus || this.grown.has(id)) return;
    if (this.page.nodes.some((n) => n.id === id)) this.grown = new Set([...this.grown, id]);
  }

  close(): void {
    clearLinkFocus();
    this.grown = new Set();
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

  /** Send the lines to the map. */
  draw(container: HTMLElement | undefined): void {
    const box = container?.getBoundingClientRect();
    const out: MapLinkLine[] = [];
    for (const { edge, tone } of this.lines) {
      const from = this.where(edge.a, box);
      const to = this.where(edge.b, box);
      if (from && to) out.push({ from, to, kind: edge.kind, tone, active: edge.active });
    }
    this.view.adapter?.setLinks?.(out);
  }
}
