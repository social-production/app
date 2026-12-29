<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import PersonName from '#lib/components/people/PersonName.svelte';
  import {
    amountsMatter,
    tickFor,
    type DistributionView,
    type QueueAction,
  } from '#lib/domain/distribution.ts';

  /** A hand-out's queue or draw: who goes first by rotation, who has received one and how much,
   * and disputed ticks. While a hand-out is under way, whoever took a role there ticks people
   * off here; either side disputes the other's tick (ADR 0141, owner 9 Dec). */
  interface Props {
    view: DistributionView;
    names: Record<string, string>;
    me: string;
    /** The hand-out is under way. */
    live: boolean;
    busy: boolean;
    onAction: (action: QueueAction, agent: string) => void;
  }

  let { view, names, me, live, busy, onAction }: Props = $props();

  const ticking = $derived(live && view.handsOut);
  const rows = $derived(ticking ? view.order : view.order.slice(0, 8));
  const more = $derived(view.order.length - rows.length);
  const firstWalkUp = $derived(view.order.length - view.walkUps);

  function status(agent: string, i: number): string {
    const tick = tickFor(view, agent);
    if (tick?.disputed) return t('disputed');
    if (tick?.returned) return t('brought it back');
    if (tick && view.durable) return t('borrowing {n}', { n: tick.amount });
    if (tick) return amountsMatter(view) ? t('took {n}', { n: tick.amount }) : t('received');
    if (view.missed.includes(agent)) return t('missed out last time · first');
    if (i >= firstWalkUp) return t('arrived later · if any left');
    if (i >= view.given) return t('waiting');
    return view.each > 1 ? t('gets {n}', { n: view.each }) : t('gets one');
  }
</script>

<ol class="share-queue">
  {#each rows as agent, i (agent)}
    {@const tick = tickFor(view, agent)}
    {@const got = !!tick && !tick.disputed}
    <li class:me={agent === me} class:got class:disputed={tick?.disputed}>
      <i aria-hidden="true">{i + 1}</i>
      <span
        >{#if agent === me}{t('You')}{:else}<PersonName name={names[agent]} />{/if}</span
      >
      <em>{status(agent, i)}</em>
      {#if ticking && view.durable && got && !tick?.returned}
        <button
          type="button"
          class="share-tick"
          disabled={busy}
          onclick={() => onAction('back', agent)}>{t('Took it back')}</button
        >
      {:else if live && tick?.mine && !tick.disputed}
        <button
          type="button"
          class="share-tick ghost"
          disabled={busy}
          onclick={() => onAction('undo', agent)}>{t('Undo')}</button
        >
      {:else if live && tick?.myDispute}
        <button
          type="button"
          class="share-tick ghost"
          disabled={busy}
          onclick={() => onAction('undispute', agent)}>{t('Withdraw dispute')}</button
        >
      {:else if live && tick?.canDispute && !tick.disputed}
        <button
          type="button"
          class="share-tick ghost"
          disabled={busy}
          onclick={() => onAction('dispute', agent)}>{t('Dispute')}</button
        >
      {:else if ticking && !got && agent !== me && tick?.by !== me}
        <button
          type="button"
          class="share-tick"
          disabled={busy}
          onclick={() => onAction('tick', agent)}>{t('Received')}</button
        >
      {/if}
    </li>
  {/each}
</ol>
{#if more > 0}<p class="share-more">{t('and {n} more', { n: more })}</p>{/if}
