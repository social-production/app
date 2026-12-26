<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import DistanceChoice from '#lib/components/settings/DistanceChoice.svelte';
  import PlaceSearchField from '#lib/components/settings/PlaceSearchField.svelte';
  import SettingPanel from '#lib/components/settings/SettingPanel.svelte';
  import SettingSwitch from '#lib/components/settings/SettingSwitch.svelte';
  import { devicePositionMessage } from '#lib/domain/defaultLocation.ts';
  import { radiusPresetOptions } from '#lib/domain/mapRadius.ts';
  import { emptyPlaceValue, type PlaceValue } from '#lib/domain/places.ts';
  import { devicePlace, placeSearch } from '#lib/services/locations.ts';
  import { readDefaultLocation, writeDefaultLocation } from '#lib/stores/defaultLocation.svelte.ts';
  import {
    DEFAULT_REGION_RADIUS,
    readRegionRadius,
    writeRegionRadius,
  } from '#lib/stores/regionRadius.svelte.ts';

  /**
   * web's Regional settings: the default location (Region feed and map), and the
   * device-location opt-in. Kept on this device (ADR 0081).
   */
  let { me }: { me: string } = $props();

  // svelte-ignore state_referenced_locally
  const saved = readDefaultLocation(me);
  let place = $state<PlaceValue>(saved?.place ?? emptyPlaceValue());
  let device = $state(saved?.deviceGeolocation ?? false);
  let message = $state('');
  // Owner's fix 3d: the place and the distance each open a small sheet with a Save button.
  let placeOpen = $state(false);
  let picked = $state<PlaceValue | null>(null);
  let distanceOpen = $state(false);
  let radius = $state(readRegionRadius());
  let draftRadius = $state(DEFAULT_REGION_RADIUS);
  const radiusLabel = (v: string): string =>
    radiusPresetOptions.find((o) => o.value === v)?.label ?? t('{n} km', { n: v });
  $effect(() => {
    if (placeOpen) picked = null;
  });
  $effect(() => {
    if (distanceOpen) draftRadius = radius;
  });

  function save(next: PlaceValue): void {
    message = '';
    place = next;
    // web clears the default when the field is emptied.
    writeDefaultLocation(me, next.displayLabel.trim() ? next : emptyPlaceValue(), device);
  }

  async function locateOnce(): Promise<void> {
    const result = await devicePlace();
    if (result.ok) picked = result.place;
    else message = devicePositionMessage(result.error);
  }

  async function toggleDevice(): Promise<void> {
    message = '';
    device = !device;
    writeDefaultLocation(me, place, device);
    if (!device) return;
    const result = await devicePlace();
    if (!result.ok) {
      message = devicePositionMessage(result.error);
      device = false;
      writeDefaultLocation(me, place, false);
      return;
    }
    save(result.place);
  }
</script>

<section class="settings-section" id="settings-regional">
  <h2>{t('Regional')}</h2>
  <div class="card stack flush">
    <SettingPanel
      label={t('Starting place')}
      value={place.displayLabel.trim() || t('Add')}
      hint={t('Where the Region feed and the map open. Only this device knows it.')}
      bind:open={placeOpen}
    >
      {#snippet footer()}
        <div class="sheet-actions">
          <button
            class="sheet-submit"
            type="button"
            disabled={!picked}
            onclick={() => {
              if (picked) save(picked);
              placeOpen = false;
            }}
            >{picked
              ? t('Use {place}', { place: picked.displayLabel.split(',')[0] ?? '' })
              : t('Pick a place')}</button
          >
        </div>
      {/snippet}
      {#if placeOpen}
        <PlaceSearchField
          initial={place.displayLabel}
          {picked}
          onPick={(p) => (picked = p)}
          onLocate={() => void locateOnce()}
          search={placeSearch.search}
          failure={placeSearch.failure}
        />
      {/if}
    </SettingPanel>
    <SettingPanel
      label={t('Distance')}
      value={radiusLabel(radius)}
      hint={t('How far the Region feed looks from your place.')}
      bind:open={distanceOpen}
    >
      {#snippet footer()}
        <div class="sheet-actions">
          <button
            class="sheet-submit"
            type="button"
            onclick={() => {
              radius = draftRadius;
              writeRegionRadius(radius);
              distanceOpen = false;
            }}>{t('Save')}</button
          >
        </div>
      {/snippet}
      <DistanceChoice
        value={draftRadius}
        presets={radiusPresetOptions}
        onChange={(v) => (draftRadius = v)}
      />
    </SettingPanel>
    <SettingSwitch
      label={t('Device location')}
      note={t(
        'About where you are, for the map’s “Use my location” button. Never used in the background.',
      )}
      checked={device}
      onToggle={() => void toggleDevice()}
    />
  </div>
  {#if message}<p class="status error" role="alert">{message}</p>{/if}
</section>
