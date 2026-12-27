<script lang="ts">
  import { msg, t } from '#lib/i18n/index.ts';
  import { onMount, tick } from 'svelte';
  import { portal } from '#lib/components/actions/portal.ts';
  import {
    emptyPlaceValue,
    onlinePlaceValue,
    typedPlaceValue,
    type PlaceMode,
    type PlaceQuickPick,
    type PlaceValue,
  } from '#lib/domain/places.ts';
  import { listStyleFor, locateTyped } from './placeTyped.ts';
  import PinOnMapButton from './PinOnMapButton.svelte';
  import PlaceModeRow from './PlaceModeRow.svelte';
  import PlaceQuickPicks from './PlaceQuickPicks.svelte';
  import PlaceSearchButton from './PlaceSearchButton.svelte';
  import '#lib/components/styles/location.css';

  /** web's LocationPicker (ADR 0080); typed names get a spot, or one placed by hand on a map.
   * It searches on Enter or the button, never while typing (OpenStreetMap's rules, ADR 0185). */
  interface Props {
    value: PlaceValue;
    onChange: (value: PlaceValue) => void;
    search: (query: string, limit: number) => Promise<PlaceValue[]>;
    /** A sentence for people, from the search's failure (rate limit vs. outage). */
    failure: (error: unknown) => string;
    modes?: PlaceMode[];
    compact?: boolean;
    elevated?: boolean;
    placeholder?: string;
    disabled?: boolean;
    portaled?: boolean;
    preferAbove?: boolean;
    preserveCoordsWhileEditing?: boolean;
    quickPicks?: PlaceQuickPick[];
  }

  let {
    value,
    onChange,
    search,
    failure,
    modes = ['physical', 'online'],
    compact = false,
    elevated = false,
    placeholder = t('Search a place'),
    disabled = false,
    portaled = false,
    preferAbove = false,
    preserveCoordsWhileEditing = false,
    quickPicks = [],
  }: Props = $props();

  let query = $state('');
  let suggestions = $state<PlaceValue[]>([]);
  let searching = $state(false);
  let searchError = $state('');
  let listOpen = $state(false);
  let editing = false;
  let input = $state<HTMLInputElement>();
  let list = $state<HTMLUListElement>();
  let listStyle = $state('');
  let asked = 0;
  /** The last search that was answered, so the same words aren't looked up twice. */
  let answered = $state<{ query: string; found: PlaceValue[] } | null>(null);
  const nothing = $derived(answered?.query === query.trim() && answered.found.length === 0);

  $effect.pre(() => {
    const label = value.displayLabel;
    if (!editing) query = label;
  });

  async function position() {
    if (!portaled || !input || !list) return;
    // Its own width first: a narrow list wraps, and only then is its height the real one.
    if (!listStyle) listStyle = `width: ${input.getBoundingClientRect().width}px;`;
    await tick();
    if (!input || !list) return;
    listStyle = listStyleFor(input.getBoundingClientRect(), list.getBoundingClientRect());
  }

  async function locate(label: string) {
    const known = answered?.query === label ? answered.found : null;
    const found = await locateTyped(label, known ? () => Promise.resolve(known) : search);
    if (found && value.displayLabel.trim() === label && value.latitude == null) setValue(found);
  }

  async function lookup() {
    const trimmed = query.trim();
    if (trimmed.length < 2) return;
    const ticket = ++asked;
    searching = true;
    searchError = '';
    try {
      const found = await search(trimmed, 8);
      if (ticket !== asked) return;
      answered = { query: trimmed, found };
      suggestions = found;
      listOpen = found.length > 0 && document.activeElement === input;
      if (listOpen) requestAnimationFrame(() => void position());
    } catch (error) {
      if (ticket !== asked) return;
      suggestions = [];
      listOpen = false;
      searchError = failure(error);
    } finally {
      if (ticket === asked) searching = false;
    }
  }

  function setValue(next: PlaceValue, syncQuery = true) {
    if (syncQuery) query = next.displayLabel;
    onChange(next);
  }

  function closeList() {
    editing = false;
    listOpen = false;
    suggestions = [];
  }

  function pick(item: PlaceValue) {
    closeList();
    setValue({ ...item, mode: item.isOnline ? 'online' : 'physical' });
  }

  function commitTyped(label: string) {
    const trimmed = label.trim();
    if (!trimmed) return;
    closeList();
    setValue({ ...typedPlaceValue(trimmed), precision: value.precision });
    void locate(trimmed);
  }

  function onfocus() {
    editing = true;
    if (suggestions.length > 0) {
      listOpen = true;
      requestAnimationFrame(() => void position());
    }
  }

  function oninput() {
    editing = true;
    // Answers to other words would mislead, also ones still on their way.
    asked++;
    searching = false;
    searchError = '';
    listOpen = false;
    suggestions = [];
    const trimmed = query.trim();
    if (value.mode === 'physical' && trimmed && !preserveCoordsWhileEditing) {
      setValue({ ...typedPlaceValue(trimmed), precision: value.precision }, false);
    }
  }

  function onblur() {
    // Suggestion taps keep focus (mousedown is prevented), so a blur means you left.
    closeList();
    const trimmed = query.trim();
    if (trimmed === value.displayLabel.trim() && value.latitude != null) return;
    if (preserveCoordsWhileEditing) {
      if (trimmed) query = value.displayLabel;
      return;
    }
    setValue({ ...typedPlaceValue(trimmed), precision: value.precision });
    if (trimmed) void locate(trimmed);
  }

  function onkeydown(event: KeyboardEvent) {
    if (event.key !== 'Enter') return;
    const trimmed = query.trim();
    if (!trimmed) return;
    event.preventDefault();
    const first = suggestions[0];
    if (listOpen && first) pick(first);
    else if (trimmed.length < 2 || answered?.query === trimmed) commitTyped(query);
    else void lookup();
  }

  function selectMode(mode: PlaceMode) {
    editing = false;
    if (mode === 'online') setValue(onlinePlaceValue());
    else if (mode === 'tbd')
      setValue({ ...emptyPlaceValue('tbd'), displayLabel: msg('To be decided') });
    else setValue(emptyPlaceValue('physical'));
  }

  function selectQuickPick(choice: PlaceQuickPick) {
    closeList();
    setValue({ ...choice.value, mode: 'physical', isOnline: false });
  }

  onMount(() => {
    const reposition = () => {
      if (listOpen && document.activeElement === input) void position();
    };
    window.addEventListener('resize', reposition);
    window.addEventListener('scroll', reposition, true);
    return () => {
      window.removeEventListener('resize', reposition);
      window.removeEventListener('scroll', reposition, true);
    };
  });
