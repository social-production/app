<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { resolve } from '$app/paths';
  import SkeletonRows from '#lib/components/loading/SkeletonRows.svelte';
  import { LIVE_STAGES } from '#lib/domain/assets.ts';
  import { current } from '#lib/domain/loans.ts';
  import { byStanding, coveredIn, type HoldingBody } from '#lib/domain/holding.ts';
  import { countryCode, guideFor } from '#lib/domain/holdingGuides.ts';
  import { explain } from '#lib/services/errors.ts';
  import {
    listHoldingBodies,
    listHoldingBodiesFast,
    markHoldingBody,
  } from '#lib/services/holding.ts';
  import { networkAssets, type NetworkAssets } from '#lib/services/networkAssets.ts';
  import { mine as readMine, type Mine } from '#lib/services/myAssets.ts';
  import { myAgent } from '#lib/services/people.ts';
  import { connection } from '#lib/stores/connection.svelte.ts';
  import { readDefaultLocation } from '#lib/stores/defaultLocation.svelte.ts';
  import { goto } from '$app/navigation';

  import HoldingBodiesTab from './HoldingBodiesTab.svelte';
  import ManagersTab from './ManagersTab.svelte';
  import MineTab from './MineTab.svelte';
  import NetworkAssetsTab from './NetworkAssetsTab.svelte';
  import NetworkFundsTab from './NetworkFundsTab.svelte';

  import '#lib/components/styles/ux/assets.css';
  import '#lib/components/styles/ux/assettables.css';
  import '#lib/components/styles/ux/assetmine.css';

  /**
   * More › Assets (ADR 0136, approved mockups "Main", "MainPhone" and "Bodies", 3 Dec): tabs for
   * every asset, the commons management projects, the holding bodies and the funds under way, and
   * the way to set up a body. Where no approved body covers you yet (Australia at launch), it
   * says so and points to starting one. Mine (8 Dec) is private: it opens there when you have
   * anything on it.
   */
  type Tab = 'mine' | 'assets' | 'managers' | 'bodies' | 'funds';
  let bodies = $state<HoldingBody[] | null>(null);
  let error = $state<string>();
  let busy = $state<string | null>(null);
  let country = $state<string | null>(null);
  let net = $state<NetworkAssets | null>(null);
  let tab = $state<Tab | null>(null);
  let mine = $state<Mine | null>(null);
  // Signed out, the page is the public commons (ADR 0156): no Mine tab, no home-area notice.
  const guest = $derived(connection.current.status === 'signed-out');

  async function load(read = listHoldingBodies()): Promise<void> {
    try {
      bodies = (await read).sort(byStanding);
      error = undefined;
    } catch (e) {
      error = explain(e);
    }
  }

  $effect(() => {
    // One read of the holding bodies feeds both the list and the network's assets.
    // The bodies tab needs your own marks; the commons only needs who manages what, which the
    // seed's short cache answers at once (ADR 0157).
    const read = guest ? listHoldingBodiesFast() : listHoldingBodies();
    void load(read);
    networkAssets(listHoldingBodiesFast())
      .catch(() => ({ assets: [], funds: [], managers: [] }))
      .then((n) => {
        net = n;
        return guest ? { loans: [], buying: [], donations: [] } : readMine(n.funds);
      })
      .then(
        (m) => (mine = m),
        () => (mine = { loans: [], buying: [], donations: [] }),
      );
    if (!guest)
      myAgent().then(
        (me) => (country = countryCode(readDefaultLocation(me)?.place.country)),
        () => undefined,
      );
  });

  async function mark(body: HoldingBody, m: 'support' | 'oppose' | 'neutral'): Promise<void> {
    if (guest) return void goto(`${resolve('/onboarding')}?next=${encodeURIComponent('/assets')}`);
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
  const mineCount = $derived(
    mine ? mine.loans.length + mine.buying.length + mine.donations.length : 0,
  );
  const shownTab = $derived<Tab>(
    tab ?? (mineCount && !guest ? 'mine' : net && !net.managers.length ? 'bodies' : 'assets'),
  );
  const openFunds = $derived(net?.funds.filter((f) => LIVE_STAGES.includes(f.stage)) ?? []);
  // `short` is the phone label, so all four tabs fit at 390px.
  const allTabs = $derived<{ id: Tab; label: string; short?: string; count: string }[]>([
    {
      id: 'mine',
      label: t('Mine'),
      count: mine
        ? String(mine.loans.filter((l) => l.status === 'passed' && current(l)).length)
        : '',
    },
    { id: 'assets', label: t('Commons'), count: String(net?.assets.length ?? '') },
    {
      id: 'managers',
      label: t('Commons management'),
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

  const tabs = $derived(guest ? allTabs.filter((x) => x.id !== 'mine') : allTabs);
  const here = $derived(country ? guideFor(country) : null);
  const uncovered = $derived(!!bodies && (!country || !coveredIn(bodies, country)));
</script>

<section class="assets-page">
  <header class="assets-head">
    <h1>{t('Commons')}</h1>
    <p>{t('Everything the network holds. Nothing here is ever sold.')}</p>
  </header>

  {#if guest}
    <!-- Signed out: nothing personal to say. -->
  {:else if bodies && !country}
    <div class="assets-notice">
      <b>{t('Add your home area to see whether a holding body covers it.')}</b>
      {t('The commons and its funds are held by a non-profit for the place they’re in.')}
      <a class="assets-cta" href={resolve('/settings')}>{t('Add your home area')}</a>
    </div>
  {:else if uncovered}
    <div class="assets-notice">
      <b
        >{here?.known
          ? t('No holding body covers {place} yet.', { place: t(here.guide.name) })
          : t('No holding body covers your area yet.')}</b
      >
      {t(
        'The commons and its funds need a non-profit that holds them for the network, so nothing can be added here until one is approved. You can start one: the guide walks you through it.',
      )}
      <a class="assets-cta" href={resolve('/assets/guide')}>{t('Set up a holding body')}</a>
    </div>
  {/if}

  <div class="nat-tabs" role="tablist" aria-label={t('Commons')}>
    {#each tabs as x (x.id)}
      <button
        type="button"
        role="tab"
        aria-selected={shownTab === x.id}
        class:on={shownTab === x.id}
        class:mine={x.id === 'mine'}
        onclick={() => (tab = x.id)}
        >{#if x.id === 'mine'}<svg
            class="mine-lock"
            width="13"
            height="13"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.2"
            aria-hidden="true"
            ><rect x="5" y="11" width="14" height="10" rx="2"></rect><path
              d="M8 11V8a4 4 0 0 1 8 0v3"
            ></path></svg
          >{/if}{#if x.short}<span class="long">{x.label}</span><span class="short">{x.short}</span
          >{:else}{x.label}{/if}{#if x.count}<small>{x.count}</small>{/if}</button
      >
    {/each}
  </div>

  {#if error}
    <p class="assets-error" role="alert">{error}</p>
  {/if}
  {#if shownTab === 'mine'}
    {#if mine}<MineTab {mine} />{:else}<SkeletonRows count={3} />{/if}
  {:else if shownTab === 'bodies'}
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
