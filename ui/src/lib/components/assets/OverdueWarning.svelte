<script lang="ts">
  import { locale, t } from '#lib/i18n/index.ts';
  import type { LoanItem } from '#lib/domain/loans.ts';

  /** A borrower's loans still out past their return date: a flag the lenders see, never a block. */
  let { flags }: { flags: LoanItem[] } = $props();
</script>

{#if flags.length}
  <div class="as-sheet-warn" role="status">
    <b>{t('Still out past its return date')}</b>
    <ul>
      {#each flags as f (f.request)}
        <li>
          {t('{name}: due back {date} ({days} days late)', {
            name: f.assetName || t('A commons item'),
            date: f.until ? new Date(f.until).toLocaleDateString(locale()) : '',
            days: f.daysOverdue,
          })}
        </li>
      {/each}
    </ul>
    <span>{t('You can still ask. The lenders will see this while they vote.')}</span>
  </div>
{/if}
