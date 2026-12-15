<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { shortDate } from '#lib/domain/botReview.ts';
  import { GETTING_LABELS, type AssetRequestItem } from '#lib/domain/assets.ts';
  import { LOAN_STATES } from '#lib/domain/loans.ts';

  /** Requests to use assets: what, when, and a Vote link while one is open. */
  interface Props {
    requests: AssetRequestItem[];
    /** Asset names by id, where this project holds them. */
    names: Map<string, string>;
    voteHref: (id: string) => string;
    /** Opens a passed request's hand-over: sent and back for the manager, received for the
     * borrower (ADR 0136, 0138). */
    onLoan?: ((r: AssetRequestItem) => void) | undefined;
  }

  let { requests, names, voteHref, onLoan }: Props = $props();

  const TONE: Record<string, string> = {
    booked: 'as-use',
    out: 'as-use',
    overdue: 'as-bad',
    written_off: 'as-off',
  };

  const when = (r: AssetRequestItem) =>
    r.until ? `${shortDate(r.from)}–${shortDate(r.until)}` : shortDate(r.from);
</script>

<table class="as-table">
  <tbody>
    {#each requests as r (r.id)}
      <tr>
        <td>
          <b
            >{names.get(r.asset) ?? (r.assetName || t('A commons item'))}{r.count > 1
              ? ` ×${r.count}`
              : ''}</b
          >
          <small
            >{when(r)} · {r.useUp ? t('used up') : t('lend')}{r.forUser
              ? ` · ${t('for a person')}`
              : ''}{r.getting !== 'Collect' ? ` · ${t(GETTING_LABELS[r.getting])}` : ''}</small
          >
          {#if r.note}<small>{r.note}</small>{/if}
          {#if r.status === 'open' && r.flags > 0}
            <small class="as-flag"
              >{t('{n} overdue item(s) elsewhere: a flag, not a block', { n: r.flags })}</small
            >
          {/if}
          {#if onLoan && r.status === 'passed' && r.won}
            <button class="as-row-action" type="button" onclick={() => onLoan(r)}
              >{t('Hand-over')}</button
            >
          {/if}
        </td>
        <td class="num">
          {#if r.status === 'open'}
            <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- the caller resolves it -->
            <a class="assets-link" href={voteHref(r.id)} data-sveltekit-reload>{t('Vote')}</a>
          {:else if r.state && LOAN_STATES[r.state]}
            <span class="as-st {TONE[r.state] ?? ''}"
              ><i aria-hidden="true"></i>{t(LOAN_STATES[r.state] ?? '')}{r.daysOverdue > 0 &&
              r.state === 'overdue'
                ? ` · ${t('{n} d', { n: r.daysOverdue })}`
                : ''}</span
            >
          {:else if r.handedOver}
            <span class="as-st as-use"><i aria-hidden="true"></i>{t('Handed over')}</span>
          {:else}
            <span class="as-st as-here"><i aria-hidden="true"></i>{t('Agreed')}</span>
          {/if}
        </td>
      </tr>
    {/each}
  </tbody>
</table>
