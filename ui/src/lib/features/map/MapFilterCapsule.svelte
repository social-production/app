<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import ToolbarIcon from '#lib/components/icons/ToolbarIcon.svelte';
  import OverlaySheet from '#lib/components/overlay/OverlaySheet.svelte';
  import PillChoice from '#lib/components/PillChoice.svelte';
  import type { PlaceValue } from '#lib/domain/places.ts';
  import { shortPlace } from '#lib/domain/shortPlace.ts';
  import { mapTypes, toggleMapType, type MapWhose } from '#lib/domain/mapFilter.ts';

  import { filterOptions, windowOptions, type MapPanelState } from './panelState.svelte.ts';
  import { mapLinks } from '#lib/stores/mapLinks.svelte.ts';
  import LinksFilters from './LinksFilters.svelte';
  import PlaceSheet from './PlaceSheet.svelte';

  /**
   * The map's filters on phones and in fullscreen (Map Redesign §1–2, owner 2026-11-17): one
   * capsule at the bottom with "Place · distance" (one sheet for both), Filters (a dot when
   * anything is narrowed; Upcoming or Include past lives there now). The list is at the top
   * of the cards, so the capsule no longer repeats it (owner, 2026-12-09). "My location"
   * floats just above it on the right. On a computer (`bar`) it sits at the top left with
   * Upcoming and Links in it too, and MapControls has the location (approved drawing "Map
   * controls float on the map", 24 Dec 2026).
   */
  interface Props {
    s: MapPanelState;
    bar?: boolean;
    onPlace: (place: PlaceValue) => void;
    onLocate: () => void;
    onRadius: (value: string) => void;
    onFilters: () => void;
    onUpcoming: () => void;
  }

  let { s, bar = false, onPlace, onLocate, onRadius, onFilters, onUpcoming }: Props = $props();

  let sheetOpen = $state(false);
  let placeOpen = $state(false);
  let linksOpen = $state(false);
  const narrowed = $derived(
    s.windowFilter !== 'all' ||
      s.entityFilter !== 'all' ||
      s.whose !== 'all' ||
      (!bar && !s.upcomingOnly),
  );
  const distance = $derived(
    s.radiusKm === 'global'
      ? t('Global')
      : Number.isFinite(Number(s.radiusKm))
        ? t('{n} km', { n: Math.round(Number(s.radiusKm)) })
        : s.radiusKm,
  );
  const where = $derived(
    shortPlace(s.place.displayLabel.trim()).split(',')[0] || t('Pick a place'),
  );
  const events = [
    { value: 'upcoming', label: t('Upcoming') },
    { value: 'past', label: t('Include past') },
  ];
  // Pills wrap whole words, so the range's own pill sits with the rest ("Pick dates").
  const windows = windowOptions.map((o) =>
    o.value === 'all'
      ? { ...o, label: t('Any time') }
      : o.value === 'custom'
        ? { ...o, label: t('Pick dates') }
        : o,
  );
  const types = filterOptions.map((o) =>
    o.value === 'help_requests'
      ? { ...o, label: t('Requests') }
      : o.value === 'all'
        ? { ...o, label: t('Everything') }
        : o,
  );
  const shown = $derived(s.listItems.length);
  const picked = $derived(mapTypes(s.entityFilter));
  const whoseOptions: { value: MapWhose; label: string }[] = [
    { value: 'all', label: t('Everyone’s') },
    { value: 'scopes', label: t('My channels and communities') },
    { value: 'member', label: t('Ones I’m in') },
  ];
</script>

<div
  class="map-filter-top filter-panel-overlay"
  class:map-filter-bar={bar}
  aria-label={t('Map filters')}
