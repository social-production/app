<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { getContext, tick, untrack } from 'svelte';
  import type { LinkNode } from '#lib/domain/linkWeb.ts';
  import { SPACE_PICTURES, type SpacePictureOf } from '#lib/domain/scopes.ts';
  import { backLinks, mapLinks, showLinksOf } from '#lib/stores/mapLinks.svelte.ts';

  import LinksCard from './LinksCard.svelte';
  import { LinksState } from './linksState.svelte.ts';
  import '#lib/components/styles/ux/maplinks.css';
  import type { MapPanelState } from './panelState.svelte.ts';
  import type { MapView } from './mapView.ts';
  import { nodeOf, pinOf } from './tapped.ts';

  /**
   * The links overlay on the map (ADR 0154): every link while Links is on; a space's web
   * (bright direct links, grey further out; LinksCard says what they are) when a Links tab asked for it. Spaces with no
   * place have no lines here; their Links tab lists them (owner, 19 Dec).
   */
  interface Props {
    s: MapPanelState;
    view: MapView;
    /** Make the map full screen, where the links' card fits. */
    onExpand: () => Promise<void>;
    /** Leave the map, for a page it opened. */
    onClose: () => void;
  }
  let { s, view, onExpand, onClose }: Props = $props();

  const links = untrack(() => new LinksState(s, view));

  $effect(() => {
    void mapLinks.prefs.past;
    return links.start();
  });

  // Opening a web fits the map to every place in it (owner, 19 Dec: "it
  // should open at a view that makes them all visible").
  // Arriving from a Links tab, the map first goes to the space's place: fit once that's done
  // (`settled`).
  let fitted = '';
  let small = untrack(() => s.smallMap);
  $effect(() => {
    const key = `${mapLinks.focus}|${links.whole}|${!!links.page}|${s.settled}|${s.smallMap}`;
    if (!mapLinks.focus || !links.page || !view.adapter || key === fitted) return;
    const fit = (): void =>
      view.showPoints(
        untrack(() => links.points()),
        () => links.draw(),
      );
    // Full screen on or off: the map takes a moment to reach its new size.
    const resized = fitted !== '' && small !== s.smallMap;
    [fitted, small] = [key, s.smallMap];
    if (resized) setTimeout(fit, 450);
    else void tick().then(fit);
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

  const pictures = getContext<SpacePictureOf | undefined>(SPACE_PICTURES);
  const pictureOf = (id: string): string | null => {
    const hash = s.cards[pinOf(s.allItems, id)?.id ?? id]?.picture;
    return hash ? (pictures?.(hash) ?? null) : null;
  };

  /** A row in the card: that place's own card, as if its pin was tapped. */
  function pick(node: LinkNode): void {
    const pin = pinOf(s.allItems, node.id);
    if (pin) view.select(pin.id);
    else showLinksOf(node.id, true);
  }
  $effect(() => {
    void mapLinks.token;
    links.grown = [];
    links.whole = false;
  });
</script>

{#if links.on && links.focus && !links.covered}
  <LinksCard
    place={links.focus}
    linked={links.linked}
    whole={links.whole}
    small={s.smallMap}
    {pictureOf}
    before={nodeOf(links.page, mapLinks.trail.at(-1))}
    onBack={() => (view.select(null), backLinks())}
    onPick={pick}
    onWhole={(whole) => (links.whole = whole)}
    onExpand={() => void onExpand()}
    onOpen={() => (links.close(), onClose())}
    onClose={() => links.close()}
  />
{:else if links.on && !s.selectedId && !s.spotIds}
  <div class="links-legend links-legend-floating" aria-label={t('Links')}>
    <span><i class="solid"></i>{t('Voted')}</span>
    <span><i class="dashed"></i>{t('Moved →')}</span>
    {#if links.error}<span role="alert">{t('Links could not load')}</span>{/if}
  </div>
{/if}
