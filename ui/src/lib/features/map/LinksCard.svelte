<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { spaceHref } from '#lib/components/cards/spaceHref.ts';
  import KindGlyph from '#lib/components/icons/KindGlyph.svelte';
  import ToolbarIcon from '#lib/components/icons/ToolbarIcon.svelte';
  import { KIND_LABELS, kindColor, kindOf } from '#lib/domain/kindGlyphs.ts';
  import { howLinked, type LinkedPlace, type LinkNode } from '#lib/domain/linkWeb.ts';
  import type { CharterMode } from '#lib/domain/projects.ts';

  import { mapCard } from './mapCard.ts';

  /**
   * The links of one place on the map (drawing "Links and commons, tidied", owner 23 Dec 2026):
   * what it is linked to and how, one row a place. A row opens that place's own card, as its pin
   * does. On the small map it is one line that opens the full one.
   */
  interface Props {
    place: LinkNode;
    linked: LinkedPlace[];
    whole: boolean;
    /** The small map: no room for the list. */
    small: boolean;
    pictureOf: (id: string) => string | null;
    /** The place whose links were shown before, to go back to. */
    before: LinkNode | null;
    onBack: () => void;
    onPick: (place: LinkNode) => void;
    onWhole: (whole: boolean) => void;
    onExpand: () => void;
    onOpen: () => void;
    onClose: () => void;
  }

  let {
    place,
    linked,
    whole,
    small,
    pictureOf,
    before,
    onBack,
    onPick,
    onWhole,
    onExpand,
    onOpen,
    onClose,
  }: Props = $props();

  let folded = $state(false);
  const count = $derived(
    linked.length === 1 ? t('Linked to 1 place') : t('Linked to {n} places', { n: linked.length }),
  );
  const href = (n: LinkNode) => spaceHref(n.mode as CharterMode, n.id);
  const onMap = (n: LinkNode): boolean => n.latitude != null && n.longitude != null;
</script>

{#snippet icon(node: LinkNode)}
  {@const kind = kindOf(node.mode)}
  {@const picture = pictureOf(node.id)}
  <span
    class="map-peek-icon"
    class:has-picture={!!picture}
    style={`--pin: ${kindColor(kind)}`}
    aria-hidden="true"
    >{#if picture}<img src={picture} alt="" />{:else}<KindGlyph {kind} size={18} />{/if}</span
  >
{/snippet}

{#snippet copy(link: LinkedPlace)}
  <span class="links-row-copy">
    <b>{link.node.title}</b>
    <small
      ><i class="links-swatch" class:dashed={!link.kinds.includes('voted')} aria-hidden="true"
      ></i>{howLinked(link)}</small
    >
    {#if !onMap(link.node)}<small>{t('Not on the map')}</small>{/if}
  </span>
  <svg class="map-spot-go flip" viewBox="0 0 24 24" aria-hidden="true"
    ><path d="m9 6 6 6-6 6" /></svg
  >
{/snippet}

<div
  class="map-peek links-focus"
  use:mapCard
  role="dialog"
  aria-label={t('Links of {title}', { title: place.title })}
>
  {#if !small}
    <button
      class="links-fold"
      type="button"
      aria-expanded={!folded}
      aria-label={folded ? t('Show the links') : t('Fold the links away')}
      onclick={() => (folded = !folded)}><i></i></button
    >
  {/if}
  {#if before && !small}
    <button class="links-back" type="button" onclick={onBack}
      ><svg class="flip" viewBox="0 0 24 24" aria-hidden="true"><path d="m15 6-6 6 6 6" /></svg
      ><span>{t('Back to {title}', { title: before.title })}</span></button
    >
  {/if}
  <div class="map-peek-head">
    {@render icon(place)}
    <div>
      <b>{place.title}</b>
      <small>{small || folded ? count : t(KIND_LABELS[kindOf(place.mode)])}</small>
    </div>
    <button class="map-peek-close" type="button" aria-label={t('Close')} onclick={onClose}>
      <ToolbarIcon name="x" />
    </button>
  </div>
  {#if small}
    <div class="map-peek-actions">
      <button class="map-peek-primary" type="button" onclick={onExpand}>{t('See its links')}</button
      >
    </div>
  {:else if !folded}
    <h3>{count}</h3>
    {#if linked.length}
      <ul class="links-rows">
        {#each linked as link (link.node.id)}
          <li>
            {#if onMap(link.node)}
              <button class="links-row" type="button" onclick={() => onPick(link.node)}>
                {@render icon(link.node)}{@render copy(link)}
              </button>
            {:else}
              <a class="links-row" href={href(link.node)} onclick={onOpen}>
                {@render icon(link.node)}{@render copy(link)}
              </a>
            {/if}
          </li>
        {/each}
      </ul>
    {/if}
    <div class="map-peek-actions">
      <div class="links-reach" role="group" aria-label={t('Which links')}>
        <button type="button" aria-pressed={!whole} class:on={!whole} onclick={() => onWhole(false)}
          >{t('Its links')}</button
        >
        <button type="button" aria-pressed={whole} class:on={whole} onclick={() => onWhole(true)}
          >{t('Whole web')}</button
        >
      </div>
      <a class="map-peek-primary" href={href(place)} onclick={onOpen}>{t('Open')}</a>
    </div>
  {/if}
</div>