>
  {#if !bar}
    <button
      aria-label={t('Use my location')}
      title={t('Use my location')}
      class="map-locate-button"
      type="button"
      onclick={onLocate}
    >
      <ToolbarIcon name="locate" />
    </button>
  {/if}
  <div class="map-filter-capsule">
    <button
      aria-haspopup="dialog"
      aria-expanded={placeOpen}
      aria-label={`${t('Search place')}. ${where}, ${distance}`}
      class="capsule-place"
      type="button"
      onclick={() => (placeOpen = true)}
    >
      <ToolbarIcon name="search" /><span class="capsule-where">{where}</span><span
        class="capsule-km">{distance}</span
      >
    </button>
    {#if bar}
      <button
        aria-label={t('Upcoming only')}
        title={t('Upcoming only')}
        aria-pressed={s.upcomingOnly}
        class="capsule-chip"
        class:active={s.upcomingOnly}
        type="button"
        onclick={onUpcoming}
      >
        <ToolbarIcon name={s.upcomingOnly ? 'calendar' : 'calendar-x'} /><span>{t('Upcoming')}</span
        >
      </button>
    {/if}
    <button
      aria-haspopup="dialog"
      aria-expanded={sheetOpen}
      class="capsule-chip"
      class:narrowed
      type="button"
      onclick={() => (sheetOpen = true)}
    >
      <ToolbarIcon name="filter" /><span>{t('Filters')}</span>
    </button>
    {#if bar}
      <button
        aria-haspopup="dialog"
        aria-expanded={linksOpen}
        class="capsule-chip map-links-button"
        class:active={mapLinks.prefs.on}
        type="button"
        onclick={() => (linksOpen = true)}
      >
        <ToolbarIcon name="link" /><span>{t('Links')}</span>
      </button>
    {/if}
  </div>
</div>

<PlaceSheet
  open={placeOpen}
  place={s.place}
  radius={s.radiusKm}
  onPlace={(p) => (onPlace(p), (placeOpen = false))}
  onLocate={() => (onLocate(), (placeOpen = false))}
  {onRadius}
  onClose={() => (placeOpen = false)}
/>

<OverlaySheet
  open={linksOpen}
  title={t('Links on the map')}
  labelledById="map-links-title"
  rootClass="shell feed-filter-sheet map-filter-sheet"
  onClose={() => (linksOpen = false)}
>
  <div class="feed-filter-groups"><LinksFilters /></div>
</OverlaySheet>

<OverlaySheet
  open={sheetOpen}
  title={t('Map filters')}
  labelledById="map-filter-title"
  rootClass="shell feed-filter-sheet map-filter-sheet"
  onClose={() => (sheetOpen = false)}
>
  <div class="feed-filter-groups">
    <section>
      <h3>{t('Events')}</h3>
      <PillChoice
        value={s.upcomingOnly ? 'upcoming' : 'past'}
        ariaLabel={t('Map events')}
        options={events}
        onChange={(v) => {
          if ((v === 'upcoming') !== s.upcomingOnly) onUpcoming();
        }}
      />
    </section>
    <section>
      <h3>{t('When')}</h3>
      <PillChoice
        value={s.windowFilter}
        ariaLabel={t('Map time window')}
        options={windows}
        onChange={(v) => {
          s.windowFilter = v;
          onFilters();
        }}
      />
      {#if s.showCustomDates}
        <div class="custom-dates" role="group" aria-label={t('Custom date range')}>
          <label>
            <span>{t('From')}</span>
            <input class="date-input" type="date" bind:value={s.dateFrom} onchange={onFilters} />
          </label>
          <label>
            <span>{t('To')}</span>
            <input class="date-input" type="date" bind:value={s.dateTo} onchange={onFilters} />
          </label>
        </div>
      {/if}
    </section>
    <section>
      <h3>{t('Show')}</h3>
      <!-- Several types at once; Everything on its own (owner, 2026-12-09). -->
      <div class="pill-choice" role="group" aria-label={t('Map entity filter')}>
        {#each types as option (option.value)}
          {@const on = option.value === 'all' ? picked.length === 0 : picked.includes(option.value)}
          <button
            type="button"
            aria-pressed={on}
            class:on
            onclick={() => {
              s.entityFilter = toggleMapType(s.entityFilter, option.value);
              onFilters();
            }}>{option.label}</button
          >
        {/each}
      </div>
    </section>
    <section>
      <h3>{t('Whose')}</h3>
      <PillChoice
        value={s.whose}
        ariaLabel={t('Whose')}
        options={whoseOptions}
        onChange={(v) => {
          s.whose = v;
          onFilters();
        }}
      />
    </section>
    {#if !bar}<LinksFilters />{/if}
  </div>
  {#snippet footer()}
    <div class="sheet-actions">
      <button class="sheet-submit" type="button" onclick={() => (sheetOpen = false)}
        >{shown === 0
          ? t('Nothing here yet: move the map')
          : shown === 1
            ? t('Show 1 place')
            : t('Show {n} places', { n: shown })}</button
      >
    </div>
  {/snippet}
</OverlaySheet>
