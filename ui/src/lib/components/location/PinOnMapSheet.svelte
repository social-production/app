<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import OverlaySheet from '#lib/components/overlay/OverlaySheet.svelte';
  import { createMapAdapter, type MapAdapter } from '#lib/maps/adapter.ts';

  import '#lib/components/styles/ux/pinonmap.css';

  /**
   * "Place it on the map" (owner, 2026-12-15): when the address search can't find the spot,
   * or finds the wrong one, move the map under the pin and use that spot instead.
   */
  interface Spot {
    latitude: number;
    longitude: number;
  }
  interface Props {
    open: boolean;
    /** Where the map starts: the place's own spot, if it has one. */
    start: Spot | null;
    onUse: (spot: Spot) => void;
    onClose: () => void;
  }

  let { open, start, onUse, onClose }: Props = $props();

  let box = $state<HTMLDivElement>();
  let centre = $state<Spot | null>(null);

  $effect(() => {
    if (!open || !box) return;
    const from = start ?? { latitude: 0, longitude: 0 };
    centre = start;
    const map: MapAdapter = createMapAdapter(() => undefined);
    map.onViewportChange?.((change) => (centre = change.center));
    void map.mount(box, { center: from, zoom: start ? 16 : 2 });
    return () => map.destroy();
  });
</script>

<OverlaySheet {open} title={t('Place it on the map')} elevated wide rootClass="pin-sheet" {onClose}>
  <p class="pin-hint">{t('Move the map until the pin sits on the spot.')}</p>
  <div class="pin-map">
    <div class="pin-map-canvas" bind:this={box}></div>
    <svg class="pin-mark" viewBox="0 0 24 32" width="32" height="42" aria-hidden="true">
      <path d="M12 31s10-10.2 10-18A10 10 0 0 0 2 13c0 7.8 10 18 10 18Z" />
      <circle cx="12" cy="13" r="3.6" />
    </svg>
  </div>
  {#snippet footer()}
    <div class="sheet-actions">
      <button
        class="sheet-submit"
        type="button"
        disabled={!centre}
        onclick={() => centre && onUse(centre)}>{t('Use this spot')}</button
      >
    </div>
  {/snippet}
</OverlaySheet>
