<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { resolve } from '$app/paths';
  import { shortDate } from '#lib/domain/botReview.ts';
  import { LOAN_STATES, current, type LoanItem } from '#lib/domain/loans.ts';
  import type { Mine } from '#lib/services/myAssets.ts';

  import CategoryIcon from '#lib/components/assets/CategoryIcon.svelte';
  import EmptyState from '#lib/components/empty/EmptyState.svelte';

  import MineGiving from './MineGiving.svelte';

  /**
   * Commons › Mine: only on your own screen (8 Dec; redrawn like the other tabs, owner 23 Dec).
   * What you're using, overdue first, what waits for a vote, the bodies you buy for and your
   * named donations.
   * Overdue loans flag your next requests; they never block them.
   */
  interface Props {
    mine: Mine;
    /** Go to what the network holds. */
    onBrowse: () => void;
  }
  let { mine, onBrowse }: Props = $props();
  let past = $state(false);

  const withMe = $derived(mine.loans.filter((l) => l.status === 'passed' && current(l)));
  const waiting = $derived(mine.loans.filter((l) => l.status === 'open'));
  const done = $derived(mine.loans.filter((l) => !current(l)));
  const overdue = $derived(withMe.filter((l) => l.state === 'overdue'));
  const using = $derived(withMe.filter((l) => l.state !== 'overdue'));
  const empty = $derived(!mine.loans.length && !mine.buying.length && !mine.donations.length);

  const name = (l: LoanItem) => `${l.assetName}${l.count > 1 ? ` ×${l.count}` : ''}`;
  const forWho = (l: LoanItem) =>
    l.forSpace ? t('for {space}', { space: t(l.forSpace) }) : t('for me');
  const href = (l: LoanItem) => resolve('/projects/[id]', { id: l.manager }) + '?tab=assets';
  const dates = (l: LoanItem) => `${shortDate(l.from)}${l.until ? `–${shortDate(l.until)}` : ''}`;
  const tone = (l: LoanItem) =>
    l.state === 'overdue'
      ? 'bad'
      : l.state === 'out' || l.state === 'booked'
        ? 'use'
        : l.status === 'passed' && !l.state
          ? ''
          : 'off';
  const label = (l: LoanItem) =>
    l.state === 'overdue'
      ? t('{n} days late', { n: l.daysOverdue })
      : l.status === 'rejected'
        ? t('Not agreed')
        : l.useUp && l.state === 'returned'
          ? t('Used up')
          : t(LOAN_STATES[l.state ?? ''] ?? 'Agreed');
</script>

{#snippet head(title: string, n: number)}
  <h2 class="thing-head">{title}<small>{n}</small></h2>
{/snippet}

{#snippet rows(list: LoanItem[], action: boolean)}
  <ul class="thing-list">
    {#each list as l (l.request)}
      <li class="thing-row">
        <CategoryIcon category={null} />
        <a class="thing-copy" href={href(l)}>
          <b>{name(l)}</b>
          <small>{forWho(l)} · {dates(l)}</small>
        </a>
        <span class="thing-end">
          {#if l.status === 'open'}
            <span class="thing-tag use">{t('Waiting for a vote')}</span>
          {:else}
            <span class={`thing-tag ${tone(l)}`}>{label(l)}</span>
          {/if}
          {#if action}<a class="thing-act" href={href(l)}>{t('Hand-over')}</a>{/if}
        </span>
      </li>
    {/each}
  </ul>
{/snippet}

{#if empty}
  <EmptyState
    icon="tool"
    title={t('You’re not using anything yet')}
    text={t('Nothing borrowed, bought or given yet. Borrow from the network before buying.')}
  >
    <button class="empty-action primary" type="button" onclick={onBrowse}
      >{t('See the commons')}</button
    >
  </EmptyState>
{:else}
  <div class="mine-grid">
    <section>
      {#if overdue.length}
        {@render head(t('Needs attention'), overdue.length)}
        {@render rows(overdue, true)}
        <p class="assets-soft small">
          {t('Your next requests show this as a flag; nothing is blocked.')}
        </p>
      {/if}

      {@render head(t('You’re using'), using.length)}
      {#if using.length}
        {@render rows(using, true)}
      {:else}
        <p class="assets-soft">{t('Nothing borrowed right now.')}</p>
      {/if}

      {#if waiting.length}
        {@render head(t('Waiting for a vote'), waiting.length)}
        {@render rows(waiting, false)}
      {/if}

      {#if done.length}
        <button class="thing-act mine-past" type="button" onclick={() => (past = !past)}
          >{past ? t('Hide past') : t('Show past ({n})', { n: done.length })}</button
        >
      {/if}
      {#if past}{@render rows(done, false)}{/if}
    </section>
    <MineGiving buying={mine.buying} donations={mine.donations} />
  </div>
{/if}
<p class="assets-soft small mine-private">
  {t('Only you see this tab. Groups see what they borrowed only on their own Commons tab.')}
</p>
