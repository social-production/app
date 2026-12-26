/**
 * The map panel's state (web's `MapPanel.svelte` variables): the anchor place, filters, the
 * results, and the layout flags. `MapView` drives the map from it, `MarkerLoader` fills it.
 */
import { t } from '#lib/i18n/index.ts';
import type { MapWhose } from '#lib/domain/mapFilter.ts';
import { emptyPlaceValue, type PlaceValue } from '#lib/domain/places.ts';
import type { MapMarkerItem } from '#lib/domain/mapMarkers.ts';
import type { RegionCard } from '#lib/domain/regionFeed.ts';
import { writeMapPreferences } from '#lib/stores/mapPreferences.svelte.ts';
import type { MapMarker } from '#lib/maps/adapter.ts';

/** Camera fallback when the place is Worldwide: land and seed pins, not empty ocean. */
export const DEFAULT_CAMERA_CENTER = { latitude: -37.8136, longitude: 144.9631 };
/** Marks the zoomed-out view of someone with no saved place: no pin, no distances (ADR 0185). */
export const NO_PLACE = 'no-place';
export const WORLD_ZOOM = 2;
export const LOCAL_ZOOM = 11;

export const windowOptions = [
  { value: 'today', label: t('Today') },
  { value: 'week', label: t('This week') },
  { value: 'month', label: t('This month') },
  { value: 'all', label: t('All time') },
  { value: 'custom', label: t('Custom range') },
];
export const filterOptions = [
  { value: 'all', label: t('All') },
  { value: 'events', label: t('Events') },
  { value: 'meetups', label: t('Meetups') },
  { value: 'projects', label: t('Projects') },
  { value: 'help_requests', label: t('Requests') },
];

export class MapPanelState {
  me: string | null = null;
  place = $state<PlaceValue>(emptyPlaceValue());
  radiusKm = $state('25');
  /** Bumped when the map has finished placing itself (start, or a page's place): the links
   * layer fits its web after that. */
  settled = $state(0);
  upcomingOnly = $state(true);
  windowFilter = $state('all');
  entityFilter = $state('all');
  /** Everyone's, or only what's in your channels and communities, or what you're in. */
  whose = $state<MapWhose>('all');
  dateFrom = $state('');
  dateTo = $state('');
  // The map opens loading, so the list shows skeletons rather than "Nothing here" at first.
  loading = $state(true);
  errorMessage = $state('');
  locationToast = $state('');
  mapTileError = $state('');
  markers: MapMarker[] = [];
  listItems = $state<MapMarkerItem[]>([]);
  /** Every marker in the area, sessions included (pins and a pin's card read these). */
  allItems = $state<MapMarkerItem[]>([]);
  /** The Region feed's card for each item on the map, by id: the list draws the feed's own
   * card, and a pin's card its picture and type (owner, 2026-11-25). */
  cards = $state<Record<string, RegionCard>>({});
  highlightedId = $state<string | null>(null);
  /** The pin whose card is open (Map Redesign). */
  selectedId = $state<string | null>(null);
  /** A tapped stack's things, listed to pick from (owner, 2026-12-02: option B). */
  spotIds = $state<string[] | null>(null);
  mapFullscreen = $state(false);
  isMobile = $state(false);
  isCompactMap = $state(false);
  fullscreenSearchOpen = $state(false);
  mapStageHeightPx = $state(0);
  private toastTimer: ReturnType<typeof setTimeout> | null = null;

  get centerLat(): number | null {
    return this.place.latitude;
  }
  get centerLon(): number | null {
    return this.place.longitude;
  }
  get hasCenter(): boolean {
    return this.centerLat != null && this.centerLon != null;
  }
  get showCustomDates(): boolean {
    return this.windowFilter === 'custom';
  }
  /** On phones and in fullscreen the filters sit over the map. */
  get overlayFilters(): boolean {
    return this.isCompactMap || this.mapFullscreen;
  }

  /** The phone's map above the list, not full screen: little room for cards. */
  get smallMap(): boolean {
    return this.isMobile && !this.mapFullscreen;
  }

  persistFilters(): void {
    writeMapPreferences(this.me, {
      radiusKm: this.radiusKm,
      windowFilter: this.windowFilter,
      entityFilter: this.entityFilter,
      whose: this.whose,
      upcomingOnly: this.upcomingOnly,
    });
  }

  showToast(message: string): void {
    this.locationToast = message;
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.locationToast = '';
      this.toastTimer = null;
    }, 4000);
  }

  clearToast(): void {
    this.locationToast = '';
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = null;
  }

  /** web's `updateMapStageHeight`: phones give the map 45% of the screen. */
  updateStageHeight(): void {
    this.mapStageHeightPx = !this.isMobile || this.mapFullscreen ? 0 : window.innerHeight * 0.45;
  }

  destroy(): void {
    this.clearToast();
  }
}
