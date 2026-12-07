<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { resolve } from '$app/paths';
  import HoldingBodyRow from '#lib/components/assets/HoldingBodyRow.svelte';
  import SkeletonRows from '#lib/components/loading/SkeletonRows.svelte';
  import { byStanding, coveredIn, type HoldingBody } from '#lib/domain/holding.ts';
  import { countryCode, guideFor } from '#lib/domain/holdingGuides.ts';
  import { explain } from '#lib/services/errors.ts';
  import { listHoldingBodies, markHoldingBody } from '#lib/services/holding.ts';
  import { myAgent } from '#lib/services/people.ts';
  import { readDefaultLocation } from '#lib/stores/defaultLocation.svelte.ts';

  import MyLoans from './MyLoans.svelte';

  import '#lib/components/styles/ux/assets.css';

  /**
   * More › Assets (ADR 0136, approved mockup 3 Dec): the holding bodies that hold the network's
   * assets, each with a standing Support/Oppose vote, and the way to set one up. Where no
   * approved body covers you yet (Australia at launch), it says so and points to starting one.
   */
  let bodies = $state<HoldingBody[] | null>(null);
  let error = $state<string>();
  let busy = $state<string | null>(null);
  let country = $state<string | null>(null);

  async function load(): Promise<void> {
    try {
      bodies = (await listHoldingBodies()).sort(byStanding);
      error = undefined;
    } catch (e) {
      error = explain(e);
    }
  }

  $effect(() => {
    void load();
    myAgent().then(
      (me) => (country = countryCode(readDefaultLocation(me)?.place.country)),
      () => undefined,
    );
  });

  async function mark(body: HoldingBody, m: 'support' | 'oppose' | 'neutral'): Promise<void> {
    busy = body.id;
    try {
      await markHoldingBody(body.id, m);
      await load();
    } catch (e) {
      error = explain(e);
    } finally {
      busy = null;
    }
  }

  const here = $derived(country ? guideFor(country) : null);
  const uncovered = $derived(!!bodies && (!country || !coveredIn(bodies, country)));
</script>

<section class="assets-page">
  <header class="assets-head">
    <h1>{t('Assets')}</h1>
    <p>{t('Everything the network holds. Nothing here is ever sold.')}</p>
  </header>

  {#if uncovered}
    <div class="assets-notice">
      <b
        >{here?.known
          ? t('No holding body covers {place} yet.', { place: t(here.guide.name) })
          : t('No holding body covers your area yet.')}</b
      >
      {t(
        'Assets and funds need a non-profit that holds them for the network, so they can’t be added here until one is approved. You can start one: the guide walks you through it.',
      )}
      <a class="assets-cta" href={resolve('/assets/guide')}>{t('Set up a holding body')}</a>
    </div>
  {/if}

  <MyLoans />

  <div class="assets-section-head">
    <h2>{t('Holding bodies')}</h2>
    {#if !uncovered}
      <a class="assets-link" href={resolve('/assets/guide')}>{t('Set up a holding body')}</a>
    {/if}
  </div>

  {#if error}
    <p class="assets-error" role="alert">{error}</p>
  {/if}
  {#if bodies === null}
    {#if !error}<SkeletonRows count={3} />{/if}
  {:else if bodies.length === 0}
    <p class="assets-empty">{t('No holding bodies have applied yet.')}</p>
  {:else}
    <ul class="hb-list">
      {#each bodies as body (body.id)}
        <HoldingBodyRow
          {body}
          href={resolve('/assets/bodies/[id]', { id: body.id })}
          busy={busy === body.id}
          onMark={(m) => void mark(body, m)}
        />
      {/each}
    </ul>
  {/if}

  <dl class="assets-key">
    <div>
      <dt>{t('Approved')}</dt>
      <dd>{t('At least 66% of the network supports it. Funds and assets can be tied to it.')}</dd>
    </div>
    <div>
      <dt>{t('Network vote')}</dt>
      <dd>{t('A new application. The whole network votes, like a Platform decision.')}</dd>
    </div>
    <div>
      <dt>{t('Frozen')}</dt>
      <dd>
        {t(
          'Support fell below 66% for too long. Its assets stay listed and must move to another approved body in the same jurisdiction.',
        )}
      </dd>
    </div>
  </dl>
</section>
