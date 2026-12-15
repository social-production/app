<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import type { PlaceValue } from '#lib/domain/places.ts';

  import PinOnMapSheet from './PinOnMapSheet.svelte';
  import { pinnedPlace } from './placeTyped.ts';

  import '#lib/components/styles/ux/pinonmap.css';

  /** Under the place search: place the spot by hand on the map (owner, 2026-12-15). The
   * map's own place filters hide it. */
  interface Props {
    value: PlaceValue;
    disabled?: boolean;
    hide?: boolean;
    onPlace: (next: PlaceValue) => void;
  }

  let { value, disabled = false, hide = false, onPlace }: Props = $props();
  let open = $state(false);

  const start = $derived(
    value.latitude != null && value.longitude != null
      ? { latitude: value.latitude, longitude: value.longitude }
      : null,
  );
</script>

{#if !hide}
  <button class="pin-on-map" type="button" {disabled} onclick={() => (open = true)}>
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"
      ><path
        d="M12 21s7-6.6 7-12a7 7 0 0 0-14 0c0 5.4 7 12 7 12Z"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
      /><circle cx="12" cy="9" r="2.4" fill="currentColor" /></svg
    >
    {start ? t('Move the pin on the map') : t('Place it on the map')}
  </button>
  <PinOnMapSheet
    {open}
    {start}
    onUse={(spot) => {
      open = false;
      onPlace(pinnedPlace(value, spot, t('Pinned spot')));
    }}
    onClose={() => (open = false)}
  />
{/if}
