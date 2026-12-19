<script lang="ts">
  import { locale, t } from '#lib/i18n/index.ts';
  import OverlaySheet from '#lib/components/overlay/OverlaySheet.svelte';

  /** Any month of any year: the year with arrows, then its twelve months. */
  interface Props {
    open: boolean;
    month: [number, number];
    today: string;
    onSet: (year: number, month: number) => void;
    onClose: () => void;
  }

  let { open, month, today, onSet, onClose }: Props = $props();

  let year = $state(2026);
  $effect(() => {
    if (open) year = month[0];
  });
  const name = (m: number): string =>
    new Date(Date.UTC(2026, m - 1, 15)).toLocaleDateString(locale(), {
      month: 'short',
      timeZone: 'UTC',
    });
  const now = $derived([Number(today.slice(0, 4)), Number(today.slice(5, 7))]);

  function choose(y: number, m: number): void {
    onSet(y, m);
    onClose();
  }
</script>

<OverlaySheet {open} title={t('Go to a month')} rootClass="setting-sheet cal-picker" {onClose}>
  <div class="cal-picker-year">
    <button type="button" aria-label={t('Previous year')} onclick={() => (year -= 1)}>‹</button>
    <strong>{year}</strong>
    <button type="button" aria-label={t('Next year')} onclick={() => (year += 1)}>›</button>
  </div>
  <div class="cal-picker-months">
    {#each Array.from({ length: 12 }, (_, i) => i + 1) as m (m)}
      <button
        type="button"
        class:on={year === month[0] && m === month[1]}
        class:now={year === now[0] && m === now[1]}
        onclick={() => choose(year, m)}>{name(m)}</button
      >
    {/each}
  </div>
  {#snippet footer()}
    <div class="sheet-actions">
      <button type="button" class="sheet-submit" onclick={() => choose(now[0] ?? year, now[1] ?? 1)}
        >{t('This month')}</button
      >
    </div>
  {/snippet}
</OverlaySheet>
