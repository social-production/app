<script lang="ts">
  import { plural, t } from '#lib/i18n/index.ts';
  import FactRow from '#lib/components/detail/FactRow.svelte';
  import type { StockItem } from '#lib/domain/stock.ts';
  import { listStock } from '#lib/services/stock.ts';

  /** The Details tab's produce row (walkthrough, 9 Dec): neighbours see there's something to
   * ask for without opening Take part. "12 Veggie boxes · ask for one". */
  let { project, onOpen }: { project: string; onOpen: () => void } = $props();

  let items = $state<StockItem[]>([]);
  $effect(() => {
    const id = project;
    void listStock(id).then(
      (all) => (items = all.filter((s) => s.status === 'in-stock' && (s.view?.inStock ?? 0) > 0)),
      () => (items = []),
    );
  });
  const first = $derived(items[0] ?? null);
  const sub = $derived.by(() => {
    if (!first?.view) return '';
    if (first.view.onList) return t('You’re on the list');
    if (first.view.rule === 'commons') return t('Take what you need');
    const more = items.length - 1;
    return more > 0
      ? `${t('Ask for one')} · ${plural(more, '{n} more item', '{n} more items')}`
      : t('Ask for one');
  });
</script>

{#if first?.view}
  <FactRow
    icon="produce"
    title={`${first.view.inStock} ${first.batch.item}`}
    {sub}
    onclick={onOpen}
  />
{/if}
