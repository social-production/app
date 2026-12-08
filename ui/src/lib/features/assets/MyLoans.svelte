<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { resolve } from '$app/paths';
  import { shortDate } from '#lib/domain/botReview.ts';
  import { LOAN_STATES, current, type LoanItem } from '#lib/domain/loans.ts';
  import { explain } from '#lib/services/errors.ts';
  import { myLoans } from '#lib/services/loans.ts';

  /**
   * Your loans (ADR 0138), only on your own screen: what you asked for, for yourself or a space,
   * and where each stands. Overdue ones flag your next requests; they never block them.
   */
  let loans = $state<LoanItem[] | null>(null);
  let error = $state<string>();
  let all = $state(false);

  $effect(() => {
    myLoans().then(
      (l) => (loans = l.sort((a, b) => b.from - a.from)),
      (e: unknown) => ((error = explain(e)), (loans = [])),
    );
  });

  const open = $derived((loans ?? []).filter(current));
  const shown = $derived(all ? (loans ?? []) : open);
  const overdue = $derived(open.filter((l) => l.state === 'overdue').length);
  const label = (l: LoanItem) =>
    l.status === 'open'
      ? t('Waiting for a vote')
      : l.status === 'rejected'
        ? t('Not agreed')
        : l.useUp
          ? t('Used up')
          : t(LOAN_STATES[l.state ?? ''] ?? 'Agreed');
  const href = (l: LoanItem) => resolve('/projects/[id]', { id: l.manager }) + '?tab=assets';
</script>

{#if loans && loans.length}
  <div class="assets-section-head">
    <h2>{t('My loans · {n}', { n: open.length })}</h2>
    <button class="as-row-action" type="button" onclick={() => (all = !all)}
      >{all ? t('Current only') : t('Show all')}</button
    >
  </div>
  <p class="assets-soft small">{t('Only you see this list.')}</p>
  {#if overdue}
    <p class="assets-notice">
      {t('{n} overdue. Return it to its project, or tell them what happened.', { n: overdue })}
    </p>
  {/if}
  {#if shown.length}
    <table class="as-table">
      <tbody>
        {#each shown as l (l.request)}
          <tr>
            <td>
              <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- resolved above -->
              <a class="assets-link" href={href(l)}
                ><b>{l.assetName}{l.count > 1 ? ` ×${l.count}` : ''}</b></a
              >
              <small
                >{shortDate(l.from)}{l.until ? `–${shortDate(l.until)}` : ''} · {l.forSpace ??
                  t('for me')}</small
              >
            </td>
            <td class="num">
              <span
                class="as-st {l.state === 'overdue'
                  ? 'as-bad'
                  : l.state === 'out' || l.state === 'booked'
                    ? 'as-use'
                    : l.status === 'passed'
                      ? ''
                      : 'as-off'}"
                ><i aria-hidden="true"></i>{label(l)}{l.state === 'overdue'
                  ? ` · ${t('{n} d', { n: l.daysOverdue })}`
                  : ''}</span
              >
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  {:else}
    <p class="assets-soft">{t('Nothing borrowed right now.')}</p>
  {/if}
{/if}
{#if error}<p class="assets-error" role="alert">{error}</p>{/if}
