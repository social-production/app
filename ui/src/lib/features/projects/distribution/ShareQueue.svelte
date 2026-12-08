<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import type { DistributionView } from '#lib/domain/distribution.ts';

  /** The first places in a queue or a draw, with who goes first by rotation. */
  interface Props {
    view: DistributionView;
    names: Record<string, string>;
    me: string;
  }

  let { view, names, me }: Props = $props();

  const rows = $derived(view.order.slice(0, 8));
  const more = $derived(view.order.length - rows.length);
</script>

<ol class="share-queue">
  {#each rows as agent, i (agent)}
    <li class:me={agent === me}>
      <i aria-hidden="true">{i + 1}</i>
      <span>{agent === me ? t('You') : (names[agent] ?? t('Someone'))}</span>
      <em>
        {view.missed.includes(agent)
          ? t('missed out last time · first')
          : i < view.given
            ? t('gets one')
            : t('waiting')}
      </em>
    </li>
  {/each}
</ol>
{#if more > 0}<p class="share-more">{t('and {n} more', { n: more })}</p>{/if}
