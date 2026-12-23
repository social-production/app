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
  import '#lib/components/styles/ux/things.css';
</script>

<ul class="fund-cards">
  {#each funds as f (f.id)}
    <li>
      <span class="fund-card-line">
        <b>{f.title}</b>
        {#if f.stage !== 'raising'}<span class="thing-tag"
            >{t(STAGE_LABELS[f.stage] ?? f.stage)}</span
          >{/if}
      </span>
      <span class="as-bar" aria-hidden="true"
        ><i class={`as-band-${f.band}`} style={`width:${pct(f)}%`}></i></span
      >
      <span class="fund-card-line">
        <small
          >{t('{raised} of {total}', {
            raised: money(f.raised, f.currency),
            total: money(f.total, f.currency),
          })} · {t('ends {date}', { date: shortDate(f.deadline) })}<br />{f.useUp
            ? t('Used up')
            : t('Lend')}</small
        >
        <span class="fund-card-acts">
          {#if onRecord && recordable?.has(f.holder) && open(f)}
            <button class="thing-act" type="button" onclick={() => onRecord(f)}
              >{f.owed.length ? t('Record a payment or refund') : t('Record a payment')}</button
            >
          {/if}
          {#if onDonate && f.stage === 'raising'}
            <button class="thing-act primary" type="button" onclick={() => onDonate(f)}
              >{t('Donate')}</button
            >
          {/if}
        </span>
      </span>
    </li>
  {/each}
</ul>
