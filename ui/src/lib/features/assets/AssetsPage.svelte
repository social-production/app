<script lang="ts">
  import Loading from '#lib/components/loading/Loading.svelte';
  import TabGate from '#lib/components/loading/TabGate.svelte';
  import { t } from '#lib/i18n/index.ts';
  import { resolve } from '$app/paths';
  import { LIVE_STAGES } from '#lib/domain/assets.ts';
  import { byStanding, coveredIn, type HoldingBody } from '#lib/domain/holding.ts';
  import { guideFor } from '#lib/domain/holdingGuides.ts';
  import { explain } from '#lib/services/errors.ts';
  import {
    listHoldingBodies,
    listHoldingBodiesFast,
    markHoldingBody,
  } from '#lib/services/holding.ts';
  import { networkAssets, type NetworkAssets } from '#lib/services/networkAssets.ts';
  import { mine as readMine, type Mine } from '#lib/services/myAssets.ts';
  import { requireViewer } from '#lib/stores/authNotice.svelte.ts';
  import { connection } from '#lib/stores/connection.svelte.ts';
  import { onPull } from '#lib/stores/returns.ts';
  import { page } from '$app/state';

  import { homeArea, type HomeArea } from './homeArea.ts';
  import HoldingBodiesTab from './HoldingBodiesTab.svelte';
  import ManagersTab from './ManagersTab.svelte';
  import MineTab from './MineTab.svelte';
  import NetworkAssetsTab from './NetworkAssetsTab.svelte';
  import NetworkFundsTab from './NetworkFundsTab.svelte';

  import '#lib/components/styles/ux/assets.css';
  import '#lib/components/styles/ux/assettables.css';
  import '#lib/components/styles/ux/things.css';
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
  let home = $state<HomeArea | null>(null);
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

  let round = $state(0);
  $effect(() => onPull(() => round++));
  $effect(() => {
    void round;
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
      homeArea().then(
        (h) => (home = h),
        () => undefined,
      );
  });

  // "See it in Mine" from a request (BorrowSheet), here or from a project.
  $effect(() => {
    if (page.url.searchParams.get('tab') === 'mine') tab = 'mine';
  });
  $effect(() => {
    const again = (): void => {
      readMine(net?.funds ?? []).then(
        (m) => (mine = m),
        () => undefined,
      );
    };
    window.addEventListener('sp:borrowed', again);
    return () => window.removeEventListener('sp:borrowed', again);
  });

  async function mark(body: HoldingBody, m: 'support' | 'oppose' | 'neutral'): Promise<void> {
    if (!requireViewer()) return;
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
  // In longer languages the tabs scroll: the one that is open is always whole in view.
  let strip = $state<HTMLElement>();
  $effect(() => {
    void shownTab;
    strip?.querySelector('.on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  });
  const openFunds = $derived(net?.funds.filter((f) => LIVE_STAGES.includes(f.stage)) ?? []);
  // Plain names in one control (owner, 23 Dec 2026): the commons, the money, who looks after them
  // and who legally holds them.
  const allTabs = $derived<{ id: Tab; label: string }[]>([
    { id: 'mine', label: t('Mine') },
    { id: 'assets', label: t('Commons') },
    { id: 'funds', label: t('Funds') },
    { id: 'managers', label: t('Groups') },
    { id: 'bodies', label: t('Holding bodies') },
  ]);

  const tabs = $derived(guest ? allTabs.filter((x) => x.id !== 'mine') : allTabs);
  const country = $derived(home?.country ?? null);
  const here = $derived(country ? guideFor(country) : null);
  // Without a country only one thing is sure: while no body is approved, none covers you.
  const uncovered = $derived(
    !!bodies &&
      !(country
        ? coveredIn(bodies, country)
        : bodies.some((b) => b.standing === 'approved' || b.standing === 'grace')),
  );
</script>

<section class="assets-page">
  <header class="assets-head">
    <h1>{t('Commons')}</h1>
    <p>{t('Everything the network holds. Nothing here is ever sold.')}</p>
  </header>

  {#if guest}
    <!-- Signed out: nothing personal to say. -->
  {:else if bodies && home && !home.area}
    <div class="assets-notice">
      <b>{t('Add your home area to see whether a holding body covers it.')}</b>
      {t('The commons and its funds are held by a non-profit for the place they’re in.')}
      <a class="assets-cta" href={resolve('/settings')}>{t('Add your home area')}</a>
    </div>
  {:else if uncovered && home}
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

  <div bind:this={strip} class="nat-tabs" role="tablist" aria-label={t('Commons')}>
    {#each tabs as x (x.id)}
      <button
        type="button"
        role="tab"
        aria-selected={shownTab === x.id}
        class:on={shownTab === x.id}
        onclick={() => (tab = x.id)}>{x.label}</button
      >
    {/each}
  </div>

  {#if error}
    <p class="assets-error" role="alert">{error}</p>
  {/if}
  <TabGate at={shownTab}>
    {#if shownTab === 'mine'}
      {#if mine}<MineTab {mine} onBrowse={() => (tab = 'assets')} />{:else}<Loading />{/if}
    {:else if shownTab === 'bodies'}
      {#if bodies === null}
        {#if !error}<Loading />{/if}
      {:else}
        <HoldingBodiesTab {bodies} {busy} onMark={(b, m) => void mark(b, m)} />
        {#if !uncovered}
          <a class="assets-link" href={resolve('/assets/guide')}>{t('Set up a holding body')}</a>
        {/if}
      {/if}
    {:else if net === null}
      <Loading />
    {:else if shownTab === 'assets'}
      <NetworkAssetsTab assets={net.assets} managers={net.managers} />
    {:else if shownTab === 'managers'}
      <ManagersTab managers={net.managers} />
    {:else}
      <NetworkFundsTab funds={openFunds} bodies={bodies ?? []} />
    {/if}
  </TabGate>
</section>
