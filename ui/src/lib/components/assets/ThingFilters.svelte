<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { EMPTY_FILTER, STATUS_FILTERS, type AssetFilter } from '#lib/domain/assetTable.ts';
  import { assetState, type AssetItem } from '#lib/domain/assets.ts';
  import { GIFT_CATEGORIES } from '#lib/domain/fundForm.ts';

  /** Search, and one tap a filter: only those something here answers to. A status and a type can
   * be on together; All clears both. */
  interface Props {
    things: AssetItem[];
    filter: AssetFilter;
    onFilter: (filter: AssetFilter) => void;
  }
  let { things, filter, onFilter }: Props = $props();

  const statuses = $derived(
    STATUS_FILTERS.filter((s) => s.value && things.some((a) => assetState(a).tone === s.value)),
  );
  const types = $derived(GIFT_CATEGORIES.filter((c) => things.some((a) => a.category === c)));
  const all = $derived(!filter.status && !filter.type);
</script>

<input
  class="thing-search"
  type="search"
  aria-label={t('Search the commons')}
  placeholder={t('Search {n} items', { n: things.length })}
  value={filter.query}
  oninput={(e) => onFilter({ ...filter, query: e.currentTarget.value })}
/>
<div class="thing-chips" role="group" aria-label={t('Filters')}>
  <button
    type="button"
    class:on={all}
    aria-pressed={all}
    onclick={() => onFilter({ ...EMPTY_FILTER, query: filter.query, manager: filter.manager })}
    >{t('All')}</button
  >
  {#each statuses as s (s.value)}
    {@const on = filter.status === s.value}
    <button
      type="button"
      class:on
      aria-pressed={on}
      onclick={() => onFilter({ ...filter, status: on ? '' : s.value })}>{t(s.label)}</button
    >
  {/each}
  {#each types as c (c)}
    {@const on = filter.type === c}
    <button
      type="button"
      class="type"
      class:on
      aria-pressed={on}
      onclick={() => onFilter({ ...filter, type: on ? '' : c })}>{t(c)}</button
    >
  {/each}
</div>
