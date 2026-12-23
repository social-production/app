<script lang="ts">
  import { getContext, tick } from 'svelte';
  import type { MapMarkerItem } from '#lib/domain/mapMarkers.ts';
  import { SPACE_PICTURES, type SpacePictureOf } from '#lib/domain/scopes.ts';
  import type { PinPictures } from '#lib/maps/adapter.ts';
  import { mapLinks, showLinksOf } from '#lib/stores/mapLinks.svelte.ts';
  import MapPeek from './MapPeek.svelte';
  import MapSpot from './MapSpot.svelte';
  import { cardOf } from './mapCards.ts';
  import { tappedCard } from './mapSessions.ts';
  import { markerHref } from './markerHref.ts';
  import type { MapView } from './mapView.ts';
  import { isAnother, spaceIds } from './tapped.ts';
  import type { MapPanelState } from './panelState.svelte.ts';

  /**
   * What a tap on the map opens: a pin's card, or the list of things at a stacked spot (Map pin
   * counts option B, owner 2026-12-02). It also hands the pins their space's pictures.
   */
  interface Props {
    s: MapPanelState;
    view: MapView;
    onClose: () => void;
    /** Make the map full screen, where the links' card fits. */
    onExpand: () => Promise<void>;
  }
  let { s, view, onClose, onExpand }: Props = $props();

  const pictures = getContext<SpacePictureOf | undefined>(SPACE_PICTURES);
  const pictureOf = (item: MapMarkerItem): string | null => {
    const hash = cardOf(s.cards, item)?.picture;
    return hash ? (pictures?.(hash) ?? null) : null;
  };
  const tapped = $derived(tappedCard(s.allItems, s.selectedId));
  /** The tapped space, when it has links: its card offers "Links". */
  const linkedSpace = $derived.by(() => {
    const head = tapped?.head;
    return head ? (spaceIds(head).find((id) => mapLinks.linked.includes(id)) ?? null) : null;
  });
  /** The place whose links are shown has the links' card; any other pin shows its own (owner,
   * 23 Dec 2026: "if links are showing and we click on another pin it should show first popup"). */
  const onLinksCard = $derived(!!mapLinks.focus && !isAnother(tapped?.head, mapLinks.focus));

  /** Its links, on the full map: the small one has no room for them. */
  async function links(id: string): Promise<void> {
    if (s.smallMap) await onExpand();
    showLinksOf(id, true);
  }

  // The card covers part of the map: move the tapped pin into what's left (owner, 23 Dec).
  $effect(() => {
    const id = tapped && !onLinksCard ? s.selectedId : null;
    void s.smallMap;
    if (id) void tick().then(() => view.reveal(id));
  });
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

{#if tapped && !onLinksCard}
  <MapPeek
    item={tapped.head}
    card={cardOf(s.cards, tapped.head)}
    sessions={tapped.sessions}
    href={markerHref(tapped.head)}
    hrefOf={markerHref}
    onClose={() => view.select(null)}
    onOpen={() => (view.select(null), onClose())}
    small={s.smallMap}
    onLinks={linkedSpace ? () => void links(linkedSpace) : undefined}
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
