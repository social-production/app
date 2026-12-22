<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import SegmentedChoice from '#lib/components/SegmentedChoice.svelte';
  import type { HoldingBody } from '#lib/domain/holding.ts';
  import { eachFits, type BatchForm } from '#lib/domain/stock.ts';
  import { listHoldingBodies } from '#lib/services/holding.ts';

  /**
   * What's produced is an asset (ADR 0144, owner 9 Dec): how much each person gets (one by
   * default), whether it's used up or lent and brought back, and which approved holding body
   * holds its legal title. The batch vote confirms all three.
   */
  let { form = $bindable() }: { form: BatchForm } = $props();

  let bodies = $state<HoldingBody[]>([]);
  $effect(() => {
    void listHoldingBodies().then(
      (all) => (bodies = all.filter((b) => b.standing === 'approved' || b.standing === 'grace')),
      () => (bodies = []),
    );
  });
  const badEach = $derived(form.amount.trim() !== '' && !eachFits(form));
</script>

<label class="as-field">
  <span>{form.durable ? t('Each person borrows') : t('Each person gets')}</span>
  <input bind:value={form.each} inputmode="numeric" aria-invalid={badEach} />
  {#if badEach}<small class="validation-copy">{t('1 up to the whole amount.')}</small>{/if}
</label>
<div class="as-field">
  <span>{t('When someone gets one')}</span>
  <SegmentedChoice
    value={form.durable ? 'lent' : 'theirs'}
    ariaLabel={t('When someone gets one')}
    options={[
      { value: 'theirs', label: t('It’s theirs') },
      { value: 'lent', label: t('Lent, comes back') },
    ]}
    onChange={(v) => (form.durable = v === 'lent')}
  />
  <small class="helper-copy"
    >{form.durable
      ? t('For tools, bikes and other lasting things: the hand-out desk takes them back.')
      : t('For food and other things that get used up.')}</small
  >
</div>
<label class="as-field">
  <span>{t('Legally held by')}</span>
  <select bind:value={form.holder}>
    <option value={null}>{t('No holding body yet')}</option>
    {#each bodies as b (b.id)}<option value={b.id}>{b.legalName}</option>{/each}
  </select>
</label>
