<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { assetColumns, type AssetItem } from '#lib/domain/assets.ts';

  /**
   * The network's assets as a table (approved mockup "Main"): name, type, quantity, in
   * storage, in use, managed by and legal holder. On a phone the managing project sits under the name and the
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
      <th>{t('Item')}</th>
      <th class="wide">{t('Type')}</th>
      <th class="num">{t('Quantity')}</th>
      <th class="num">{t('Storage')}</th>
      <th class="num">{t('In use')}</th>
      <th class="wide">{t('Managed by')}</th>
      <th class="wide">{t('Legal holder')}</th>
    </tr>
  </thead>
  <tbody>
    {#each rows as a (a.id)}
      {@const c = assetColumns(a)}
      {@const tag = a.frozen ? { label: 'Frozen holder', tone: 'off' } : c.tag}
      <tr>
        <td>
          <a class="assets-link" href={href(a)}>{a.name}</a>
          {#if tag}<span class={`as-st as-${tag.tone}`}
              ><i aria-hidden="true"></i>{t(tag.label)}</span
            >{/if}
          <small class="narrow">{a.managerTitle}</small>
        </td>
        <td class="wide soft">{t(a.category)}</td>
        <td class="num">{c.qty}</td>
        <td class="num">{t(c.stored)}</td>
        <td class={['num', c.inUse !== '0' && c.inUse !== '—' && 'as-out']}>{t(c.inUse)}</td>
        <td class="wide">{a.managerTitle}</td>
        <td class="wide soft">{a.holder}</td>
      </tr>
    {/each}
  </tbody>
</table>
