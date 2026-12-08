<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { assetQuantity, assetState, type AssetItem } from '#lib/domain/assets.ts';

  /**
   * The network's assets as a table (approved mockup "Main"): name, type, quantity, status,
   * managed by and legal holder. On a phone the managing project sits under the name and the
   * type and holder columns drop (mockup "MainPhone").
   */
  interface Row extends AssetItem {
    manager: string;
    managerTitle: string;
    holder: string;
    frozen: boolean;
  }
  interface Props {
    rows: Row[];
    /** The managing project's page, where the asset can be requested. */
    href: (row: Row) => string;
  }

  let { rows, href }: Props = $props();
</script>

<table class="as-table nat-table">
  <thead>
    <tr>
      <th>{t('Asset')}</th>
      <th class="wide">{t('Type')}</th>
      <th class="num wide">{t('Qty')}</th>
      <th>{t('Status')}</th>
      <th class="wide">{t('Managed by')}</th>
      <th class="wide">{t('Legal holder')}</th>
    </tr>
  </thead>
  <tbody>
    {#each rows as a (a.id)}
      {@const s = a.frozen ? { label: 'Frozen holder', tone: 'off' } : assetState(a)}
      <tr>
        <td>
          <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- resolved by the caller -->
          <a class="assets-link" href={href(a)}
            >{a.name}{a.counting === 'each' && a.count > 1 ? ` ×${a.count}` : ''}</a
          >
          <small class="narrow">{a.managerTitle}</small>
        </td>
        <td class="wide soft">{t(a.category)}</td>
        <td class="num wide">{assetQuantity(a)}</td>
        <td><span class={`as-st as-${s.tone}`}><i aria-hidden="true"></i>{t(s.label)}</span></td>
        <td class="wide">{a.managerTitle}</td>
        <td class="wide soft">{a.holder}</td>
      </tr>
    {/each}
  </tbody>
</table>
