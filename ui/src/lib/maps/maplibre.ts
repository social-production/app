/** web's MapLibre adapter (`maps/maplibre.ts` `createMapLibreAdapter`) as a class: camera,
 * radius circle, centre pin and viewport events; pins live in `Pins`, the start in `load.ts`. */
import { Marker, type GeoJSONSource, type Map as MapLibreMap } from 'maplibre-gl';
import { circlePolygon, radiusBounds, viewportRadiusKm } from './geo.ts';
import { fitPoints, onStyleReady, reveal } from './ready.ts';
import { addRadiusLayers } from './radiusLayers.ts';
import { setLinkLines } from './linkLayers.ts';
import { loadMap } from './load.ts';
import { Pins } from './pins.ts';
import { FloatingTooltip } from './tooltip.ts';
import type {
  MapAdapter,
  MapLinkLine,
  MapMarker,
  MapViewport,
  MapViewportChange,
  PinPictures,
} from './types.ts';

const RADIUS_SOURCE_ID = 'sp-radius-circle';
const EMPTY = { type: 'FeatureCollection' as const, features: [] };

export class MapLibreAdapter implements MapAdapter {
  private map: MapLibreMap | null = null;
  private readonly tooltip = new FloatingTooltip();
  private readonly pins: Pins;
  private resizeObserver: ResizeObserver | null = null;
  private onError: ((message: string) => void) | null = null;
  private viewportHandler: ((change: MapViewportChange) => void) | null = null;
  private viewportDebounce: ReturnType<typeof setTimeout> | null = null;
  private suppress = false;
  private userGesture = false;
  private centerMarker: Marker | null = null;
  private radiusReady = false;

  private onSelect: ((markerId: string | null) => void) | null = null;
  private onSpot: ((markerIds: string[]) => void) | null = null;
  private moveHandler: (() => void) | null = null;

  constructor(navigate: (href: string) => void) {
    this.pins = new Pins(() => this.map, {
      tooltip: this.tooltip,
      navigate,
      select: (id) => this.onSelect?.(id),
      selectSpot: (ids) => this.onSpot?.(ids),
    });
  }

  /** A tapped pin, or `null` for a tap on the map itself (which closes a pin's card). */
  onMarkerSelect(handler: ((markerId: string | null) => void) | null): void {
    this.onSelect = handler;
  }

  /** A tapped stack lists its spot; `label` names a stack for screen readers. */
  onSpotSelect(
    handler: ((markerIds: string[]) => void) | null,
    label?: (count: number) => string,
  ): void {
    this.onSpot = handler;
    if (label) this.pins.stackLabel = label;
  }

  setPictures(pictures: PinPictures): void {
    this.pins.setPictures(pictures);
  }

  setLinks(lines: MapLinkLine[]): void {
    this.whenStyleReady(() => this.map && setLinkLines(this.map, lines));
  }

  unproject(x: number, y: number): [number, number] | null {
    const at = this.map?.unproject([x, y]);
    return at ? [at.lng, at.lat] : null;
  }

  clustered(): readonly string[] {
    return this.pins.clustered();
  }

  bounds(): [number, number, number, number] | null {
    const b = this.map?.getBounds();
    return b ? [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()] : null;
  }

  onMove(handler: (() => void) | null): void {
    if (this.moveHandler) this.map?.off('move', this.moveHandler);
    this.moveHandler = handler;
    if (handler) this.map?.on('move', handler);
  }

