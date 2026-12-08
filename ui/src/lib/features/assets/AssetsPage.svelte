<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { resolve } from '$app/paths';
  import SkeletonRows from '#lib/components/loading/SkeletonRows.svelte';
  import { LIVE_STAGES } from '#lib/domain/assets.ts';
  import { byStanding, coveredIn, type HoldingBody } from '#lib/domain/holding.ts';
  import { countryCode, guideFor } from '#lib/domain/holdingGuides.ts';
  import { explain } from '#lib/services/errors.ts';
  import { listHoldingBodies, markHoldingBody } from '#lib/services/holding.ts';
  import { networkAssets, type NetworkAssets } from '#lib/services/networkAssets.ts';
  import { myAgent } from '#lib/services/people.ts';
  import { readDefaultLocation } from '#lib/stores/defaultLocation.svelte.ts';

  import HoldingBodiesTab from './HoldingBodiesTab.svelte';
  import ManagersTab from './ManagersTab.svelte';
  import MyLoans from './MyLoans.svelte';
  import NetworkAssetsTab from './NetworkAssetsTab.svelte';
  import NetworkFundsTab from './NetworkFundsTab.svelte';

  import '#lib/components/styles/ux/assets.css';
  import '#lib/components/styles/ux/assettables.css';

  /**
   * More › Assets (ADR 0136, approved mockups "Main", "MainPhone" and "Bodies", 3 Dec): tabs for
   * every asset, the asset management projects, the holding bodies and the funds under way, and
   * the way to set up a body. Where no approved body covers you yet (Australia at launch), it
   * says so and points to starting one.
   */
  type Tab = 'assets' | 'managers' | 'bodies' | 'funds';
  let bodies = $state<HoldingBody[] | null>(null);
  let error = $state<string>();
  let busy = $state<string | null>(null);
  let country = $state<string | null>(null);
  let net = $state<NetworkAssets | null>(null);
  let tab = $state<Tab | null>(null);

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
    networkAssets().then(
      (n) => (net = n),
      () => (net = { assets: [], funds: [], managers: [] }),
    );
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

  // With nothing held yet, open on the holding bodies: that's where the network starts.
  const shownTab = $derived<Tab>(tab ?? (net && !net.managers.length ? 'bodies' : 'assets'));
  const openFunds = $derived(net?.funds.filter((f) => LIVE_STAGES.includes(f.stage)) ?? []);
  // `short` is the phone label, so all four tabs fit at 390px.
  const tabs = $derived<{ id: Tab; label: string; short?: string; count: string }[]>([
    { id: 'assets', label: t('Assets'), count: String(net?.assets.length ?? '') },
    {
      id: 'managers',
      label: t('Asset management'),
      short: t('Managers'),
      count: String(net?.managers.length ?? ''),
    },
    {
      id: 'bodies',
      label: t('Holding bodies'),
      short: t('Holders'),
      count: String(bodies?.length ?? ''),
    },
    { id: 'funds', label: t('Funds'), count: String(net ? openFunds.length : '') },
  ]);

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

  <div class="nat-tabs" role="tablist" aria-label={t('Assets')}>
    {#each tabs as x (x.id)}
      <button
        type="button"
        role="tab"
        aria-selected={shownTab === x.id}
        class:on={shownTab === x.id}
        onclick={() => (tab = x.id)}
        >{#if x.short}<span class="long">{x.label}</span><span class="short">{x.short}</span
          >{:else}{x.label}{/if}{#if x.count}<small>{x.count}</small>{/if}</button
      >
    {/each}
  </div>

  {#if error}
    <p class="assets-error" role="alert">{error}</p>
  {/if}
  {#if shownTab === 'bodies'}
    {#if bodies === null}
      {#if !error}<SkeletonRows count={3} />{/if}
    {:else}
      <HoldingBodiesTab {bodies} {busy} onMark={(b, m) => void mark(b, m)} />
      {#if !uncovered}
        <a class="assets-link" href={resolve('/assets/guide')}>{t('Set up a holding body')}</a>
      {/if}
    {/if}
  {:else if net === null}
    <SkeletonRows count={4} />
  {:else if shownTab === 'assets'}
    <NetworkAssetsTab assets={net.assets} managers={net.managers} />
  {:else if shownTab === 'managers'}
    <ManagersTab managers={net.managers} />
  {:else}
    <NetworkFundsTab funds={openFunds} bodies={bodies ?? []} />
  {/if}
</section>
