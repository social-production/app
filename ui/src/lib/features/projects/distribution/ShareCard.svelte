<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import ConfirmDialog from '#lib/components/overlay/ConfirmDialog.svelte';
  import {
    handOutState,
    ruleLabel,
    shareEach,
    shareWhen,
    type DistributionView,
  } from '#lib/domain/distribution.ts';
  import {
    claimShare,
    currentDistribution,
    markReceived,
    undoReceived,
    withdrawShare,
  } from '#lib/services/distribution.ts';
  import { explain } from '#lib/services/errors.ts';
  import { cachedPerson, myAgent } from '#lib/services/people.ts';

  import ShareQueue from './ShareQueue.svelte';

  import '#lib/components/styles/ux/share.css';

  /**
   * The project's distribution on Take part (mockup §2–4, approved 2 Dec; ADR 0141, owner 9 Dec):
   * the standing list ("I'd like one", leaving asks first) and the hand-out it serves now, where
   * members tick people off as they receive one.
   */
  let { project, members }: { project: string; members: string[] } = $props();

  let view = $state<DistributionView | null>(null);
  let me = $state('');
  let names = $state<Record<string, string>>({});
  let busy = $state(false);
  let error = $state('');
  let leaving = $state(false);
  let now = $state(Date.now());

  async function load(): Promise<void> {
    try {
      [view, me] = await Promise.all([currentDistribution(project), myAgent()]);
      now = Date.now();
      const people = await Promise.all((view?.order ?? []).slice(0, 40).map(cachedPerson));
      names = Object.fromEntries(people.map((p) => [p.agent, p.profile?.name ?? t('Someone')]));
    } catch {
      view = null;
    }
  }
  $effect(() => {
    void project;
    void load();
  });

  async function run(write: () => Promise<void>): Promise<void> {
    if (busy) return;
    busy = true;
    error = '';
    try {
      await write();
      await load();
    } catch (e) {
      error = explain(e);
    } finally {
      busy = false;
    }
  }

  const join = () => {
    const plan = view?.plan;
    if (plan) void run(() => claimShare(project, plan));
  };
  const tick = (agent: string, received: boolean) => {
    const h = view?.handOut;
    if (!h) return;
    void run(() =>
      received
        ? markReceived(project, h.activity, agent)
        : undoReceived(project, h.activity, agent),
    );
  };

  const phase = $derived(view ? handOutState(view, now) : 'none');
  const position = $derived(view ? view.order.indexOf(me) : -1);
  const gotOne = $derived(position >= 0 && view !== null && position < view.given);
  const canTick = $derived(phase === 'under-way' && members.includes(me));
  const showQueue = $derived(
    !!view && phase !== 'none' && (view.decided || view.rule === 'first_come'),
  );
</script>

{#if view && view.approved}
  <section class="share-card" aria-label={t('How it’s shared')}>
    <header>
      <b>{view.item} · {ruleLabel(view.rule)}</b>
      {#if view.rule === 'commons'}
        <small>{t('Take what you need, on trust')}</small>
      {:else if view.handOut && phase === 'upcoming'}
        <small>
          {t('Next hand-out: {title}, {when}', {
            title: view.handOut.title,
            when: shareWhen(view.handOut.startsAt),
          })}
        </small>
      {:else if view.handOut && phase === 'under-way'}
        <small>{t('Hand-out under way: {title}', { title: view.handOut.title })}</small>
      {:else if view.handOut}
        <small>
          {t('Last hand-out: {title}, {when}', {
            title: view.handOut.title,
            when: shareWhen(view.handOut.startsAt),
          })}
        </small>
      {:else}
        <small>{t('No hand-out planned yet')}</small>
      {/if}
    </header>

    {#if view.rule === 'commons'}
      <p>
        {t(
          'No list and no draw. Borrow, bring it back when you’re done, and say if something breaks.',
        )}
      </p>
    {:else}
      <div class="share-stats">
        <span><b>{view.waiting}</b><small>{t('on the list')}</small></span>
        {#if view.quantity !== null}
          <span><b>{view.quantity}</b><small>{t('each hand-out')}</small></span>
        {/if}
        {#if shareEach(view)}
          <span><b>{shareEach(view)}</b><small>{t('each')}</small></span>
        {/if}
      </div>
      {#if view.received.includes(me)}
        <p class="share-you">{t('You received one. Join the list again for the next.')}</p>
      {:else if phase !== 'none' && view.decided && position >= 0}
        <p class={gotOne ? 'share-you' : 'share-miss'}>
          {gotOne
            ? t('There’s one for you at this hand-out.')
            : view.rule === 'lottery'
              ? t('Not this time. You stay on the list for the next hand-out.')
              : t('You’re number {n} on the list.', { n: position + 1 })}
        </p>
      {:else if phase === 'upcoming' && view.rule === 'lottery'}
        <p>{t('The draw is when the hand-out starts. Everyone on the list by then is in it.')}</p>
      {/if}
      {#if showQueue}
        <ShareQueue {view} {names} {me} {canTick} {busy} onTick={tick} />
      {/if}
      {#if view.onList}
        <button class="ghost" disabled={busy} type="button" onclick={() => (leaving = true)}>
          {t('Leave the list')}
        </button>
      {:else}
        <button disabled={busy} type="button" onclick={join}>{t('I’d like one')}</button>
      {/if}
      {#if error}<p class="share-error" role="alert">{error}</p>{/if}
      <p class="share-note">
        {view.rule === 'lottery'
          ? t(
              'You stay on the list until you receive one. The draw is seeded from every entry, so any member’s app works it out the same way and nobody can pick the winners.',
            )
          : t('You stay on the list until you receive one at a hand-out.')}
      </p>
    {/if}
  </section>
{/if}

<ConfirmDialog
  open={leaving}
  title={t('Leave the list?')}
  body={t('You’ll lose your place. You can join again later, at the back of the list.')}
  confirmLabel={t('Leave the list')}
  danger
  onSettle={(yes) => {
    leaving = false;
    const plan = view?.plan;
    if (yes && plan) void run(() => withdrawShare(project, plan));
  }}
/>
