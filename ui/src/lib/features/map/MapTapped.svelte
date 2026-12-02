<script lang="ts">
  import { getContext } from 'svelte';
  import type { MapMarkerItem } from '#lib/domain/mapMarkers.ts';
  import { SPACE_PICTURES, type SpacePictureOf } from '#lib/domain/scopes.ts';
  import type { PinPictures } from '#lib/maps/adapter.ts';
  import MapPeek from './MapPeek.svelte';
  import MapSpot from './MapSpot.svelte';
  import { cardOf } from './mapCards.ts';
  import { tappedCard } from './mapSessions.ts';
  import { markerHref } from './markerHref.ts';
  import type { MapView } from './mapView.ts';
  import type { MapPanelState } from './panelState.svelte.ts';

  /**
   * What a tap on the map opens: a pin's card, or the list of things at a stacked spot (Map pin
   * counts option B, owner 2026-12-02). It also hands the pins their space's pictures.
   */
  let { s, view, onClose }: { s: MapPanelState; view: MapView; onClose: () => void } = $props();

  const pictures = getContext<SpacePictureOf | undefined>(SPACE_PICTURES);
  const pictureOf = (item: MapMarkerItem): string | null => {
    const hash = cardOf(s.cards, item)?.picture;
    return hash ? (pictures?.(hash) ?? null) : null;
  };
  const tapped = $derived(tappedCard(s.allItems, s.selectedId));
  const spot = $derived(
    (s.spotIds ?? [])
      .map((id) => s.allItems.find((i) => i.id === id))
      .filter((i): i is MapMarkerItem => !!i),
  );

  // Pictures load one by one: the pins redraw when the set changes.
  let lastKey = '';
  $effect(() => {
    const byId: PinPictures = {};
    for (const item of s.allItems) {
      const url = pictureOf(item);
      if (url) byId[item.id] = url;
    }
    const key = JSON.stringify(byId);
    if (key === lastKey) return;
    lastKey = key;
    view.setPictures(byId);
  });
</script>

{#if tapped}
  <MapPeek
    item={tapped.head}
    card={cardOf(s.cards, tapped.head)}
    sessions={tapped.sessions}
    href={markerHref(tapped.head)}
    hrefOf={markerHref}
    onClose={() => view.select(null)}
    onOpen={() => (view.select(null), onClose())}
  />
{:else if spot.length > 1}
  <MapSpot
    items={spot}
    all={s.allItems}
    {pictureOf}
    onPick={(id) => view.select(id)}
    onClose={() => view.select(null)}
  />
{/if}