  async mount(container: HTMLElement, viewport: MapViewport): Promise<void> {
    if (this.map) {
      this.resize();
      this.pins.render(this.pins.pending);
      return;
    }
    const { map, ready } = loadMap(container, viewport, (m) => this.onError?.(m));
    this.map = map;
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);
    try {
      await ready;
    } catch {
      return; // reported through onError; the partly loaded map stays
    }
    this.ensureRadiusLayers();
    this.attachViewportListeners(map);
    this.pins.render(this.pins.pending);
    this.resize();
  }

  private ensureRadiusLayers(): void {
    if (!this.map || this.radiusReady) return;
    addRadiusLayers(this.map, RADIUS_SOURCE_ID);
    this.radiusReady = true;
  }

  private whenStyleReady(task: () => void): void {
    if (this.map) onStyleReady(this.map, task);
  }

  /** Camera moves the map makes itself don't count as the person's (web's suppression). */
  private quietly(ms: number, done?: () => void): void {
    this.suppress = true;
    window.setTimeout(() => {
      this.suppress = false;
      done?.();
    }, ms);
  }

  private attachViewportListeners(map: MapLibreMap): void {
    const mark = (event?: { originalEvent?: unknown }): void => {
      if (!this.suppress && event?.originalEvent) this.userGesture = true;
    };
    map.on('movestart', mark);
    map.on('zoomstart', mark);
    map.on('moveend', () => this.scheduleViewportChange());
    map.on('click', () => this.onSelect?.(null));
    map.on('zoomend', () => {
      this.scheduleViewportChange();
      this.pins.scheduleCompactRefresh();
    });
  }

  private scheduleViewportChange(): void {
    if (this.suppress) return;
    if (this.viewportDebounce) clearTimeout(this.viewportDebounce);
    this.viewportDebounce = setTimeout(() => this.emitViewportChange(), 400);
  }

  private emitViewportChange(): void {
    const radius = this.getViewportRadiusKm();
    if (!this.map || this.suppress || !this.viewportHandler || radius == null) return;
    const center = this.map.getCenter();
    const userInitiated = this.userGesture;
    this.userGesture = false;
    this.viewportHandler({
      center: { latitude: center.lat, longitude: center.lng },
      radiusKm: radius,
      userInitiated,
    });
  }

  setMarkers(markers: MapMarker[]): void {
    this.pins.pending = markers;
    if (!this.map) return;
    this.whenStyleReady(() => {
      this.ensureRadiusLayers();
      this.pins.render(this.pins.pending);
    });
  }

  zoomBy(step: 1 | -1, event: Event): void {
    // The event marks the move as the person's, so the distance follows it.
    const by = { originalEvent: event };
    if (step > 0) this.map?.zoomIn({}, by);
    else this.map?.zoomOut({}, by);
  }

  setHighlightedMarker(markerId: string | null): void {
    this.pins.highlight(markerId);
  }

  setViewport(viewport: MapViewport): void {
    this.suppress = true;
    this.map?.jumpTo({
      center: [viewport.center.longitude, viewport.center.latitude],
      zoom: viewport.zoom,
    });
    this.resize();
    this.quietly(250);
  }

  fitToRadius(
    center: { latitude: number; longitude: number },
    radiusKm: number,
    onComplete?: () => void,
  ): void {
    const map = this.map;
    if (!map) return onComplete?.();
    this.suppress = true;
    map.fitBounds(radiusBounds(center.latitude, center.longitude, radiusKm), {
      padding: 28,
      maxZoom: radiusKm <= 25 ? 13 : radiusKm <= 100 ? 11 : radiusKm <= 500 ? 9 : 7,
      duration: 350,
    });
    map.once('moveend', () => this.quietly(300, onComplete));
  }

  /** Show every point (a links web), leaving room for the card at the bottom. */
  fitPoints(points: [number, number][], done?: () => void): void {
    if (!this.map || points.length === 0) return done?.();
    fitPoints(this.map, points, done);
  }

  getViewportRadiusKm(): number | null {
    if (!this.map) return null;
    const center = this.map.getCenter();
    const b = this.map.getBounds();
    return viewportRadiusKm(
      center.lat,
      center.lng,
      { latitude: b.getNorth(), longitude: b.getEast() },
      { latitude: b.getSouth(), longitude: b.getWest() },
    );
  }

  setRadiusCircle(center: { latitude: number; longitude: number }, radiusKm: number): void {
    this.whenStyleReady(() => {
      this.ensureRadiusLayers();
      const source = this.map?.getSource(RADIUS_SOURCE_ID) as GeoJSONSource | undefined;
      source?.setData({
        type: 'Feature',
        geometry: circlePolygon(center.latitude, center.longitude, radiusKm),
        properties: {},
      });
    });
  }

  clearRadiusCircle(): void {
    (this.map?.getSource(RADIUS_SOURCE_ID) as GeoJSONSource | undefined)?.setData(EMPTY);
  }

  setCenterMarker(center: { latitude: number; longitude: number } | null): void {
    this.centerMarker?.remove();
    this.centerMarker = null;
    if (!this.map || !center) return;
    const element = document.createElement('div');
    element.className = 'sp-map-center-marker';
    element.setAttribute('aria-hidden', 'true');
    this.centerMarker = new Marker({ element, anchor: 'center' })
      .setLngLat([center.longitude, center.latitude])
      .addTo(this.map);
  }

  centerOnMarker(markerId: string): void {
    const at = this.pins.position(markerId);
    if (!this.map || !at) return;
    this.suppress = true;
    this.map.panTo([at.longitude, at.latitude], { duration: 280 });
    this.map.once('moveend', () => this.quietly(200));
  }

  reveal(markerId: string): void {
    const at = this.pins.position(markerId);
    if (this.map && at && reveal(this.map, at)) this.quietly(500);
  }

  onViewportChange(handler: ((change: MapViewportChange) => void) | null): void {
    this.viewportHandler = handler;
  }

  resize(): void {
    const map = this.map;
    if (!map) return;
    this.suppress = true;
    map.resize();
    map.once('idle', () => {
      map.resize();
      this.quietly(300);
    });
  }

  setErrorHandler(handler: ((message: string) => void) | null): void {
    this.onError = handler;
  }

  destroy(): void {
    if (this.viewportDebounce) clearTimeout(this.viewportDebounce);
    this.tooltip.remove();
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    this.pins.destroy();
    this.centerMarker?.remove();
    this.centerMarker = null;
    this.clearRadiusCircle();
    this.map?.remove();
    this.map = null;
    this.radiusReady = false;
    this.onError = null;
    this.viewportHandler = null;
  }
}
