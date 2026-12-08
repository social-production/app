<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import ConfirmDialog from '#lib/components/overlay/ConfirmDialog.svelte';
  import {
    amountsMatter,
    handOutState,
    mayTake,
    ruleLabel,
    shareEach,
    shareWhen,
    tickFor,
    type DistributionView,
    type QueueAction,
  } from '#lib/domain/distribution.ts';
  import {
    claimShare,
    currentDistribution,
    disputeTick,
    markReceived,
    undoDispute,
    undoReceived,
    withdrawShare,
    type HandOutRef,
  } from '#lib/services/distribution.ts';
  import { explain } from '#lib/services/errors.ts';
  import { cachedPerson, myAgent } from '#lib/services/people.ts';

  import ShareQueue from './ShareQueue.svelte';
  import ShareYou from './ShareYou.svelte';
  import TakeDialog from './TakeDialog.svelte';

  import '#lib/components/styles/ux/share.css';

  /**
   * The project's distribution under the Activity calendar (ADR 0141, owner 9 Dec): the standing
   * list ("I'd like one", leaving asks first) and the hand-out it serves now. Whoever took a role
   * at the hand-out ticks people off, the receiver can tick themselves, and either side disputes
   * the other's tick. Ticks say how much was taken when that matters.
   */
  let { project }: { project: string } = $props();

  let view = $state<DistributionView | null>(null);
  let me = $state('');
  let names = $state<Record<string, string>>({});
  let busy = $state(false);
  let error = $state('');
  let leaving = $state(false);
  let taking = $state<string | null>(null);
  let disputing = $state<string | null>(null);
  let now = $state(Date.now());

  async function load(): Promise<void> {
    try {
      [view, me] = await Promise.all([currentDistribution(project), myAgent()]);
      now = Date.now();
      const people = await Promise.all((view?.order ?? []).slice(0, 60).map(cachedPerson));
      names = Object.fromEntries(people.map((p) => [p.agent, p.profile?.name ?? t('Someone')]));
    } catch {
      view = null;
    }
  }
  $effect(() => {
    void project;
    void load();
  });

  async function run(write: (at: HandOutRef) => Promise<void>): Promise<void> {
    const v = view;
    if (busy || !v) return;
    busy = true;
    error = '';
    try {
      await write({ project, plan: v.plan, activity: v.handOut?.activity ?? '' });
      await load();
    } catch (e) {
      error = explain(e);
    } finally {
      busy = false;
    }
  }

  const phase = $derived(view ? handOutState(view, now) : 'none');
  const when = $derived(view?.handOut ? shareWhen(view.handOut.startsAt) : '');
  const nameOf = (agent: string) => (agent === me ? t('You') : (names[agent] ?? t('Someone')));

  /** Tick `agent` off: straight away, or asking how much when that matters. */
  function receive(agent: string): void {
    if (view && amountsMatter(view)) taking = agent;
    else void run((at) => markReceived(at, agent, null));
  }
  function act(action: QueueAction, agent: string): void {
    const tick = view && tickFor(view, agent);
    if (action === 'tick') receive(agent);
    else if (action === 'undo') void run((at) => undoReceived(at, agent));
    else if (action === 'dispute') disputing = agent;
    else if (tick) void run((at) => undoDispute(at, tick.tick));
  }
  const takeMax = $derived.by(() => {
    if (!view || !taking) return null;
    if (taking !== me) return view.left;
    const room = mayTake(view, view.order.indexOf(me));
    return Number.isFinite(room) ? room : null;
  });
  const disputeBody = $derived(
    disputing === me
      ? t('You were ticked off as having received one. If you didn’t, this keeps you on the list.')
      : t('{name} ticked themselves off. If they didn’t take one, this keeps them on the list.', {
          name: disputing ? nameOf(disputing) : '',
        }),
  );
</script>

{#if view && view.approved}
  <section class="share-card" aria-label={t('How it’s shared')}>
    <header>
      <b>{view.item} · {ruleLabel(view.rule)}</b>
      {#if view.rule === 'commons'}
        <small>{t('Take what you need, on trust')}</small>
      {:else if view.handOut}
        <small>
          {#if phase === 'under-way'}
            {t('Hand-out under way: {title}', { title: view.handOut.title })}
          {:else if phase === 'upcoming'}
            {t('Next hand-out: {title}, {when}', { title: view.handOut.title, when })}
          {:else}
            {t('Last hand-out: {title}, {when}', { title: view.handOut.title, when })}
          {/if}
        </small>
      {:else}
        <small>{t('No hand-out planned yet. Plan one on a stage of the distribution plan.')}</small>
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
        {#if phase === 'under-way' && view.left !== null}
          <span><b>{view.left}</b><small>{t('left')}</small></span>
        {:else if view.quantity !== null}
          <span><b>{view.quantity}</b><small>{t('each hand-out')}</small></span>
        {/if}
        {#if shareEach(view)}
          <span><b>{shareEach(view)}</b><small>{t('each')}</small></span>
        {/if}
      </div>
      <ShareYou {view} {me} {phase} {busy} onReceived={() => receive(me)} />
      {#if view.handsOut && phase === 'under-way'}
        <p class="share-note">
          {t('You took a role at this hand-out: tick people off as they receive one.')}
        </p>
      {/if}
      {#if phase !== 'none' && (view.decided || view.rule === 'first_come')}
        <ShareQueue {view} {names} {me} live={phase === 'under-way'} {busy} onAction={act} />
      {/if}
      {#if view.onList}
        <button class="ghost" disabled={busy} type="button" onclick={() => (leaving = true)}>
          {t('Leave the list')}
        </button>
      {:else}
        <button
          disabled={busy}
          type="button"
          onclick={() => void run(() => claimShare(project, view?.plan ?? ''))}
        >
          {t('I’d like one')}
        </button>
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

  <TakeDialog
    open={taking !== null}
    title={taking === me
      ? t('How much did you take?')
      : t('How much did {name} take?', { name: taking ? nameOf(taking) : '' })}
    item={view.item}
    start={view.share}
    max={takeMax}
    onSettle={(amount) => {
      const agent = taking;
      taking = null;
      if (amount !== null && agent) void run((at) => markReceived(at, agent, amount));
    }}
  />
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

<ConfirmDialog
  open={disputing !== null}
  title={t('Say it didn’t happen?')}
  body={disputeBody}
  confirmLabel={t('Dispute')}
  danger
  onSettle={(yes) => {
    const tick = view && disputing ? tickFor(view, disputing) : undefined;
    disputing = null;
    if (yes && tick) void run((at) => disputeTick(at, tick.tick));
  }}
/>
