<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import OverlaySheet from '#lib/components/overlay/OverlaySheet.svelte';
  import type { MapAdapter } from '#lib/maps/adapter.ts';
  import type { PlaceValue } from '#lib/domain/places.ts';

  import { placeNames } from './placeNames.ts';

  import '#lib/components/styles/ux/pinonmap.css';

  /**
   * "Place it on the map" (owner, 2026-12-15): when the address search can't find the spot,
   * or finds the wrong one, move the map under the pin and use that spot instead. The spot is
   * named from the map as it moves, and "My location" jumps to about where the person is
   * (the approximate position, ADR 0185); they move the map the last bit.
   */
  interface Spot {
    latitude: number;
    longitude: number;
  }
  interface Props {
    open: boolean;
    /** Where the map starts: the place's own spot, if it has one. */
    start: Spot | null;
    onUse: (spot: Spot, named: PlaceValue | null) => void;
    onClose: () => void;
  }

  let { open, start, onUse, onClose }: Props = $props();

  const names = placeNames();
  let box = $state<HTMLDivElement>();
  let map: MapAdapter | null = null;
  let centre = $state<Spot | null>(null);
  let named = $state<PlaceValue | null>(null);
  let naming = $state(false);
  let locating = $state(false);
  let locateFailed = $state(false);
  let mapFailed = $state(false);
  let nameTimer: ReturnType<typeof setTimeout> | null = null;
  let nameToken = 0;

  /** Name the spot under the pin once the map stops moving. */
  function nameSoon(spot: Spot | null): void {
    if (nameTimer) clearTimeout(nameTimer);
    named = null;
    if (!spot || !names) return;
    naming = true;
    const token = ++nameToken;
    nameTimer = setTimeout(() => {
      void names
        .reverse(spot.latitude, spot.longitude)
        .then((found) => token === nameToken && (named = found[0] ?? null))
        .catch(() => undefined)
        .finally(() => token === nameToken && (naming = false));
    }, 600);
  }

  $effect(() => {
    if (!open || !box) return;
    const from = start ?? { latitude: 0, longitude: 0 };
    centre = start;
    nameSoon(start);
    const at = box;
    let gone = false;
    mapFailed = false;
    // The map's code (1 MB) comes when the sheet opens: this sheet is part of every page with a
    // place field, and a project page waited for it before showing anything.
    import('#lib/maps/adapter.ts').then(
      ({ createMapAdapter }) => {
        if (gone) return;
        const m = createMapAdapter(() => undefined);
        map = m;
        m.onViewportChange?.((change) => {
          centre = change.center;
          nameSoon(change.center);
        });
        void m.mount(at, { center: from, zoom: start ? 16 : 2 });
      },
      () => (mapFailed = !gone),
    );
    return () => {
      gone = true;
      if (nameTimer) clearTimeout(nameTimer);
      map?.destroy();
      map = null;
    };
  });

  function myLocation(): void {
    if (!('geolocation' in navigator)) {
      locateFailed = true;
      return;
    }
    locating = true;
    locateFailed = false;
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        locating = false;
        const here = { latitude: coords.latitude, longitude: coords.longitude };
        map?.setViewport({ center: here, zoom: 14 });
        centre = here;
        nameSoon(here);
      },
      () => {
        locating = false;
        locateFailed = true;
      },
      { enableHighAccuracy: false, timeout: 15000 },
    );
  }
</script>

<OverlaySheet {open} title={t('Place it on the map')} elevated wide rootClass="pin-sheet" {onClose}>
  <p class="pin-hint">{t('Move the map until the pin sits on the spot.')}</p>
  <div class="pin-map">
    <div class="pin-map-canvas" bind:this={box}></div>
    <svg class="pin-mark" viewBox="0 0 24 32" width="32" height="42" aria-hidden="true">
      <path d="M12 31s10-10.2 10-18A10 10 0 0 0 2 13c0 7.8 10 18 10 18Z" />
      <circle cx="12" cy="13" r="3.6" />
    </svg>
    <button
      class="pin-locate"
      type="button"
      aria-label={t('My location')}
      title={t('My location')}
      disabled={locating}
      onclick={myLocation}
    >
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
        <circle cx="12" cy="12" r="4" fill="currentColor" />
        <circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2" />
        <path d="M12 1v3M12 20v3M1 12h3M20 12h3" stroke="currentColor" stroke-width="2" />
      </svg>
    </button>
  </div>
  <p class="pin-name" aria-live="polite">
    {#if mapFailed}
      {t('The map could not be loaded. Reload the page to try again.')}
    {:else if locateFailed}
      {t("Couldn't find your location. Check location access, or move the map yourself.")}
    {:else if named}
      <strong>{named.displayLabel}</strong>
    {:else if naming}
      <span class="pin-name-soft">{t('Finding this spot…')}</span>
    {:else}
      <span class="pin-name-soft">{t('The spot under the pin')}</span>
    {/if}
  </p>
  {#snippet footer()}
    <div class="sheet-actions">
      <button
        class="sheet-submit"
        type="button"
        disabled={!centre}
        onclick={() => centre && onUse(centre, named)}>{t('Use this spot')}</button
      >
    </div>
  {/snippet}
</OverlaySheet>
