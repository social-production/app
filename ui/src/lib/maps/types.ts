/** Map adapter contracts — MapLibre is an implementation detail, not a public API. */

/** web's project modes, as the gateway sends them. */
type ProjectMode = string;

export interface MapViewport {
  center: { latitude: number; longitude: number };
  zoom: number;
}

export interface MapViewportChange {
  center: { latitude: number; longitude: number };
  radiusKm: number;
  /** True when the camera moved from a drag, pinch, or wheel — not fit/resize. */
  userInitiated?: boolean;
}

export interface MapMarker {
  id: string;
  latitude: number;
  longitude: number;
  label: string;
  href?: string;
  entityType?: 'event' | 'meetup' | 'project' | 'help_request' | 'activity';
  activitySource?: 'event' | 'project' | null;
  projectMode?: ProjectMode | null;
  parentId?: string | null;
  parentTitle?: string | null;
  /** Nested activity markers rendered inside a parent pin at the same location. */
  children?: MapMarker[];
  /** Secondary status text (e.g. Accepting requests), not the primary name. */
  statusText?: string | null;
  displayLabel?: string | null;
  scheduledAt?: string | null;
  endsAt?: string | null;
  signupCount?: number | null;
  slotsNeeded?: number | null;
  committedCount?: number | null;
  minimumParticipants?: number | null;
  /** `approximate` places (requests) draw a soft halo instead of pointing at a spot. */
  precision?: string | null;
  /** A session of a meetup. */
  meetup?: boolean;
}

/** One link on the links overlay (ADR 0154): `from` → `to` as [longitude, latitude]. */
export interface MapLinkLine {
  from: [number, number];
  to: [number, number];
  /** `voted` draws solid; the automatic kinds dashed with arrows towards `to`. */
  kind: string;
  tone: 'direct' | 'far' | 'all';
  active: boolean;
}

/** Each marker's picture (its space's, or its parent's for a session), by marker id. */
export type PinPictures = Record<string, string>;

export interface MapAdapter {
  /** Mount the map into a container element. */
  mount(container: HTMLElement, viewport: MapViewport): Promise<void> | void;
  setMarkers(markers: MapMarker[]): void;
  /** One step in (1) or out (-1), as the person asked with `event`. */
  zoomBy?(step: 1 | -1, event: Event): void;
  setHighlightedMarker?(markerId: string | null): void;
  setViewport(viewport: MapViewport): void;
  fitToRadius?(
    center: { latitude: number; longitude: number },
    radiusKm: number,
    onComplete?: () => void,
  ): void;
  /** Fit the camera to `[lng, lat]` points (a links web). */
  fitPoints?(points: [number, number][], done?: () => void): void;
  getViewportRadiusKm?(): number | null;
  setRadiusCircle?(center: { latitude: number; longitude: number }, radiusKm: number): void;
  clearRadiusCircle?(): void;
  setCenterMarker?(center: { latitude: number; longitude: number } | null): void;
  /** Pan to a marker without changing zoom. */
  centerOnMarker?(markerId: string): void;
  /** Pan, if needed, so a marker shows above the card open over the map. */
  reveal?(markerId: string): void;
  onViewportChange?(handler: ((change: MapViewportChange) => void) | null): void;
  /** A tapped pin, or `null` for a tap on the map itself. */
  onMarkerSelect?(handler: ((markerId: string | null) => void) | null): void;
  /** A tapped stack: several things at one spot (their ids, front first). */
  onSpotSelect?(
    handler: ((markerIds: string[]) => void) | null,
    label?: (count: number) => string,
  ): void;
  /** Pins show their space's picture where it has one. */
  setPictures?(pictures: PinPictures): void;
  /** The links overlay's lines (ADR 0154); empty clears it. */
  setLinks?(lines: MapLinkLine[]): void;
  /** The map position under a point of its container, as [longitude, latitude]. */
  unproject?(x: number, y: number): [number, number] | null;
  /** Things drawn inside a cluster's count rather than as pins of their own. */
  clustered?(): readonly string[];
  /** The visible area as [west, south, east, north]. */
  bounds?(): [number, number, number, number] | null;
  /** Called on every camera move (the links tray redraws its lines). */
  onMove?(handler: (() => void) | null): void;
  /** Recompute map dimensions after the container becomes visible or resizes. */
  resize?(): void;
  /** Optional hook for tile/style load failures. */
  setErrorHandler?(handler: ((message: string) => void) | null): void;
  destroy(): void;
}

export type MapAdapterFactory = () => MapAdapter;
