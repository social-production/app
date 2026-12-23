<script lang="ts">
  import { untrack } from 'svelte';
  import type { Snippet } from 'svelte';
  import { t } from '#lib/i18n/index.ts';
  import { resolve } from '$app/paths';
  import BackButton from '#lib/components/BackButton.svelte';
  import StandingDot from '#lib/components/assets/StandingDot.svelte';
  import SkeletonRows from '#lib/components/loading/SkeletonRows.svelte';
  import { purchasesBy } from '#lib/domain/assets.ts';
  import { supportShare, type HoldingBody } from '#lib/domain/holding.ts';
  import type { Place } from '#lib/domain/places.ts';
  import { explain } from '#lib/services/errors.ts';
  import {
    getHoldingBody,
    getMyHoldingBody,
    markHoldingBody,
    openHoldingProject,
  } from '#lib/services/holding.ts';
  import { connection } from '#lib/stores/connection.svelte.ts';
  import { myAgent } from '#lib/services/people.ts';
  import { shortDate as formatDate } from '#lib/domain/botReview.ts';

  import HoldingMoney from './HoldingMoney.svelte';
  import HoldingInsurance from './HoldingInsurance.svelte';
  import HoldingKey from './HoldingKey.svelte';
  import HoldingPay from './HoldingPay.svelte';
  import HoldingPurchasers from './HoldingPurchasers.svelte';
  import OpenManager from './OpenManager.svelte';

  import '#lib/components/styles/ux/assets.css';

  /** A holding body's page (approved mockup "Body", 3 Dec; ADR 0136). */
  interface Props {
    id: string;
    /** The create flow's channel step, lent by the route for the commons project. */
    pickTags: Snippet<[string[], (tags: string[]) => void]>;
  }

  let { id, pickTags }: Props = $props();

  let body = $state<HoldingBody | null>();
  let me = $state('');
  let error = $state<string>();
  let busy = $state(false);
  let purchases = $state<Record<string, number>>({});

  const signedIn = $derived(connection.current.status === 'connected');

  /** The seed's quick copy first, then your own cell's: only that knows your vote and what you
   * just changed (the buttons never lit up, 19–23 Dec). */
  async function load(quick = true): Promise<void> {
    try {
      if (quick || !signedIn) body = await getHoldingBody(id);
      if (signedIn) body = (await getMyHoldingBody(id)) ?? body;
    } catch (e) {
      error = explain(e);
    }
  }

  $effect(() => {
    void signedIn;
    untrack(() => void load());
    myAgent().then(
      (a) => (me = a),
      () => undefined,
    );
  });

  async function run(task: () => Promise<unknown>): Promise<void> {
    busy = true;
    error = undefined;
    try {
      await task();
      await load(false);
    } catch (e) {
      error = explain(e);
    } finally {
      busy = false;
    }
  }

  const mark = (m: 'support' | 'oppose') =>
    run(() => markHoldingBody(id, body?.myMark === m ? 'neutral' : m));

  async function openProject(b: HoldingBody, place: Place, tags: string[]): Promise<void> {
    await run(async () => {
      const listing = await openHoldingProject(b, place, tags);
      location.assign(resolve('/projects/[id]', { id: listing }));
    });
  }

  const share = $derived(body ? supportShare(body) : 0);
  const purchaser = $derived(!!body && body.purchasers.includes(me));
</script>

<section class="assets-page hb-page">
  <BackButton />
  {#if body === undefined}
    {#if !error}<SkeletonRows count={4} />{/if}
  {:else if body === null}
    <p class="assets-empty">{t('This holding body isn’t listed (yet).')}</p>
  {:else}
    <header class="assets-head">
      <StandingDot standing={body.standing} long />
      <h1>{body.legalName}</h1>
      <p>{body.form} · {body.jurisdictions.join(', ')}</p>
    </header>

    <div class="hb-support">
      <div class="hb-support-line">
        <span
          >{body.quorum === null
            ? t('{n}% support · {votes} votes', {
                n: share,
                votes: body.support + body.oppose,
              })
            : t('{n}% support · {votes} of {q} votes', {
                n: share,
                votes: body.support + body.oppose,
                q: body.quorum,
              })}</span
        >
        <span class="assets-soft"
          >{body.quorum === null
            ? t('needs 66%')
            : t('needs 66% and {q} votes', { q: body.quorum })}</span
        >
      </div>
      <span class="hb-meter wide" aria-hidden="true"><i style={`width:${share}%`}></i></span>
      {#if body.standing === 'grace' && body.graceEnds}
        <p class="assets-soft">
          {t('Short of support: frozen on {date} unless it gets back to 66%.', {
            date: formatDate(body.graceEnds),
          })}
        </p>
      {/if}
      <div class="hb-vote big" role="group" aria-label={t('Your vote')}>
        <button
          type="button"
          class:on={body.myMark === 'support'}
          aria-pressed={body.myMark === 'support'}
          disabled={busy}
          onclick={() => void mark('support')}>{t('Support')}</button
        >
        <button
          type="button"
          class:on={body.myMark === 'oppose'}
          aria-pressed={body.myMark === 'oppose'}
          disabled={busy}
          onclick={() => void mark('oppose')}>{t('Oppose')}</button
        >
      </div>
    </div>

    {#if error}<p class="assets-error" role="alert">{error}</p>{/if}

    <h2>{t('Details')}</h2>
    <dl class="hb-facts-list">
      <div>
        <dt>{t('Registration')}</dt>
        <dd>{body.registration}</dd>
      </div>
      <div>
        <dt>{t('May hold in')}</dt>
        <dd>{body.jurisdictions.join(', ')}</dd>
      </div>
      <div>
        <dt>{t('Agreement')}</dt>
        <dd>
          {t('v{n} · applied {date}', { n: body.agreement, date: formatDate(body.appliedAt) })}
          {#if body.constitution}
            <a href={body.constitution} rel="noopener noreferrer" target="_blank"
              >{t('Constitution')}</a
            >
          {/if}
        </dd>
      </div>
      <HoldingInsurance {body} purchaser={!!purchaser} onChanged={load} />
    </dl>

    <HoldingPurchasers {body} {me} {purchases} onChanged={load} />
    <HoldingPay {body} purchaser={!!purchaser} onChanged={load} />
    {#if purchaser}<HoldingKey {body} />{/if}

    <h2>{t('Commons management')}</h2>
    {#if body.project}
      <a class="assets-cta" href={resolve('/projects/[id]', { id: body.project })}
        >{t('Open the commons management project')}</a
      >
      <HoldingMoney
        body={{ ...body, project: body.project }}
        onFunds={(f) => (purchases = purchasesBy(f))}
      />
    {:else if purchaser && body.standing === 'approved'}
      <p class="assets-soft">
        {t('The network approved this body. Open its project to start recording the commons.')}
      </p>
      <OpenManager
        {busy}
        {pickTags}
        onOpen={(place, tags) => body && void openProject(body, place, tags)}
      />
    {:else}
      <p class="assets-soft">
        {t('Once the network approves it, a purchaser opens its commons management project.')}
      </p>
    {/if}
  {/if}
</section>
