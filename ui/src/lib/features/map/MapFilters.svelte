<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import IconMenuButton from '#lib/components/IconMenuButton.svelte';
  import ToolbarIcon from '#lib/components/icons/ToolbarIcon.svelte';
  import LocationPicker from '#lib/components/location/LocationPicker.svelte';
  import RadiusCombobox from '#lib/components/map/RadiusCombobox.svelte';
  import { radiusPresetOptions } from '#lib/domain/mapRadius.ts';
  import type { PlaceValue } from '#lib/domain/places.ts';
  import { placeSearch } from '#lib/services/locations.ts';
  import OverlaySheet from '#lib/components/overlay/OverlaySheet.svelte';
  import { mapLinks } from '#lib/stores/mapLinks.svelte.ts';
  import LinksFilters from './LinksFilters.svelte';
  import MapFilterCapsule from './MapFilterCapsule.svelte';
  import { filterOptions, windowOptions, type MapPanelState } from './panelState.svelte.ts';

  /** web's MapPanel filter row: under the map on desktop, over it on phones and fullscreen. */
  interface Props {
    s: MapPanelState;
    overlay: boolean;
    customDateOpen: boolean;
    onCustomDates: (button: HTMLButtonElement) => void;
    onPlace: (place: PlaceValue) => void;
    onLocate: () => void;
    onRadius: (value: string) => void;
    onFilters: () => void;
    onUpcoming: () => void;
    /** web's "Open as list": the Region feed on this place. */
    onList: () => void;
  }

  let {
    s,
    overlay,
    customDateOpen,
    onCustomDates,
    onPlace,
    onLocate,
    onRadius,
    onFilters,
    onUpcoming,
    onList,
  }: Props = $props();

  let dateButton = $state<HTMLButtonElement>();
  let linksOpen = $state(false);
</script>

{#snippet picker()}
  <LocationPicker
    value={s.place}
    onChange={onPlace}
    search={placeSearch.search}
    failure={placeSearch.failure}
    compact
    elevated
    preferAbove={!overlay}
    preserveCoordsWhileEditing
    portaled
    modes={['physical']}
    placeholder={t('Place')}
  />
{/snippet}

{#if overlay}
  <MapFilterCapsule {s} {onPlace} {onLocate} {onRadius} {onFilters} {onUpcoming} />
{:else}
  <div class="filter-bar filter-bar-desktop" aria-label={t('Map filters')}>
    <div class="place-field place-field-desktop">{@render picker()}</div>
    <button
      aria-label={t('Use my location')}
      class="icon-button locate-desktop"
      type="button"
      onclick={onLocate}
    >
      <ToolbarIcon name="locate" />
    </button>
    <RadiusCombobox
      value={s.radiusKm}
      onChange={onRadius}
      ariaLabel={t('Snap map to radius')}
      options={radiusPresetOptions}
      portaled
      preferAbove
    />
    <button
      aria-label={t('Upcoming only')}
      title={t('Upcoming only')}
      aria-pressed={s.upcomingOnly}
      class="icon-button filter-icon-button"
      class:active={s.upcomingOnly}
      type="button"
      onclick={onUpcoming}
    >
      <ToolbarIcon name={s.upcomingOnly ? 'calendar' : 'calendar-x'} />
    </button>
    <IconMenuButton
      value={s.windowFilter}
      ariaLabel={t('Map time window')}
      defaultValue="today"
      options={windowOptions}
      onChange={(v) => {
        s.windowFilter = v;
        onFilters();
      }}
    >
      <ToolbarIcon name="clock" />
    </IconMenuButton>
    {#if s.showCustomDates}
      <div class="custom-date-wrap">
        <button
          bind:this={dateButton}
          aria-expanded={customDateOpen}
          aria-label={t('Custom date range')}
          class="icon-button filter-icon-button"
          class:active={customDateOpen}
          type="button"
          onclick={(e) => {
            e.stopPropagation();
            if (dateButton) onCustomDates(dateButton);
          }}
        >
          <ToolbarIcon name="calendar-range" />
        </button>
      </div>
    {/if}
    <IconMenuButton
      value={s.entityFilter}
      ariaLabel={t('Map entity filter')}
      defaultValue="all"
      options={filterOptions}
      onChange={(v) => {
        s.entityFilter = v;
        onFilters();
      }}
    >
      <ToolbarIcon name="filter" />
    </IconMenuButton>
    <button
      aria-label={t('Open as list')}
      title={t('Open as list')}
      class="icon-button filter-icon-button"
      disabled={!s.hasCenter}
      type="button"
      onclick={onList}
    >
      <ToolbarIcon name="list" />
    </button>
    <button
      aria-label={t('Links')}
      title={t('Links')}
      aria-pressed={mapLinks.prefs.on}
      class="icon-button filter-icon-button map-links-button"
      class:on={mapLinks.prefs.on}
      type="button"
      onclick={() => (linksOpen = true)}
    >
      <ToolbarIcon name="link" />
    </button>
  </div>
  <OverlaySheet
    open={linksOpen}
    title={t('Links on the map')}
    labelledById="map-links-title"
    rootClass="shell feed-filter-sheet map-filter-sheet"
    onClose={() => (linksOpen = false)}
  >
    <div class="feed-filter-groups"><LinksFilters /></div>
  </OverlaySheet>
{/if}
