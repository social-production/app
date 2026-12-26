<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import ToolbarIcon from '#lib/components/icons/ToolbarIcon.svelte';
  import PlaceSearchButton from '#lib/components/location/PlaceSearchButton.svelte';
  import RadiusChips from '#lib/components/map/RadiusChips.svelte';
  import SegmentedChoice from '#lib/components/SegmentedChoice.svelte';
  import { radiusPresetOptions } from '#lib/domain/mapRadius.ts';

  import type { RegionFeedState } from './regionState.svelte.ts';

  /**
   * web's PublicFeed Region controls (place search, device location, radius, online list), as
   * the top of the feed's filter sheet (Polish Pass mockups, 2026-11-16). The distance box takes
   * a typed distance as well as the presets (owner, 2026-11-16); they are chips, so picking one
   * never opens the keyboard (owner, 2026-11-17).
   */
  let { region }: { region: RegionFeedState } = $props();

  let focused = $state(false);
  let blurTimer: ReturnType<typeof setTimeout> | null = null;

  function blur(): void {
    blurTimer = setTimeout(() => {
      focused = false;
      region.suggestions = [];
    }, 180);
  }
</script>

<section>
  <h3>{t('Place')}</h3>
  <div class="region-place" class:focused>
    <ToolbarIcon name="map-pin" />
    <input
      aria-label={t('Place')}
      value={region.placeQuery}
      placeholder={t('Search a place')}
      onfocus={() => {
        if (blurTimer) clearTimeout(blurTimer);
        focused = true;
      }}
      onblur={blur}
      oninput={(e) => region.typed(e.currentTarget.value)}
      onkeydown={(e) => {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        const first = region.suggestions[0];
        if (first) void region.select(first);
        else void region.find();
      }}
      autocomplete="off"
      enterkeyhint="search"
    />
    {#if region.searching || region.canSearch}
      <PlaceSearchButton searching={region.searching} onSearch={() => void region.find()} />
    {:else if focused && region.placeQuery}
      <button
        aria-label={t('Clear place')}
        class="region-clear"
        type="button"
        onmousedown={(e) => e.preventDefault()}
        onclick={() => region.typed('')}
      >
        <ToolbarIcon name="x" />
      </button>
    {/if}
    <button
      aria-label={t('Use my location')}
      title={t('Use my location')}
      class="region-locate"
      type="button"
      onclick={() => void region.useDevice()}
    >
      <ToolbarIcon name="locate" />
    </button>
  </div>
  {#if region.message}
    <p class="region-note" role="alert">
      <ToolbarIcon name="locate" /><span>{region.message}</span>
    </p>
  {/if}
  {#if region.unpicked && !region.message}
    <p class="region-note" role="status">
      <ToolbarIcon name="map-pin" /><span>{t('Search, then pick a place from the list.')}</span>
    </p>
  {/if}
  {#if region.suggestions.length > 0}
    <ul class="region-suggestions">
      {#each region.suggestions as place, i (i)}
        <li>
          <button
            type="button"
            onmousedown={(e) => e.preventDefault()}
            onclick={() => void region.select(place)}>{place.displayLabel}</button
          >
        </li>
      {/each}
    </ul>
  {/if}
</section>

<section>
  <h3>{t('Distance')}</h3>
  <RadiusChips
    value={region.radius}
    onChange={(v) => {
      region.radius = v;
      void region.reload();
    }}
    ariaLabel={t('Region radius')}
    options={radiusPresetOptions}
  />
</section>

<section>
  <h3>{t('Show first')}</h3>
  <SegmentedChoice
    value={region.order}
    ariaLabel={t('Show first')}
    options={[
      { value: 'nearest', label: t('Nearest') },
      { value: 'soonest', label: t('Soonest') },
    ]}
    onChange={(v) => {
      region.order = v;
      void region.reload();
    }}
  />
</section>

<div class="region-online">
  <span>{t('Include online events')}</span>
  <button
    aria-checked={region.includeOnline}
    aria-label={t('Include online events')}
    class="soft-switch"
    class:on={region.includeOnline}
    role="switch"
    type="button"
    onclick={() => {
      region.includeOnline = !region.includeOnline;
      void region.reload();
    }}
  >
    <span></span>
  </button>
</div>
