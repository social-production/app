/**
 * web's MapPanel data half: markers for the anchor and filters (`loadMarkers`, with one
 * broadening when a saved narrow filter finds nothing), the anchor place (`applyAnchor`), the
 * first centre (saved default, else Worldwide) and "show on map" requests.
 */
import { t } from '#lib/i18n/index.ts';
import { tick } from 'svelte';
import { devicePositionMessage } from '#lib/domain/defaultLocation.ts';
import { byDistance, measuredFrom, pinOf } from '#lib/domain/mapMarkers.ts';
import { gatewayFilter, keepMapItems, type Belonging } from '#lib/domain/mapFilter.ts';
import { scopeTag } from '#lib/domain/scopes.ts';
import { myProjectSeeds } from '#lib/services/projects.ts';
import { myScopes } from '#lib/stores/myScopes.svelte.ts';
import { GLOBAL_RADIUS_VALUE, effectiveRadiusKm } from '#lib/domain/mapRadius.ts';
import { emptyPlaceValue, type PlaceValue } from '#lib/domain/places.ts';
import { devicePlace, searchPlaces } from '#lib/services/locations.ts';
import { getMapMarkers } from '#lib/services/map.ts';
import { readDefaultLocation, writeDefaultLocation } from '#lib/stores/defaultLocation.svelte.ts';
import type { MapFocusRequest } from '#lib/stores/mapFocus.svelte.ts';
import { DEFAULT_CAMERA_CENTER, NO_PLACE, type MapPanelState } from './panelState.svelte.ts';
import type { MapView } from './mapView.ts';
import { foldSessions, mapCards, withoutDistance } from './mapCards.ts';

type Coords = { lat: number; lon: number; radiusKm?: number };

