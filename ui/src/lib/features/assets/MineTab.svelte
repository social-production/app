<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { resolve } from '$app/paths';
  import { shortDate } from '#lib/domain/botReview.ts';
  import { LOAN_STATES, current, type LoanItem } from '#lib/domain/loans.ts';
  import type { Mine } from '#lib/services/myAssets.ts';

  import MineGiving from './MineGiving.svelte';

  /**
   * Assets › Mine (approved mockups "Mine" and "MineDesktop", 8 Dec): only on your own screen.
   * What's with you, what waits for a vote, the bodies you buy for and your named donations.
   * Overdue loans flag your next requests; they never block them.
   */
  let { mine }: { mine: Mine } = $props();
  let past = $state(false);

  const withMe = $derived(mine.loans.filter((l) => l.status === 'passed' && current(l)));
  const waiting = $derived(mine.loans.filter((l) => l.status === 'open'));
  const done = $derived(mine.loans.filter((l) => !current(l)));
  const overdue = $derived(withMe.filter((l) => l.state === 'overdue'));
  const first = $derived(overdue[0]);
  const empty = $derived(!mine.loans.length && !mine.buying.length && !mine.donations.length);

  const name = (l: LoanItem) => `${l.assetName}${l.count > 1 ? ` ×${l.count}` : ''}`;
  const forWho = (l: LoanItem) =>
    l.forSpace ? t('for {space}', { space: t(l.forSpace) }) : t('for me');
  const href = (l: LoanItem) => resolve('/projects/[id]', { id: l.manager }) + '?tab=assets';
  const dates = (l: LoanItem) => `${shortDate(l.from)}${l.until ? `–${shortDate(l.until)}` : ''}`;
  const tone = (l: LoanItem) =>
    l.state === 'overdue'
      ? 'as-bad'
      : l.state === 'out'
        ? 'as-use'
        : l.state === 'booked'
          ? ''
          : 'as-off';
  const label = (l: LoanItem) =>
    l.state === 'overdue'
      ? t('{n} days late', { n: l.daysOverdue })
      : l.status === 'rejected'
        ? t('Not agreed')
        : l.useUp && l.state === 'returned'
          ? t('Used up')
          : t(LOAN_STATES[l.state ?? ''] ?? 'Agreed');
</script>

{#snippet rows(list: LoanItem[], action: boolean)}
  <table class="as-table mine-table">
    <tbody>
      {#each list as l (l.request)}
        <tr>
          <td>
            <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- resolved above -->
            <a class="assets-link" href={href(l)}><b>{name(l)}</b></a>
            <small>{forWho(l)} · {dates(l)}</small>
            {#if action}
              <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- resolved above -->
              <a class="mine-act" href={href(l)}>{t('Hand-over')}</a>
            {/if}
          </td>
          <td class="num">
            {#if l.status === 'open'}
              <span class="as-st as-req"><i aria-hidden="true"></i>{t('Waiting for a vote')}</span>
            {:else}
              <span class="as-st {tone(l)}"><i aria-hidden="true"></i>{label(l)}</span>
            {/if}
          </td>
        </tr>
      {/each}
    </tbody>
  </table>
{/snippet}

<p class="assets-soft small mine-private">
  <svg
    width="13"
    height="13"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    aria-hidden="true"
    ><rect x="5" y="11" width="14" height="10" rx="2"></rect><path d="M8 11V8a4 4 0 0 1 8 0v3"
    ></path></svg
  >{t('Only you see this tab. Groups see what they borrowed only on their own Commons tab.')}
</p>

{#if empty}
  <p class="assets-soft">
    {t('Nothing borrowed, bought or given yet. Borrow from the network before buying.')}
  </p>
{:else}
  {#if first}
    <div class="mine-overdue">
      <b>{t('{n} overdue · {name}', { n: overdue.length, name: name(first) })}</b>
      {t('Your next requests show this as a flag; nothing is blocked.')}
      <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- resolved above -->
      <a class="mine-act" href={href(first)}>{t('Open its hand-over')}</a>
    </div>
  {/if}

  <div class="mine-grid">
    <section>
      <div class="assets-section-head">
        <h2>{t('With me · {n}', { n: withMe.length })}</h2>
        {#if done.length}
          <button class="as-row-action" type="button" onclick={() => (past = !past)}
            >{past ? t('Hide past') : t('Show past ({n})', { n: done.length })}</button
          >
        {/if}
      </div>
      {#if withMe.length}
        {@render rows(withMe, true)}
      {:else}
        <p class="assets-soft">{t('Nothing borrowed right now.')}</p>
      {/if}
      {#if past}{@render rows(done, false)}{/if}

      {#if waiting.length}
        <h2>{t('Waiting for a vote · {n}', { n: waiting.length })}</h2>
        {@render rows(waiting, false)}
      {/if}
    </section>
    <MineGiving buying={mine.buying} donations={mine.donations} />
  </div>
{/if}
