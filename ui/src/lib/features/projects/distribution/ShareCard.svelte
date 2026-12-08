<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import {
    claimsOpen,
    ruleLabel,
    shareEach,
    shareWhen,
    timeLeft,
    type DistributionView,
  } from '#lib/domain/distribution.ts';
  import { claimShare, currentDistribution, withdrawShare } from '#lib/services/distribution.ts';
  import { explain } from '#lib/services/errors.ts';
  import { cachedPerson, myAgent } from '#lib/services/people.ts';

  import ShareQueue from './ShareQueue.svelte';

  import '#lib/components/styles/ux/share.css';

  /**
   * The project's distribution rule on Take part (mockup §2–4, approved 2 Dec; ADR 0141): the
   * lottery before and after its draw, the first-come queue, equal shares, or open commons.
   */
  let { project }: { project: string } = $props();

  let view = $state<DistributionView | null>(null);
  let me = $state('');
  let names = $state<Record<string, string>>({});
  let busy = $state(false);
  let error = $state('');
  const now = Date.now();

  async function load(): Promise<void> {
    try {
      [view, me] = await Promise.all([currentDistribution(project), myAgent()]);
      const shown = view ? view.order.slice(0, 8) : [];
      const people = await Promise.all(shown.map((a) => cachedPerson(a)));
      names = Object.fromEntries(people.map((p) => [p.agent, p.profile?.name ?? t('Someone')]));
    } catch {
      view = null;
    }
  }
  $effect(() => {
    void project;
    void load();
  });

  async function act(): Promise<void> {
    if (!view || busy) return;
    busy = true;
    error = '';
    try {
      await (view.claimed ? withdrawShare(project, view.plan) : claimShare(project, view.plan));
      await load();
    } catch (e) {
      error = explain(e);
    } finally {
      busy = false;
    }
  }

  const position = $derived(view ? view.order.indexOf(me) : -1);
  const gotOne = $derived(position >= 0 && view !== null && position < view.given);
  const open = $derived(view ? claimsOpen(view, now) : false);
  const verb = $derived(
    view?.rule === 'lottery'
      ? t('Enter the draw')
      : view?.rule === 'equal_shares'
        ? t('Signal for a share')
        : t('Ask for one'),
  );
</script>

{#if view && view.approved}
  <section class="share-card" aria-label={t('How it’s shared')}>
    <header>
      <b>{view.item} · {ruleLabel(view.rule)}</b>
      {#if view.rule === 'lottery' && view.closes && view.draw}
        <small>
          {view.decided
            ? t('Drawn {when}', { when: shareWhen(view.draw) })
            : t('Entries close {closes} · draw {draw}', {
                closes: shareWhen(view.closes),
                draw: shareWhen(view.draw),
              })}
        </small>
      {:else if view.rule === 'equal_shares' && view.closes}
        <small>{t('Signal by {when}', { when: shareWhen(view.closes) })}</small>
      {:else if view.rule === 'first_come'}
        <small>{t('Filled in the order people asked')}</small>
      {:else}
        <small>{t('Take what you need, on trust')}</small>
      {/if}
    </header>

    {#if view.rule === 'commons'}
      <p>
        {t(
          'No queue and no draw. Borrow, bring it back when you’re done, and say if something breaks.',
        )}
      </p>
    {:else}
      <div class="share-stats">
        {#if view.quantity !== null}
          <span><b>{view.quantity}</b><small>{t('in all')}</small></span>
        {/if}
        <span>
          <b>{view.order.length}</b>
          <small>{view.rule === 'lottery' ? t('entered') : t('asked')}</small>
        </span>
        {#if open && view.closes}
          <span><b>{timeLeft(view.closes, now)}</b><small>{t('left')}</small></span>
        {:else if shareEach(view)}
          <span><b>{shareEach(view)}</b><small>{t('each')}</small></span>
        {/if}
      </div>
      {#if view.decided && position >= 0}
        <p class={gotOne ? 'share-you' : 'share-miss'}>
          {gotOne
            ? view.rule === 'first_come'
              ? t('You’re number {n}: there’s one for you.', { n: position + 1 })
              : t('You got one.')
            : view.rule === 'first_come'
              ? t('You’re number {n} in the queue.', { n: position + 1 })
              : t('Not this time. You’re at the front of the rotation for the next one.')}
        </p>
      {/if}
      {#if view.decided && view.rule !== 'equal_shares'}
        <ShareQueue {view} {names} {me} />
      {/if}
      {#if view.rotation && !view.decided}
        <p>{t('Missed out last time? You go first (rotation).')}</p>
      {/if}
      {#if open}
        <button class:ghost={view.claimed} disabled={busy} type="button" onclick={act}>
          {view.claimed ? t('Withdraw') : verb}
        </button>
      {/if}
      {#if error}<p class="share-error" role="alert">{error}</p>{/if}
      {#if view.rule === 'lottery'}
        <p class="share-note">
          {t(
            'The draw is seeded from every entry, so any member’s app works it out the same way and nobody can pick the winners.',
          )}
        </p>
      {/if}
    {/if}
  </section>
{/if}
