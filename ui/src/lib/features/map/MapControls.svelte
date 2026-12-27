<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import ToolbarIcon from '#lib/components/icons/ToolbarIcon.svelte';

  /** Full screen, my location and zoom, together at the map's bottom right on a computer
   * (approved drawing "Map controls float on the map", 24 Dec 2026). */
  interface Props {
    onFullscreen: () => void;
    onLocate: () => void;
    onZoom: (step: 1 | -1, event: Event) => void;
  }
  let { onFullscreen, onLocate, onZoom }: Props = $props();
</script>

{#snippet zoom(step: 1 | -1, label: string, path: string)}
  <button type="button" aria-label={label} title={label} onclick={(e) => onZoom(step, e)}>
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d={path} /></svg>
  </button>
{/snippet}

<div class="map-controls" role="group" aria-label={t('Map')}>
  <button
    type="button"
    aria-label={t('Fullscreen map')}
    title={t('Fullscreen map')}
    onclick={onFullscreen}
  >
    <ToolbarIcon name="expand" />
  </button>
  <button
    type="button"
    aria-label={t('Use my location')}
    title={t('Use my location')}
    onclick={onLocate}
  >
    <ToolbarIcon name="locate" />
  </button>
  {@render zoom(1, t('Zoom in'), 'M12 5v14M5 12h14')}
  {@render zoom(-1, t('Zoom out'), 'M5 12h14')}
</div>
