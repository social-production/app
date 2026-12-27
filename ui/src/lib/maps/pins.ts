/** The pin layer (Map Redesign, owner 2026-11-17): one round pin per thing; pins closer than
 * a pin's width merge into a round count that zooms in when tapped; the selected pin stays
 * out of any count. Things at one spot (zooming can't part them) stack their heads behind one
 * pin, and a tap lists them (owner, 2026-12-02: option B). Pins show their space's picture.
 * A redraw touches only the pins that changed: replacing one under the pointer made it shrink
 * and grow again, a shake each time places, pictures or a list card's highlight arrived (owner,
 * 24 Dec 2026). */
import { plural } from '#lib/i18n/index.ts';
import { Marker, type Map as MapLibreMap } from 'maplibre-gl';
import { kindOfMarker } from '#lib/domain/kindGlyphs.ts';
import { buildClusterElement, buildMarkerElement, type PinContext } from './markerElement.ts';
import { stackOverlappingCoordinates } from './stacking.ts';
import type { MapMarker, PinPictures } from './types.ts';

const CLUSTER_PX = 42;

/** Things this close (about 10 m) are at one spot. */
const spotKey = (m: MapMarker): string => `${m.latitude.toFixed(4)}:${m.longitude.toFixed(4)}`;

interface Spot {
  members: MapMarker[];
  x: number;
  y: number;
}

/** The markers by spot, in their first member's order. */
function spotsOf(map: MapLibreMap, markers: MapMarker[]): Spot[] {
  const byKey = new Map<string, Spot>();
  for (const item of markers) {
    const key = spotKey(item);
    const spot = byKey.get(key);
    if (spot) spot.members.push(item);
    else {
      const p = map.project([item.longitude, item.latitude]);
      byKey.set(key, { members: [item], x: p.x, y: p.y });
    }
  }
  return [...byKey.values()];
}

/** Greedy screen-space clusters of spots; the spot holding `keep` stays on its own. */
function clusterOf(map: MapLibreMap, markers: MapMarker[], keep: string | null): Spot[][] {
  const clusters: Spot[][] = [];
  const holds = (spot: Spot): boolean => spot.members.some((m) => m.id === keep);
  for (const spot of spotsOf(map, markers)) {
    const near = holds(spot)
      ? undefined
      : clusters.find(
          (c) =>
            !c.some(holds) &&
            c.some((o) => (o.x - spot.x) ** 2 + (o.y - spot.y) ** 2 <= CLUSTER_PX ** 2),
        );
    if (near) near.push(spot);
    else clusters.push([spot]);
  }
  return clusters;
}

const signature = (clusters: Spot[][]): string =>
  clusters
    .map((c) =>
      c
        .flatMap((spot) => spot.members.map((m) => m.id))
        .sort()
        .join('+'),
    )
    .sort()
    .join(',');

export class Pins {
  pending: MapMarker[] = [];
  /** The pins on the map, by everything they draw. */
  private placed = new Map<string, Marker>();
  private lastKey = '';
  private refresh: ReturnType<typeof setTimeout> | null = null;
  private highlightedId: string | null = null;
  private byId = new Map<string, MapMarker>();
  private childToParent = new Map<string, string>();
  private pictures: PinPictures = {};
  /** Things drawn inside a cluster's count, not as pins of their own (the links overlay skips them). */
  private inClusters: string[] = [];
  stackLabel: (count: number) => string = (count) =>
    plural(count, '{n} thing here', '{n} things here');

  constructor(
    private readonly map: () => MapLibreMap | null,
    private readonly ctx: PinContext,
  ) {}

  /** The pin a highlighted id shows on (an activity shows on its parent's pin). */
  private selectedPin(): string | null {
    const id = this.highlightedId;
    return id ? (this.childToParent.get(id) ?? id) : null;
  }

  clear(): void {
    this.keepOnly(new Set());
    this.byId.clear();
  }

  /** Take the pins that aren't drawn any more off the map. */
  private keepOnly(keys: Set<string>): void {
    for (const [key, marker] of this.placed) {
      if (keys.has(key)) continue;
      // A removed element never says the pointer left it.
      if (marker.getElement().matches(':hover')) this.ctx.tooltip.hide();
      marker.remove();
      this.placed.delete(key);
    }
  }

  /** Keep the pin that already looks like `key`, or make it. */
  private put(key: string, drawn: Set<string>, make: () => Marker): void {
    drawn.add(key);
    if (!this.placed.has(key)) this.placed.set(key, make());
  }

