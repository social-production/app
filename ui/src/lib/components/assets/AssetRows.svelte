<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { assetQuantity, assetState, type AssetItem } from '#lib/domain/assets.ts';

  /** An inventory as rows: name and where it is, status, quantity (mockup "Group"). */
  let { assets }: { assets: AssetItem[] } = $props();
</script>

<table class="as-table">
  <thead>
    <tr><th>{t('Asset')}</th><th>{t('Status')}</th><th class="num">{t('Qty')}</th></tr>
  </thead>
  <tbody>
    {#each assets as a (a.id)}
      {@const s = assetState(a)}
      <tr>
        <td>
          <b>{a.name}</b>
          {#if a.lent > 0}<small>{t('{n} lent out', { n: a.lent })}</small>{/if}
          {#if a.placeLabel}<small>{a.placeLabel}</small>{/if}
        </td>
        <td><span class={`as-st as-${s.tone}`}><i aria-hidden="true"></i>{t(s.label)}</span></td>
        <td class="num">{assetQuantity(a)}</td>
      </tr>
    {/each}
  </tbody>
</table>
