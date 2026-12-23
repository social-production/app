<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { dateSpan, GETTING_LABELS, type AssetRequestItem } from '#lib/domain/assets.ts';
  import { LOAN_STATES } from '#lib/domain/loans.ts';

  import CategoryIcon from './CategoryIcon.svelte';
  import '#lib/components/styles/ux/things.css';

  /** Requests to use assets: what, when, and a Vote link while one is open. */
  interface Props {
    requests: AssetRequestItem[];
    /** Asset names by id, where this project holds them. */
    names: Map<string, string>;
    /** What kind of thing each is, where known, for its picture. */
    kinds?: Map<string, string> | undefined;
    voteHref: (id: string) => string;
    /** Opens a passed request's hand-over: sent and back for the manager, received for the
     * borrower (ADR 0136, 0138). */
    onLoan?: ((r: AssetRequestItem) => void) | undefined;
    /** Whose hand-over this viewer may open; all of them when absent. */
    canLoan?: (r: AssetRequestItem) => boolean;
  }

  let { requests, names, kinds, voteHref, onLoan, canLoan }: Props = $props();

  const TONE: Record<string, string> = {
    booked: 'use',
    out: 'use',
    overdue: 'bad',
    written_off: 'off',
  };

  const when = (r: AssetRequestItem) => dateSpan(r.from, r.until);
</script>

<ul class="thing-list">
  {#each requests as r (r.id)}
    <li class="thing-row">
      <CategoryIcon category={kinds?.get(r.asset)} />
      <span class="thing-copy">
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
      </span>
      <span class="thing-end">
        {#if r.status === 'open'}
          <a class="thing-act primary" href={voteHref(r.id)} data-sveltekit-reload>{t('Vote')}</a>
        {:else if r.state && LOAN_STATES[r.state]}
          <span class={`thing-tag ${TONE[r.state] ?? ''}`}
            >{t(LOAN_STATES[r.state] ?? '')}{r.daysOverdue > 0 && r.state === 'overdue'
              ? ` · ${t('{n} d', { n: r.daysOverdue })}`
              : ''}</span
          >
        {:else if r.handedOver}
          <span class="thing-tag">{t('Handed over')}</span>
        {:else}
          <span class="thing-tag">{t('Agreed')}</span>
        {/if}
        {#if onLoan && r.status === 'passed' && r.won && (canLoan?.(r) ?? true)}
          <button class="thing-act" type="button" onclick={() => onLoan(r)}>{t('Hand-over')}</button
          >
        {/if}
      </span>
    </li>
  {/each}
</ul>
