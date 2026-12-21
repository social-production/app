<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import LocationPicker from '#lib/components/location/LocationPicker.svelte';
  import { emptyPlaceValue, placeRecord, type PlaceValue } from '#lib/domain/places.ts';
  import { placeSearch } from '#lib/services/locations.ts';

  /**
   * Opening a body's commons management project asks where its things are kept (owner,
   * 2026-12-19): the project goes on the map there, and so do the dashed links of what it
   * lends and gives. A place is required; it can be a storage shed or a member's garage.
   */
  interface Props {
    busy: boolean;
    onOpen: (place: NonNullable<ReturnType<typeof placeRecord>>) => void;
  }

  let { busy, onOpen }: Props = $props();

  let value = $state<PlaceValue>(emptyPlaceValue('physical'));
  const place = $derived(placeRecord(value, value.displayLabel));
</script>

<div class="hb-open-manager">
  <span class="hb-open-label">{t('Where are its things kept?')}</span>
  <LocationPicker
    {value}
    onChange={(v) => (value = v)}
    search={placeSearch.search}
    failure={placeSearch.failure}
    modes={['physical']}
    placeholder={t('Search the storage place')}
  />
  <p class="assets-soft small">
    {t('It puts the project on the map, with lines to what it lends and gives.')}
  </p>
  <button
    class="assets-cta"
    type="button"
    disabled={busy || !place}
    onclick={() => place && onOpen(place)}>{t('Open the commons management project')}</button
  >
</div>
