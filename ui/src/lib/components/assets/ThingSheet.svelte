<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import OverlaySheet from '#lib/components/overlay/OverlaySheet.svelte';
  import { thingKindLabel } from '#lib/domain/assetTable.ts';
  import { assetColumns, availability, type AssetItem } from '#lib/domain/assets.ts';

  import CategoryIcon from './CategoryIcon.svelte';

  /** One commons item's details, over the list it was tapped in (owner, 23 Dec 2026: details
   * first, not straight to the project that keeps it). */
  interface Props {
    thing: AssetItem & { managerTitle?: string; holder?: string; frozen?: boolean };
    /** The page of the group that keeps it, where it can be asked for; absent when there. */
    href?: string;
    onClose: () => void;
  }
  let { thing, href, onClose }: Props = $props();

  const c = $derived(assetColumns(thing));
  const free = $derived(availability(thing));
</script>

<OverlaySheet
  open
  title={thing.name}
  labelledById="thing-sheet-title"
  rootClass="setting-sheet thing-sheet"
  {onClose}
>
  <div class="thing-sheet-body">
    <div class="thing-sheet-head">
      <CategoryIcon category={thing.category} />
      <span class="thing-copy">
        <small>{thingKindLabel(thing.category)}</small>
        {#if thing.placeLabel}<small>{thing.placeLabel}</small>{/if}
      </span>
      <span class={`thing-tag ${free.tone}`}>{free.label}</span>
    </div>
    {#if thing.counting !== 'booked'}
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
    {#if thing.description}<p>{thing.description}</p>{/if}
    {#if thing.managerTitle}
      <dl class="thing-keepers">
        <div>
          <dt>{t('Managed by')}</dt>
          <dd>{thing.managerTitle}</dd>
        </div>
        {#if thing.holder}
          <div>
            <dt>{t('Legal holder')}</dt>
            <dd>{thing.holder}{thing.frozen ? ` · ${t('Frozen holder')}` : ''}</dd>
          </div>
        {/if}
      </dl>
    {/if}
    {#if href}<a class="thing-go-there" {href}>{t('Go to where it’s kept')}</a>{/if}
  </div>
</OverlaySheet>