  render(next: MapMarker[]): void {
    const map = this.map();
    this.pending = next;
    if (!map) return;
    this.byId.clear();
    const drawn = new Set<string>();
    const stacked = stackOverlappingCoordinates(next);
    this.childToParent = stacked.childToParentId;
    const selected = this.selectedPin();
    const clusters = clusterOf(map, stacked.markers, selected);
    this.lastKey = signature(clusters);
    this.inClusters = [];
    for (const item of stacked.markers) {
      this.byId.set(item.id, item);
      for (const child of item.children ?? []) this.byId.set(child.id, item);
    }
    for (const cluster of clusters) {
      const [only] = cluster;
      if (only && cluster.length === 1) this.placeSpot(map, only.members, selected, drawn);
      else
        this.placeCluster(
          map,
          cluster.flatMap((spot) => spot.members),
          drawn,
        );
    }
    this.keepOnly(drawn);
  }

  /** One thing, or a stack of the things at one spot with the selected one in front. */
  private placeSpot(
    map: MapLibreMap,
    members: MapMarker[],
    selected: string | null,
    drawn: Set<string>,
  ): void {
    const front = members.find((m) => m.id === selected) ?? members[0];
    if (!front) return;
    const behind = members.filter((m) => m !== front);
    const ids = [front, ...behind].map((m) => m.id);
    const highlighted = front.id === selected;
    const pictures = ids.map((id) => this.pictures[id] ?? null);
    const key = JSON.stringify([highlighted, front, behind, pictures]);
    this.put(key, drawn, () => {
      const element = buildMarkerElement(front, highlighted, this.ctx, {
        picture: this.pictures[front.id] ?? null,
        behind: behind.map((m) => ({
          kind: kindOfMarker(m),
          picture: this.pictures[m.id] ?? null,
        })),
        ...(behind.length
          ? { onTap: () => this.ctx.selectSpot(ids), label: this.stackLabel(ids.length) }
          : {}),
      });
      if (highlighted) element.style.zIndex = '50';
      return new Marker({ element, anchor: 'bottom' })
        .setLngLat([front.longitude, front.latitude])
        .addTo(map);
    });
  }

  private placeCluster(map: MapLibreMap, members: MapMarker[], drawn: Set<string>): void {
    for (const m of members) this.inClusters.push(m.id, ...(m.children ?? []).map((c) => c.id));
    const lng = members.reduce((sum, m) => sum + m.longitude, 0) / members.length;
    const lat = members.reduce((sum, m) => sum + m.latitude, 0) / members.length;
    const ids = members.map((m) => m.id).sort();
    this.put(JSON.stringify(['cluster', lng, lat, ids]), drawn, () => {
      const element = buildClusterElement(members.length, () => {
        const lngs = members.map((m) => m.longitude);
        const lats = members.map((m) => m.latitude);
        map.fitBounds(
          [
            [Math.min(...lngs), Math.min(...lats)],
            [Math.max(...lngs), Math.max(...lats)],
          ],
          { padding: 80, maxZoom: 18 },
        );
      });
      return new Marker({ element, anchor: 'center' }).setLngLat([lng, lat]).addTo(map);
    });
  }

  /** The things hidden inside a cluster's count right now. */
  clustered(): readonly string[] {
    return this.inClusters;
  }

  /** New pictures arrived: draw them. */
  setPictures(pictures: PinPictures): void {
    this.pictures = pictures;
    if (this.map() && this.pending.length > 0) this.render(this.pending);
  }

  /** After a zoom, re-render only when the clusters changed. */
  scheduleCompactRefresh(): void {
    if (this.refresh) clearTimeout(this.refresh);
    this.refresh = setTimeout(() => {
      const map = this.map();
      if (!map || this.pending.length === 0) return;
      const stacked = stackOverlappingCoordinates(this.pending);
      const key = signature(clusterOf(map, stacked.markers, this.selectedPin()));
      if (key !== this.lastKey) this.render(this.pending);
    }, 250);
  }

  highlight(markerId: string | null): void {
    this.highlightedId = markerId;
    if (this.map() && this.pending.length > 0) this.render(this.pending);
  }

  position(markerId: string): { latitude: number; longitude: number } | null {
    const item = this.byId.get(markerId);
    return item ? { latitude: item.latitude, longitude: item.longitude } : null;
  }

  destroy(): void {
    if (this.refresh) clearTimeout(this.refresh);
    this.clear();
    this.pending = [];
  }
}
