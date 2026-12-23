<script lang="ts">
  import { locale, t } from '#lib/i18n/index.ts';
  import KindGlyph from '#lib/components/icons/KindGlyph.svelte';
  import ToolbarIcon from '#lib/components/icons/ToolbarIcon.svelte';
  import { KIND_LABELS, kindColor, kindOfMarker } from '#lib/domain/kindGlyphs.ts';
  import type { MapMarkerItem } from '#lib/domain/mapMarkers.ts';
  import { shortPlace } from '#lib/domain/shortPlace.ts';
  import { wall } from '#lib/domain/zone.ts';
  import { mapCard } from './mapCard.ts';
  import { sessionsFor } from './mapSessions.ts';

  /**
   * A tapped stack (Map pin counts option B, owner 2026-12-02): everything at one spot, to pick
   * one; picking it opens its usual card.
   */
  interface Props {
    /** The things at the spot, front pin first. */
    items: MapMarkerItem[];
    /** Every marker on the map, for each thing's next session. */
    all: MapMarkerItem[];
    pictureOf: (item: MapMarkerItem) => string | null;
    onPick: (id: string) => void;
    onClose: () => void;
  }

  let { items, all, pictureOf, onPick, onClose }: Props = $props();

  const place = $derived(shortPlace(items[0]?.displayLabel ?? ''));
  const when = (iso: string | null): string => {
    if (!iso) return '';
    const d = wall(Date.parse(iso));
    return `${d.toLocaleDateString(locale(), { weekday: 'short', day: 'numeric', month: 'short' })}, ${d.toLocaleTimeString(locale(), { hour: 'numeric', minute: '2-digit' })}`;
  };
  const line = (item: MapMarkerItem): string => {
    const next = sessionsFor(all, item)[0]?.scheduledAt ?? item.scheduledAt;
    return [t(KIND_LABELS[kindOfMarker(item)]), when(next)].filter(Boolean).join(' · ');
  };
</script>

<div
  class="map-peek map-spot"
  use:mapCard
  role="dialog"
  aria-label={t('{n} things here', { n: items.length })}
>
  <div class="map-peek-head">
    <div>
      <b
        >{place
          ? t('{n} things at {place}', { n: items.length, place })
          : t('{n} things here', { n: items.length })}</b
      >
      <small>{t('Pick one to see it')}</small>
    </div>
    <button class="map-peek-close" type="button" aria-label={t('Close')} onclick={onClose}>
      <ToolbarIcon name="x" />
    </button>
  </div>
  <ul class="map-spot-list">
    {#each items as item (item.id)}
      {@const picture = pictureOf(item)}
      <li>
        <button
          class="map-spot-row"
          type="button"
          style={`--pin: ${kindColor(kindOfMarker(item))}`}
          onclick={() => onPick(item.id)}
        >
          <span class="map-spot-icon"
            >{#if picture}<img src={picture} alt="" />{:else}<KindGlyph
                kind={kindOfMarker(item)}
                size={16}
              />{/if}</span
          >
          <span class="map-spot-copy">
            <b>{item.entityType === 'activity' ? (item.parentTitle ?? item.title) : item.title}</b>
            <small>{line(item)}</small>
          </span>
          <svg class="map-spot-go flip" viewBox="0 0 24 24" aria-hidden="true"
            ><path d="m9 6 6 6-6 6" /></svg
          >
        </button>
      </li>
    {/each}
  </ul>
</div>
