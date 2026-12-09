<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { ruleLabel } from '#lib/domain/distribution.ts';
  import { itemLabel, itemLine, pastUseBy, type StockItem } from '#lib/domain/stock.ts';

  import BatchPic from './BatchPic.svelte';

  /**
   * One batch under the calendar (mockup screen 2): its photo, "Veggie boxes · 14 Dec", how much
   * and how it's shared, and its own button: "I'd like one", "On the list", "Voting", "On the
   * way"… Tapping the row opens its sheet; the button acts on it straight away where it can.
   */
  interface Props {
    item: StockItem;
    now: number;
    busy: boolean;
    onOpen: () => void;
    onClaim: () => void;
  }

  let { item, now, busy, onOpen, onClaim }: Props = $props();

  const v = $derived(item.view);
  const flagged = $derived(pastUseBy(item, now));
  const chip = $derived.by((): { label: string; tone: string; claim?: boolean } => {
    if (flagged) return { label: t('⚑ Past use-by'), tone: 'warn' };
    switch (item.status) {
      case 'voting':
        return { label: item.vote?.myVote ? t('Voting') : t('Vote'), tone: 'warn' };
      case 'on-the-way':
        return { label: t('On the way'), tone: 'warn' };
      case 'delivered':
        return { label: t('Delivered'), tone: 'quiet' };
      case 'gone-off':
        return { label: t('Gone off'), tone: 'quiet' };
      case 'incoming':
        return { label: t('Incoming'), tone: 'warn' };
      case 'arriving':
        return { label: item.vote?.myVote ? t('Voting') : t('Vote'), tone: 'warn' };
      default:
        if (!v || v.rule === 'commons') return { label: t('Take what you need'), tone: 'quiet' };
        if (v.inStock === 0) return { label: t('All given out'), tone: 'quiet' };
        return v.onList
          ? { label: t('On the list'), tone: 'on' }
          : { label: t('I’d like one'), tone: 'join', claim: true };
    }
  });
</script>

<div
  class="stock-row"
  class:gone={item.status === 'gone-off' || item.status === 'delivered'}
  class:flag={flagged}
>
  <button class="stock-open" type="button" onclick={onOpen}>
    <BatchPic photo={item.batch.photo} />
    <span class="stock-copy">
      <b>{itemLabel(item)} ›</b>
      <small>{itemLine(item, ruleLabel)}</small>
    </span>
  </button>
  {#if chip.claim}
    <button class="stock-chip join" type="button" disabled={busy} onclick={onClaim}
      >{chip.label}</button
    >
  {:else}
    <button class="stock-chip {chip.tone}" type="button" onclick={onOpen}>{chip.label}</button>
  {/if}
</div>
