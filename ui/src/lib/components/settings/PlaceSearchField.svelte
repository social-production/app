<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import ToolbarIcon from '#lib/components/icons/ToolbarIcon.svelte';
  import PlaceSearchButton from '#lib/components/location/PlaceSearchButton.svelte';
  import type { PlaceSearch, PlaceValue } from '#lib/domain/places.ts';

  import '#lib/components/styles/ux/regionsettings.css';

  /**
   * Owner's fix 3d (2026-11-17): the place sheet keeps its field and list still while results
   * update; it searches on Enter or the button (ADR 0185). "Use my location" comes first, and each match shows its area under the name.
   * `picked` is the place the sheet's button will save: a row you tap, or the only match. Words
   * typed after that undo it, and the note says a place has to be picked.
   */
  interface Props extends PlaceSearch {
    initial: string;
    picked: PlaceValue | null;
    onPick: (place: PlaceValue | null) => void;
    onLocate: () => void;
  }

  let { initial, picked, onPick, onLocate, search, failure }: Props = $props();

  // svelte-ignore state_referenced_locally
  let query = $state(initial);
  let results = $state<PlaceValue[]>([]);
  let message = $state('');
  let searching = $state(false);
  let asked = 0;

  async function run(): Promise<void> {
    const text = query.trim();
    if (text.length < 2) return;
    const mine = ++asked;
    searching = true;
    try {
      const found = await search(text, 6);
      if (mine !== asked) return;
      results = found; // the last results stay put until new ones arrive
      message = found.length ? '' : t('No places match.');
      const only = found.length === 1 ? found[0] : undefined;
      if (only) onPick(only);
    } catch (e) {
      if (mine === asked) message = failure(e);
    } finally {
      if (mine === asked) searching = false;
    }
  }

  function typed(): void {
    // An answer still on its way was for other words.
    asked++;
    searching = false;
    message = '';
    if (picked) onPick(null);
  }

  const note = $derived(
    message ||
      (picked || !query.trim() || query.trim() === initial.trim()
        ? ''
        : t('Search, then pick a place from the list.')),
  );

  const area = (p: PlaceValue): string => [p.region, p.country].filter(Boolean).join(', ');
  const name = (p: PlaceValue): string => p.displayLabel.split(',')[0] ?? p.displayLabel;
</script>

<div class="place-search">
  <label class="place-search-field">
    <ToolbarIcon name="map-pin" />
    <input
      aria-label={t('Search a place')}
      placeholder={t('Search a place')}
      bind:value={query}
      autocomplete="off"
      enterkeyhint="search"
      oninput={typed}
      onkeydown={(e) => {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        void run();
      }}
    />
    <PlaceSearchButton {searching} disabled={query.trim().length < 2} onSearch={() => void run()} />
  </label>
  <ul class="place-search-list">
    <li>
      <button type="button" onclick={onLocate}>
        <ToolbarIcon name="locate" />
        <span
          ><strong>{t('Use my location')}</strong><small>{t('Ask this device once')}</small></span
        >
      </button>
    </li>
    {#each results as place, i (i)}
      <li>
        <button
          type="button"
          class:picked={picked?.providerPlaceId === place.providerPlaceId &&
            picked?.displayLabel === place.displayLabel}
          onclick={() => onPick(place)}
        >
          <ToolbarIcon name="map-pin" />
          <span><strong>{name(place)}</strong><small>{area(place)}</small></span>
        </button>
      </li>
    {/each}
  </ul>
  <p class="place-search-note" role="status">{note}</p>
</div>