</script>

{#snippet suggestionList()}
  <ul
    bind:this={list}
    class="suggestions"
    class:portaled
    class:prefer-above={preferAbove && !portaled}
    style={portaled ? listStyle : undefined}
  >
    {#each suggestions as suggestion (suggestion.providerPlaceId ?? suggestion.displayLabel)}
      <li>
        <button
          type="button"
          onmousedown={(e) => e.preventDefault()}
          onclick={() => pick(suggestion)}
        >
          {suggestion.displayLabel}
        </button>
      </li>
    {/each}
  </ul>
{/snippet}

<div class="location-picker" class:compact class:elevated>
  {#if modes.length > 1}
    <PlaceModeRow {modes} current={value.mode} {disabled} onSelect={selectMode} />
  {/if}

  {#if value.mode === 'physical'}
    <div class="search-wrap">
      <div class="place-search-line">
        <input
          bind:this={input}
          {disabled}
          {placeholder}
          aria-label={t('Place')}
          bind:value={query}
          autocomplete="off"
          enterkeyhint="search"
          {onfocus}
          {oninput}
          {onblur}
          {onkeydown}
        />
        <PlaceSearchButton
          {searching}
          disabled={disabled || query.trim().length < 2}
          onSearch={() => {
            input?.focus();
            void lookup();
          }}
        />
      </div>
      {#if searchError}<p class="error" role="alert">{searchError}</p>{/if}
      {#if nothing}<p class="tbd-label" role="status">{t('No places match.')}</p>{/if}
      {#if !compact && query.trim() && query.trim() !== value.displayLabel.trim()}
        <button class="use-typed-name" type="button" onclick={() => commitTyped(query)}>
          {t('Use “{name}” as the place name', { name: query.trim() })}
        </button>
      {/if}
      {#if listOpen && suggestions.length > 0}
        {#if portaled}
          <!-- Portaled lists keep the root class so the ported styles still reach them. -->
          <div class="location-picker location-portal" use:portal>{@render suggestionList()}</div>
        {:else}
          {@render suggestionList()}
        {/if}
      {/if}
    </div>
    {#if !preserveCoordsWhileEditing}
      <PinOnMapButton {value} {disabled} {search} onPlace={setValue} />
    {/if}
    {#if quickPicks.length > 0}
      <PlaceQuickPicks picks={quickPicks} {value} {elevated} {disabled} onPick={selectQuickPick} />
    {/if}
  {:else if value.mode !== 'online'}
    <p class="tbd-label">{t('Location will be decided later.')}</p>
  {/if}
</div>
