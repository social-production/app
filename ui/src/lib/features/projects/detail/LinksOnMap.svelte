<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import ToolbarIcon from '#lib/components/icons/ToolbarIcon.svelte';
  import type { Project } from '#lib/domain/projects.ts';
  import { openPlaceOnMap } from '#lib/stores/mapFocus.svelte.ts';
  import { showLinksOf } from '#lib/stores/mapLinks.svelte.ts';

  /** The Links tab's "See these links on the map" (ADR 0154): the map opens on this space's web. */
  let { project }: { project: Project } = $props();

  function show(): void {
    const c = project.charter;
    showLinksOf(project.id);
    const spot =
      c?.place?.latitude != null && c.place.longitude != null
        ? { latitude: c.place.latitude, longitude: c.place.longitude }
        : null;
    openPlaceOnMap(c?.location_label || c?.title || t('Map'), spot, `/projects/${project.id}`);
  }
</script>

<button class="links-map-button" type="button" onclick={show}>
  <ToolbarIcon name="map" />{t('See these links on the map')}
</button>
