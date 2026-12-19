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
   * (bright direct links, grey further out) when a Links tab asked for it. Spaces with no
   * place have no lines here; their Links tab lists them (owner, 19 Dec).
   */
  let { s, view }: { s: MapPanelState; view: MapView } = $props();

  const links = untrack(() => new LinksState(s, view));

  $effect(() => {
    void mapLinks.prefs.past;
    return links.start();
  });

  // Opening a web, or growing it, fits the map to every place in it (owner, 19 Dec: "it
  // should open at a view that makes them all visible").
  // Arriving from a Links tab, the map first goes to the space's place: fit once that's done
  // (`settled`).
  let fitted = '';
  $effect(() => {
    const key = `${mapLinks.focus}|${links.grown.join(',')}|${links.whole}|${!!links.page}|${s.settled}`;
    if (!mapLinks.focus || !links.page || !view.adapter || key === fitted) return;
    fitted = key;
    view.showPoints(
      untrack(() => links.points()),
      () => links.draw(),
    );
  });

  // Draw again whenever the map settles or is made anew (full screen), not only when the
  // lines change: a fresh map has no lines on it.
  $effect(() => {
    void links.shown;
    void s.settled;
    void view.adapter;
    void tick().then(() => links.draw());
  });

  $effect(() => {
    const adapter = view.adapter;
    if (!adapter || !links.on) return;
    // Lines show only while both pins are on screen, so every move recounts them.
    // Clusters re-form just after a zoom, so count again once the map settles.
    let settle: ReturnType<typeof setTimeout> | undefined;
    adapter.onMove?.(() => {
      links.camera++;
      clearTimeout(settle);
      settle = setTimeout(() => links.camera++, 400);
    });
    return () => {
      clearTimeout(settle);
      adapter.onMove?.(null);
    };
  });

  $effect(() => links.tapped(s.selectedId));
  $effect(() => {
    void mapLinks.token;
    links.grown = [];
    links.whole = false;
  });
</script>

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
