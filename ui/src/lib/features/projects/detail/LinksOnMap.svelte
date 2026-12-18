<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { resolve } from '$app/paths';
  import ToolbarIcon from '#lib/components/icons/ToolbarIcon.svelte';
  import { LINK_KIND_LABELS, type LinkEdge, type LinksPage } from '#lib/domain/linkWeb.ts';
  import type { Project } from '#lib/domain/projects.ts';
  import { listMapLinks } from '#lib/services/mapLinks.ts';
  import { openPlaceOnMap } from '#lib/stores/mapFocus.svelte.ts';
  import { showLinksOf } from '#lib/stores/mapLinks.svelte.ts';
  import '#lib/components/styles/ux/maplinks.css';

  /**
   * The Links tab's map half (ADR 0154): "Show links on the map" opens the map on this
   * space's web, and the automatic links (what moved between it and other spaces) list here,
   * under the voted ones.
   */
  let { project }: { project: Project } = $props();

  let page = $state<LinksPage | null>(null);

  $effect(() => {
    void project.id;
    listMapLinks(true).then(
      (p) => (page = p),
      () => (page = null),
    );
  });

  const moved = $derived(
    (page?.edges ?? []).filter(
      (e) => e.kind !== 'voted' && (e.a === project.id || e.b === project.id),
    ),
  );
  const title = (id: string): string => page?.nodes.find((n) => n.id === id)?.title ?? '';

  function line(e: LinkEdge): string {
    const out = e.a === project.id;
    const what = t(LINK_KIND_LABELS[e.kind]);
    return out
      ? t('{what} → {to}', { what, to: title(e.b) })
      : t('{what} from {from}', { what, from: title(e.a) });
  }

  function show(): void {
    const c = project.charter;
    showLinksOf(project.id);
    const spot =
      c?.place?.latitude != null && c.place.longitude != null
        ? { latitude: c.place.latitude, longitude: c.place.longitude }
        : null;
    openPlaceOnMap(c?.location_label || c?.title || 'Map', spot, `/projects/${project.id}`);
  }
</script>

<button class="links-map-button" type="button" onclick={show}>
  <ToolbarIcon name="link" />{t('Show links on the map')}
</button>

{#if moved.length > 0}
  <section class="links-moved" aria-labelledby="links-moved-title">
    <h3 id="links-moved-title">
      <i class="links-swatch dashed" aria-hidden="true"></i>{t('Automatic')}
    </h3>
    {#each moved as e (`${e.a}-${e.b}-${e.kind}`)}
      {@const other = e.a === project.id ? e.b : e.a}
      <a
        class="links-moved-row"
        class:ended={!e.active}
        href={resolve('/projects/[id]', { id: other })}
      >
        <strong>{title(other)}</strong>
        <small>{line(e)}{e.active ? '' : ` · ${t('ended')}`}</small>
      </a>
    {/each}
  </section>
{/if}
