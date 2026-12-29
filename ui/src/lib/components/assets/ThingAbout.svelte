<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { thingKindLabel } from '#lib/domain/assetTable.ts';
  import { assetColumns, type AssetItem } from '#lib/domain/assets.ts';

  import ThingPic from './ThingPic.svelte';

  /** What one commons item is: its photo and description, how many there are, then who manages it
   * and who legally holds it, each opening its own page. */
  interface Props {
    thing: AssetItem & { managerTitle?: string; holder?: string; frozen?: boolean };
    managerHref: string;
    holderHref: string;
    /** Finds a photo's address (`scopeImageUrl`). */
    photoUrl?: ((hash: string) => Promise<string | null>) | undefined;
    /** One of its links was followed. */
    onLeave: () => void;
  }
  let { thing, managerHref, holderHref, photoUrl, onLeave }: Props = $props();

  const PEOPLE =
    'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM3 20a6 6 0 0 1 12 0M16 4.5a3.5 3.5 0 0 1 0 6.3M17.5 14.5A6 6 0 0 1 21 20';
  const BUILDING = 'M5 21V9l7-5 7 5v12M3 21h18M9.5 12h1M13.5 12h1M10 21v-4h4v4';

  const c = $derived(assetColumns(thing));
  /** A single thing's tag says it all; several need their numbers. */
  const counted = $derived(
    thing.counting === 'quantity' || (thing.counting === 'each' && thing.count > 1),
  );
</script>

{#snippet keeper(label: string, name: string, href: string, icon: string)}
  <a class="thing-keeper" {href} onclick={onLeave}>
    <span class="thing-icon" aria-hidden="true"
      ><svg viewBox="0 0 24 24"><path d={icon} /></svg></span
    >
    <span class="thing-copy"><small>{label}</small><b>{name}</b></span>
    <svg class="thing-go flip" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg
    >
  </a>
{/snippet}

<ThingPic category={thing.category} photo={thing.photo} load={photoUrl} big />
<div class="thing-about">
  {#if thing.description}<p>{thing.description}</p>{/if}
  <small>{thingKindLabel(thing.category)}{thing.placeLabel ? ` · ${thing.placeLabel}` : ''}</small>
</div>
{#if counted}
  <dl class="thing-facts">
    <div>
      <dt>{t('Quantity')}</dt>
      <dd>{c.qty}</dd>
    </div>
    <div>
      <dt>{t('Storage')}</dt>
      <dd>{c.stored}</dd>
    </div>
    <div>
      <dt>{t('In use')}</dt>
      <dd>{c.inUse}</dd>
    </div>
  </dl>
{/if}
{#if thing.managerTitle}
  {@render keeper(t('Managed by'), thing.managerTitle, managerHref, PEOPLE)}
{/if}
{#if thing.holder}
  {@render keeper(
    t('Holding body'),
    `${thing.holder}${thing.frozen ? ` · ${t('Frozen holding body')}` : ''}`,
    holderHref,
    BUILDING,
  )}
{/if}
