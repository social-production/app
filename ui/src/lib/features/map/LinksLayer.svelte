<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { tick, untrack } from 'svelte';
  import { mapLinks } from '#lib/stores/mapLinks.svelte.ts';

  import { LinksState } from './linksState.svelte.ts';
  import '#lib/components/styles/ux/maplinks.css';
  import type { MapPanelState } from './panelState.svelte.ts';
  import type { MapView } from './mapView.ts';

  /**
   * The links overlay on the map (ADR 0154): every link while Links is on; a space's web
   * (bright direct links, grey further out) when a Links tab asked for it; spaces with no
   * place in the "Online" tray, their lines running to its chips.
   */
  let { s, view, container }: { s: MapPanelState; view: MapView; container?: HTMLElement } =
    $props();

  const links = untrack(() => new LinksState(s, view));

  $effect(() => {
    if (!mapLinks.prefs.on) return;
    void mapLinks.prefs.past;
    return links.start();
  });

  $effect(() => {
    void links.shown;
    void tick().then(() => links.draw(container));
  });

  $effect(() => {
    const adapter = view.adapter;
    if (!adapter || !links.on) return;
    // Lines show only while both pins are on screen, so every move recounts them.
    adapter.onMove?.(() => links.camera++);
    return () => adapter.onMove?.(null);
  });

  $effect(() => links.tapped(s.selectedId));
  $effect(() => {
    void mapLinks.token;
    links.grown = [];
    links.whole = false;
  });
</script>

{#if links.on && links.tray.length > 0}
  <div class="links-tray" aria-label={t('Online, no place')}>
    <span class="links-tray-label">{t('Online')}</span>
    {#each links.tray as node (node.id)}
      <span
        bind:this={links.chips[node.id]}
        class="links-tray-chip"
        class:focus={node.id === mapLinks.focus}
        title={node.title}>{node.title.slice(0, 2).toUpperCase()}</span
      >
    {/each}
  </div>
{/if}

{#if links.on && links.focus}
  <div
    class="links-focus"
    role="region"
    aria-label={t('Links of {title}', { title: links.focus.title })}
  >
    <div class="links-focus-head">
      <strong>{links.focus.title}</strong>
      <button
        type="button"
        class="links-focus-close"
        aria-label={t('Close')}
        onclick={() => links.close()}>×</button
      >
    </div>
    <p>
      {links.direct === 1 ? t('1 direct link') : t('{n} direct links', { n: links.direct })} ·
      {t('tap a linked pin to see its links')}
    </p>
    <div class="links-legend">
      <span><i class="solid"></i>{t('Voted link')}</span>
      <span><i class="dashed"></i>{t('Moved: commons, produce →')}</span>
      <span><i class="far"></i>{t('Their links')}</span>
    </div>
    <button type="button" class="links-whole" onclick={() => (links.whole = !links.whole)}
      >{links.whole ? t('Only direct links') : t('Show the whole web')}</button
    >
  </div>
{:else if links.on}
  <div class="links-legend links-legend-floating" aria-label={t('Links')}>
    <span><i class="solid"></i>{t('Voted')}</span>
    <span><i class="dashed"></i>{t('Moved →')}</span>
    {#if links.error}<span role="alert">{t('Links could not load')}</span>{/if}
  </div>
{/if}
