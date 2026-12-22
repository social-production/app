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
  /** `quick`: the tab's full list (with its votes) is still loading, so the voted links show
   * here from the index meanwhile (owner's review, 21 Dec: it took up to two minutes). */
  let { project, quick = false }: { project: Project; quick?: boolean } = $props();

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
  const voted = $derived(
    (page?.edges ?? []).filter(
      (e) => e.kind === 'voted' && e.active && (e.a === project.id || e.b === project.id),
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
    openPlaceOnMap(c?.location_label || c?.title || t('Map'), spot, `/projects/${project.id}`);
  }
</script>

<button class="qr-card-row links-map-row" type="button" onclick={show}>
  <span class="qr-card-icon" aria-hidden="true"><ToolbarIcon name="link" /></span>
  <span class="qr-card-copy">
    <strong>{t('Show links on the map')}</strong>
    <small>{t('Its web: voted links and what moved')}</small>
  </span>
  <svg
    class="flip"
    aria-hidden="true"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"><path d="m9 6 6 6-6 6" stroke-linecap="round" stroke-linejoin="round" /></svg
  >
</button>

{#if quick && voted.length > 0}
  <section class="links-moved" aria-labelledby="links-quick-title">
    <h3 id="links-quick-title">
      <i class="links-swatch" aria-hidden="true"></i>{t('Linked')}
    </h3>
    {#each voted as e (`${e.a}-${e.b}`)}
      {@const other = e.a === project.id ? e.b : e.a}
      <a class="links-moved-row" href={resolve('/projects/[id]', { id: other })}>
        <strong>{title(other)}</strong>
        <small>{t('Voted link')}</small>
      </a>
    {/each}
    <p class="links-quick-note">{t('Loading open votes…')}</p>
  </section>
{/if}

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
