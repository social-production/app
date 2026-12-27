import { t } from '#lib/i18n/index.ts';
import { devicePositionMessage } from '#lib/domain/defaultLocation.ts';
import { effectiveRadiusKm, normalizeRadiusFromUrl } from '#lib/domain/mapRadius.ts';
import { emptyPlaceValue, type PlaceValue } from '#lib/domain/places.ts';
import type { FeedSort, FeedWindow } from '#lib/domain/projects.ts';
import type { RegionItem, RegionLink, RegionOrder } from '#lib/domain/regionFeed.ts';
import { explain } from '#lib/services/errors.ts';
import { devicePlace, searchFailure, searchPlaces } from '#lib/services/locations.ts';
import { regionFeed } from '#lib/services/region.ts';
import { readDefaultLocation, writeDefaultLocation } from '#lib/stores/defaultLocation.svelte.ts';
import { readRegionRadius } from '#lib/stores/regionRadius.svelte.ts';

/**
 * web's PublicFeed Region scope: a centre (your default place, a link's, a searched place or
 * the device), a radius, "Include online list", and pages of `/index/region` (ADR 0084).
 */
export class RegionFeedState {
  lat = $state<number | null>(null);
  lon = $state<number | null>(null);
  /** What is in the search field: words being typed are not a place yet. */
  placeQuery = $state('');
  /** The name of the place in use ("Near Fitzroy"). */
  placeName = $state('');
  radius = $state('25');
  includeOnline = $state(false);
  order = $state<RegionOrder>('nearest');
  suggestions = $state<PlaceValue[]>([]);
  searching = $state(false);
  message = $state('');
  items = $state<RegionItem[]>([]);
  total = $state(0);
  loading = $state(false);
  error = $state<string>();
  me: string | null = null;
  private asked = 0;
  /** The words the last search was for; other words in the field haven't been looked up. */
  private searched = $state('');

  readonly hasCenter = $derived(this.lat != null && this.lon != null);
  readonly canSearch = $derived(
    this.placeQuery.trim().length > 1 && this.placeQuery.trim() !== this.searched,
  );
  /** Typed, but not picked: the place in use is still the one before. */
  readonly unpicked = $derived(
    !!this.placeQuery.trim() && this.placeQuery.trim() !== this.placeName.trim(),
  );
  readonly hasMore = $derived(this.items.length < this.total);

  constructor(private readonly query: () => { sort: FeedSort; window: FeedWindow }) {}

  /** web's `hydrateRegionCenter`: your default place. */
  hydrate(me: string | null): void {
    this.me = me;
    this.radius = readRegionRadius();
    const saved = readDefaultLocation(me);
    if (saved?.place.latitude != null && saved.place.longitude != null) {
      this.setCenter(saved.place.latitude, saved.place.longitude, saved.place.displayLabel);
    }
  }

  /** A link's place and radius (the map's "Open as list"), over the default. */
  follow(link: RegionLink): void {
    this.setCenter(link.lat, link.lon, link.place || this.placeName);
    this.radius = normalizeRadiusFromUrl(link.radius) ?? '25';
  }

  private setCenter(lat: number, lon: number, label: string): void {
    this.lat = lat;
    this.lon = lon;
    this.placeQuery = label;
    this.placeName = label;
    this.searched = label.trim();
  }

  /** Show these in place of what is loaded (ADR 0176). */
  show(items: RegionItem[], total: number): void {
    [this.items, this.total, this.loading, this.error] = [items, total, false, undefined];
  }

  async reload(): Promise<void> {
    this.items = [];
    this.total = 0;
    await this.more();
  }

  async more(): Promise<void> {
    if (this.lat == null || this.lon == null) return;
    this.loading = true;
    this.error = undefined;
    try {
      const { sort, window } = this.query();
      const page = await regionFeed({
        lat: this.lat,
        lon: this.lon,
        radiusKm: effectiveRadiusKm(this.radius),
        sort,
        window,
        filter: 'all',
        includeOnline: this.includeOnline,
        order: this.order,
        offset: this.items.filter((i) => !('isOnline' in i && i.isOnline)).length,
      });
      // Online items ride along after every page (web); keep each once.
      const seen = this.items.map((i) => i.id);
      this.items = [...this.items, ...page.items.filter((i) => !seen.includes(i.id))];
      this.total = page.total;
    } catch (e) {
      this.error = explain(e);
    } finally {
      this.loading = false;
    }
  }

  /** The field changed. Nothing is looked up until Enter or the button (ADR 0185). */
  typed(query: string): void {
    this.placeQuery = query;
    this.message = '';
    this.searched = '';
    this.asked++;
    this.searching = false;
    this.suggestions = [];
  }

  /** The sheet closed: words that were never picked go, and the place in use stays. */
  settle(): void {
    this.typed(this.placeName);
    this.searched = this.placeName.trim();
  }

  /** web's place search under the toolbar, on Enter or the button. */
  async find(): Promise<void> {
    if (!this.canSearch) return;
    const ticket = ++this.asked;
    const query = this.placeQuery.trim();
    this.searching = true;
    this.message = '';
    try {
      const found = await searchPlaces(query, 5);
      if (ticket !== this.asked) return;
      this.searched = query;
      // The geocoder can name one place twice; show each name once.
      this.suggestions = found.filter(
        (p, i) =>
          p.latitude != null && found.findIndex((q) => q.displayLabel === p.displayLabel) === i,
      );
      if (this.suggestions.length === 0) this.message = t('No places match.');
      const only = this.suggestions.length === 1 ? this.suggestions[0] : undefined;
      if (only) await this.select(only);
    } catch (e) {
      if (ticket === this.asked) this.message = searchFailure(e);
    } finally {
      if (ticket === this.asked) this.searching = false;
    }
  }

  /** web's `selectPlace`: the place becomes the centre and your default location. */
  select(place: PlaceValue): Promise<void> {
    if (place.latitude == null || place.longitude == null) return Promise.resolve();
    this.asked++;
    this.searching = false;
    this.setCenter(place.latitude, place.longitude, place.displayLabel);
    this.suggestions = [];
    writeDefaultLocation(this.me, place, false);
    return this.reload();
  }

  /** web's `useDeviceCenter`. */
  async useDevice(): Promise<void> {
    this.message = '';
    this.searching = true;
    const result = await devicePlace().finally(() => (this.searching = false));
    if (!result.ok) return void (this.message = devicePositionMessage(result.error));
    this.message = '';
    const place = result.place;
    this.setCenter(place.latitude ?? 0, place.longitude ?? 0, place.displayLabel);
    writeDefaultLocation(this.me, { ...emptyPlaceValue(), ...place }, true);
    await this.reload();
  }
}
