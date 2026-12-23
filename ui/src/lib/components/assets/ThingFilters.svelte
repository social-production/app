<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import {
    EMPTY_FILTER,
    kindOfThing,
    THING_KINDS,
    type AssetFilter,
  } from '#lib/domain/assetTable.ts';
  import type { AssetItem } from '#lib/domain/assets.ts';

  /** Search, and one tap a filter: only kinds that are here, and whether it is free now. The two
   * can be on together; All clears both. */
  interface Props {
    things: AssetItem[];
    filter: AssetFilter;
    onFilter: (filter: AssetFilter) => void;
  }
  let { things, filter, onFilter }: Props = $props();

  const kinds = $derived(
    THING_KINDS.filter((k) => things.some((a) => kindOfThing(a.category) === k.value)),
  );
  const free = $derived(filter.status === 'here');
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
  <button
    type="button"
    class:on={free}
    aria-pressed={free}
    onclick={() => onFilter({ ...filter, status: free ? '' : 'here' })}>{t('Free now')}</button
  >
  {#if kinds.length > 1}
    {#each kinds as k (k.value)}
      {@const on = filter.type === k.value}
      <button
        type="button"
        class:on
        aria-pressed={on}
        onclick={() => onFilter({ ...filter, type: on ? '' : k.value })}>{t(k.label)}</button
      >
    {/each}
  {/if}
</div>
