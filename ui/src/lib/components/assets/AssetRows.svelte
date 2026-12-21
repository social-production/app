<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { assetColumns, type AssetItem } from '#lib/domain/assets.ts';

  /** An inventory as columns: the item and where it's kept, then quantity, in storage, in use. */
  let { assets }: { assets: AssetItem[] } = $props();
</script>

<table class="as-table">
  <thead>
    <tr>
      <th>{t('Item')}</th>
      <th class="num">{t('Quantity')}</th>
      <th class="num">{t('Storage')}</th>
      <th class="num">{t('In use')}</th>
    </tr>
  </thead>
  <tbody>
    {#each assets as a (a.id)}
      {@const c = assetColumns(a)}
      <tr>
        <td>
          <b>{a.name}</b>
          {#if c.tag}<span class={`as-st as-${c.tag.tone}`}
              ><i aria-hidden="true"></i>{t(c.tag.label)}</span
            >{/if}
          {#if a.placeLabel}<small>{a.placeLabel}</small>{/if}
        </td>
        <td class="num">{c.qty}</td>
        <td class="num">{t(c.stored)}</td>
        <td class={['num', c.inUse !== '0' && c.inUse !== '—' && 'as-out']}>{t(c.inUse)}</td>
      </tr>
    {/each}
  </tbody>
</table>
