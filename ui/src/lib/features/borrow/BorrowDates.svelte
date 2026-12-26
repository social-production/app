<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import SegmentedChoice from '#lib/components/SegmentedChoice.svelte';

  /** Whether it comes back, and when. */
  interface Props {
    /** Ask whether it comes back: tools and spaces always do. */
    asks: boolean;
    /** The day a private event ends, when its loans are due. */
    due: string | null;
    kind: 'lend' | 'use';
    from: string;
    until: string;
  }
  let { asks, due, kind = $bindable(), from = $bindable(), until = $bindable() }: Props = $props();
</script>

{#if asks}
  <div class="as-field">
    <span>{t('Will they come back?')}</span>
    <SegmentedChoice
      value={kind}
      ariaLabel={t('Will they come back?')}
      options={[
        { value: 'lend', label: t('Lend · they return') },
        { value: 'use', label: t('Used up') },
      ]}
      onChange={(v) => (kind = v)}
    />
  </div>
{/if}
<div class="as-dates">
  <label class="as-field"><span>{t('From')}</span><input type="date" bind:value={from} /></label>
  {#if kind === 'lend'}
    <label class="as-field">
      <span>{t('Return by')}</span>
      <input type="date" bind:value={until} min={from} disabled={!!due} />
    </label>
    {#if due}<p class="as-sheet-note">{t('Due back when the event ends.')}</p>{/if}
  {/if}
</div>
