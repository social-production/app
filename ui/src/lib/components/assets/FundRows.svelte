<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { shortDate } from '#lib/domain/botReview.ts';
  import { money, STAGE_LABELS, type FundItem } from '#lib/domain/assets.ts';

  /**
   * Funds as rows: title, use, deadline and a bar coloured by how full it is. `recordable`
   * names the holding bodies you buy for: their funds get "Record a payment" (ADR 0139).
   */
  interface Props {
    funds: FundItem[];
    recordable?: Set<string>;
    onRecord?: (fund: FundItem) => void;
    /** How to pay a raising fund's holding body. */
    onDonate?: (fund: FundItem) => void;
  }

  let { funds, recordable, onRecord, onDonate }: Props = $props();

  const open = (f: FundItem) =>
    ['raising', 'buying'].includes(f.stage) || f.owed.length > 0 || f.stage === 'refunded';

  const pct = (f: FundItem) =>
    f.total > 0 ? Math.min(100, Math.round((f.raised / f.total) * 100)) : 0;
</script>

<table class="as-table">
  <thead>
    <tr><th>{t('Item')}</th><th>{t('Stage')}</th><th class="num">{t('Raised')}</th></tr>
  </thead>
  <tbody>
    {#each funds as f (f.id)}
      <tr>
        <td>
          <b>{f.title}</b>
          <small
            >{f.useUp ? t('Used up') : t('Lend')} · {t('ends {date}', {
              date: shortDate(f.deadline),
            })}</small
          >
          <span class="as-bar" aria-hidden="true"
            ><i class={`as-band-${f.band}`} style={`width:${pct(f)}%`}></i></span
          >
          {#if onDonate && f.stage === 'raising'}
            <button class="as-row-action" type="button" onclick={() => onDonate(f)}
              >{t('Donate')}</button
            >
          {/if}
          {#if onRecord && recordable?.has(f.holder) && open(f)}
            <button class="as-row-action" type="button" onclick={() => onRecord(f)}
              >{f.owed.length ? t('Record a payment or refund') : t('Record a payment')}</button
            >
          {/if}
        </td>
        <td
          ><span class="as-st as-here"
            ><i aria-hidden="true"></i>{t(STAGE_LABELS[f.stage] ?? f.stage)}</span
          ></td
        >
        <td class="num"
          >{money(f.raised, f.currency)}<small
            >{t('of {total}', { total: money(f.total, f.currency) })}</small
          ></td
        >
      </tr>
    {/each}
  </tbody>
</table>