export class MarkerLoader {
  private token = 0;
  private debounce: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private readonly s: MapPanelState,
    private readonly view: MapView,
    private readonly container: () => HTMLElement | undefined,
  ) {}

  schedule(coords?: Coords): void {
    if (!this.view.active) return;
    if (this.debounce) clearTimeout(this.debounce);
    this.debounce = setTimeout(() => void this.load(coords), 180);
  }

  private radiusFor(coords?: Coords): number {
    const v = this.view;
    if (coords?.radiusKm != null) return coords.radiusKm;
    if (v.viewportPanActive && v.viewportRadiusKm != null) return v.viewportRadiusKm;
    return v.currentRadiusKm ?? effectiveRadiusKm(this.s.radiusKm);
  }

  async load(coords?: Coords): Promise<void> {
    const s = this.s;
    const lat = coords?.lat ?? s.centerLat;
    const lon = coords?.lon ?? s.centerLon;
    const token = ++this.token;
    await this.view.mountIfNeeded(
      this.container(),
      lat != null && lon != null ? { lat, lon } : undefined,
    );
    if (lat == null || lon == null) {
      s.markers = [];
      s.allItems = [];
      s.listItems = [];
      return this.view.applyMarkers(false);
    }
    if (s.listItems.length === 0) s.loading = true;
    s.errorMessage = '';
    try {
      const radiusKm = this.radiusFor(coords);
      const filter = gatewayFilter(s.entityFilter);
      const area = { lat, lon, radiusKm, window: s.windowFilter, filter };
      // The feed's cards for the same area; the map still works if they don't come.
      const cards = mapCards(area).catch(() => ({}));
      const found = await getMapMarkers({
        ...area,
        ...(s.showCustomDates && s.dateFrom ? { dateFrom: s.dateFrom } : {}),
        ...(s.showCustomDates && s.dateTo ? { dateTo: s.dateTo } : {}),
        upcomingOnly: s.upcomingOnly,
      });
      s.cards = this.nowhere() ? withoutDistance(await cards) : await cards;
      if (token !== this.token) return;
      const mine = s.whose === 'member' ? await this.belonging() : this.scopesOnly();
      const items = keepMapItems(
        this.nowhere()
          ? found.map((i) => ({ ...i, distanceKm: null }))
          : measuredFrom(found, this.home()),
        s.entityFilter,
        s.whose,
        s.cards,
        mine,
      );
      // Pins: everything (a session at its meetup's spot nests in the meetup's pin, one held
      // elsewhere keeps its own). The list: the feed's cards, a session folded into its parent's.
      const meetups = new Set(items.filter((i) => i.entityType === 'meetup').map((i) => i.id));
      for (const i of items) if (i.parentId && meetups.has(i.parentId)) i.meetup = true;
      s.allItems = items;
      s.markers = items.map(pinOf);
      s.listItems = byDistance(foldSessions(items));
      await this.view.applyMarkers(true);
      this.view.syncRadiusOverlay();
    } catch (error) {
      if (token === this.token) {
        s.errorMessage = error instanceof Error ? error.message : t('Could not load map markers');
      }
    } finally {
      if (token === this.token) s.loading = false;
    }
  }

  private seeds: Promise<Set<string>> | null = null;

  /** The projects you're in (read once per map), for "Whose: I'm a member". */
  private async belonging(): Promise<Belonging> {
    this.seeds ??= myProjectSeeds().then(
      (all) => new Set(all),
      () => new Set<string>(),
    );
    return { ...this.scopesOnly(), seeds: await this.seeds };
  }

  private scopesOnly(): Belonging {
    const tags = [
      ...myScopes.channels.map((c) => scopeTag('channel', c.slug)),
      ...myScopes.communities.map((c) => scopeTag('community', c.slug)),
    ];
    return { seeds: new Set(), tags: new Set(tags) };
  }

  /** First paint under a narrow saved filter came back empty: broaden once. */
  async loadBroadening(coords: Coords): Promise<void> {
    const s = this.s;
    await this.load(coords);
    if (s.listItems.length > 0) return;
    const narrow = ['today', 'week', 'month'].includes(s.windowFilter);
    if (!narrow && s.entityFilter === 'all' && s.whose === 'all') return;
    s.windowFilter = 'all';
    s.entityFilter = 'all';
    s.whose = 'all';
    s.persistFilters();
    await this.load(coords);
  }

  /** The person's own place: their saved pin or location, else the map's anchor. A place
   * another page opened moves the anchor, not this. */
  private home(): { lat: number | null; lon: number | null } {
    const saved = readDefaultLocation(this.s.me)?.place;
    const place = saved?.latitude != null ? saved : this.s.place;
    return { lat: place.latitude, lon: place.longitude };
  }

  /** No saved place: the search's middle is only where the map opens, so nothing is "near". */
  private nowhere(): boolean {
    return this.s.place.providerPlaceId === NO_PLACE;
  }

  private persistCenter(device?: boolean): void {
    const previous = readDefaultLocation(this.s.me);
    writeDefaultLocation(this.s.me, this.s.place, device ?? previous?.deviceGeolocation ?? false);
  }

  /** web's `applyAnchor`: one place drives the label, pin, radius, camera and markers. */
  async applyAnchor(
    next: PlaceValue,
    options: { device?: boolean; broadenEmpty?: boolean; persist?: boolean } = {},
  ): Promise<void> {
    const persist = options.persist !== false;
    this.s.place = next;
    if (persist) this.persistCenter(options.device);
    if (next.latitude == null || next.longitude == null) return;
    const at = { lat: next.latitude, lon: next.longitude };
    this.view.resetViewportQuery();
    this.s.fullscreenSearchOpen = false;
    await this.view.mountIfNeeded(this.container(), at);
    await tick();
    this.view.currentRadiusKm = effectiveRadiusKm(this.s.radiusKm);
    this.view.syncRadiusOverlay(at);
    await this.view.syncRadiusTo(at.lat, at.lon);
    this.view.currentRadiusKm = effectiveRadiusKm(this.s.radiusKm);
    this.view.syncRadiusOverlay(at);
    await (options.broadenEmpty ? this.loadBroadening(at) : this.load(at));
  }

  /** Centre on a place another page asked for, without changing the saved home area. */
  async focus(request: MapFocusRequest, onMissing: (label: string) => void): Promise<boolean> {
    const place: PlaceValue | null =
      request.latitude != null && request.longitude != null
        ? { ...emptyPlaceValue(), latitude: request.latitude, longitude: request.longitude }
        : await this.findLabel(request.label);
    if (place?.latitude == null || place.longitude == null) {
      onMissing(request.label);
      return false;
    }
    // Opened from a page or card: look close around the place, 2 km (owner, 2026-12-02). The
    // saved radius is untouched until the person changes it.
    this.s.radiusKm = '2';
    await this.applyAnchor({ ...place, displayLabel: request.label }, { persist: false });
    // Opened from a card or page: that thing's own pin opens selected, card and all.
    const select = request.select;
    const match = select
      ? this.s.allItems.find(
          // By id: a meetup's pin links to /events/<id> while its page can be /projects/<id>.
          (i) => i.entityType !== 'activity' && (select.split('?')[0] ?? '').endsWith(`/${i.id}`),
        )
      : undefined;
    if (match) this.view.select(match.id);
    return true;
  }

  /** A place name's spot: the whole name, then without its first part, so a name the person
   * gave a pinned spot ("Bob's shed, 12 Smith Street, Fitzroy") still finds the street. */
  private async findLabel(label: string): Promise<PlaceValue | null> {
    const first = (await searchPlaces(label, 1).catch(() => []))[0] ?? null;
    const rest = label.split(',').slice(1).join(',').trim();
    if (first || !rest) return first;
    return (await searchPlaces(rest, 1).catch(() => []))[0] ?? null;
  }

  /** The first centre and markers. A place another page asked for goes first: it used to
   * wait behind the first load, and on a slow connection the map stayed there (owner,
   * 2026-11-18). */
  async boot(pending: MapFocusRequest | null, onMissing: (label: string) => void): Promise<void> {
    if (pending && (await this.focus(pending, onMissing))) return;
    this.initialCenter();
    await tick();
    const { centerLat: lat, centerLon: lon } = this.s;
    if (lat == null || lon == null) return this.view.mountIfNeeded(this.container());
    await this.view.mountIfNeeded(this.container(), { lat, lon });
    await this.view.syncRadiusToCenter();
    this.view.currentRadiusKm = effectiveRadiusKm(this.s.radiusKm);
    this.view.syncRadiusOverlay();
    await this.loadBroadening({ lat, lon });
  }

  async useDevice(): Promise<void> {
    this.s.clearToast();
    const result = await devicePlace();
    if (!result.ok) return this.s.showToast(devicePositionMessage(result.error));
    await this.applyAnchor(result.place, { device: true, broadenEmpty: true });
  }

  /** The saved place, else a zoomed-out map: nobody is asked where you are, not even the
   * device, until you tap "Use my location" (ADR 0185). */
  private initialCenter(): void {
    const s = this.s;
    const saved = readDefaultLocation(s.me);
    if (saved?.place.latitude != null && saved.place.longitude != null) {
      s.place = saved.place;
      return;
    }
    s.place = {
      ...emptyPlaceValue(),
      displayLabel: t('Worldwide'),
      providerPlaceId: NO_PLACE,
      ...DEFAULT_CAMERA_CENTER,
    };
    s.radiusKm = GLOBAL_RADIUS_VALUE;
  }

  destroy(): void {
    if (this.debounce) clearTimeout(this.debounce);
  }
}
