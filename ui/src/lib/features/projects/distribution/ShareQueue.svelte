<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import type { DistributionView } from '#lib/domain/distribution.ts';

  /** A hand-out's queue or draw, with who goes first by rotation and who has received one.
   * While a hand-out is under way, members tick people off here (ADR 0141). */
  interface Props {
    view: DistributionView;
    names: Record<string, string>;
    me: string;
    /** A member during the hand-out: every row gets Received / Undo. */
    canTick: boolean;
    busy: boolean;
    onTick: (agent: string, received: boolean) => void;
  }

  let { view, names, me, canTick, busy, onTick }: Props = $props();

  const rows = $derived(canTick ? view.order : view.order.slice(0, 8));
  const more = $derived(view.order.length - rows.length);

  function status(agent: string, i: number): string {
    if (view.received.includes(agent)) return t('received');
    if (view.missed.includes(agent)) return t('missed out last time · first');
    return i < view.given ? t('gets one') : t('waiting');
  }
</script>

<ol class="share-queue">
  {#each rows as agent, i (agent)}
    {@const got = view.received.includes(agent)}
    <li class:me={agent === me} class:got>
      <i aria-hidden="true">{i + 1}</i>
      <span>{agent === me ? t('You') : (names[agent] ?? t('Someone'))}</span>
      <em>{status(agent, i)}</em>
      {#if canTick}
        <button
          type="button"
          class="share-tick"
          class:ghost={got}
          disabled={busy}
          onclick={() => onTick(agent, !got)}
        >
          {got ? t('Undo') : t('Received')}
        </button>
      {/if}
    </li>
  {/each}
</ol>
{#if more > 0}<p class="share-more">{t('and {n} more', { n: more })}</p>{/if}
