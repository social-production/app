<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { page } from '$app/state';
  import { placeOnMap } from '#lib/components/map/placeOnMap.ts';
  import { shortPlace } from '#lib/domain/shortPlace.ts';

  import FactRow from './FactRow.svelte';

  /** A detail page's place as a facts row that opens the app's map on it; "online" stays a
   * plain row (Detail Pages Cleanup §3). It reads short ("Princes Park, Carlton North"), as on
   * the feed card; the map still searches the full address (walkthrough, 2026-12-15). */
  interface Props {
    place: string;
    /** The place's own spot, when known: the map opens there instead of searching the name. */
    spot?: { latitude: number; longitude: number } | null;
  }
  let { place, spot = null }: Props = $props();
  const map = placeOnMap();

  const where = $derived(place.trim());
  const mappable = $derived(!!where && where.toLowerCase() !== 'online');

  function show(e: MouseEvent): void {
    if (!map || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    map.show(where, page.url.pathname, spot);
  }
</script>

{#if mappable}
  <FactRow
    icon="where"
    title={shortPlace(where)}
    sub={t('Show on the map')}
    href={`https://www.openstreetmap.org/search?query=${encodeURIComponent(where)}`}
    external
    onclick={show}
  />
{:else if where}
  <FactRow icon="where" title={shortPlace(where)} />
{/if}
