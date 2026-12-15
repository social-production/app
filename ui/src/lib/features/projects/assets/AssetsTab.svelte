<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import AssetRows from '#lib/components/assets/AssetRows.svelte';
  import DonateSheet from '#lib/components/assets/DonateSheet.svelte';
  import FundRows from '#lib/components/assets/FundRows.svelte';
  import RequestRows from '#lib/components/assets/RequestRows.svelte';
  import SkeletonRows from '#lib/components/loading/SkeletonRows.svelte';
  import {
    LIVE_STAGES,
    type AssetItem,
    type AssetRequestItem,
    type FundItem,
    type Getting,
  } from '#lib/domain/assets.ts';
  import type { HoldingBody } from '#lib/domain/holding.ts';
  import { isPrivateSeed, type Charter, type Project } from '#lib/domain/projects.ts';
  import { assetRequests, inventory, projectFunds } from '#lib/services/assets.ts';
  import { myPurchasing } from '#lib/services/assetWrites.ts';
  import { explain } from '#lib/services/errors.ts';
  import { getHoldingBody, openPayment } from '#lib/services/holding.ts';
  import { syncStripe } from '#lib/services/stripeSync.ts';

  import HandOverSheet from './HandOverSheet.svelte';
  import RecordGiftSheet from './RecordGiftSheet.svelte';
  import RecordPaymentSheet from './RecordPaymentSheet.svelte';
  import RequestAssetSheet from './RequestAssetSheet.svelte';
  import StartFundSheet from './StartFundSheet.svelte';

  import '#lib/components/styles/ux/assets.css';

  /**
   * A project's Assets tab (ADR 0136, approved mockups "Group" and "ProjectAssets", 3 Dec). An
   * asset management project shows what waits for a vote, its inventory and its funds; any other
   * project or event what it has borrowed, its requests and its funds.
   */
  interface Props {
    project: Project;
    charter: Charter;
  }

  let { project, charter }: Props = $props();

  let assets = $state<AssetItem[]>([]);
  let funds = $state<FundItem[]>([]);
  let requests = $state<AssetRequestItem[]>([]);
  let loaded = $state(false);
  let error = $state<string>();
  let query = $state('');
  let sheet = $state<'request' | 'fund' | 'gift' | null>(null);
  let paying = $state<FundItem | null>(null);
  let donating = $state<FundItem | null>(null);
  let askedDonate = false;
  let payee = $state<HoldingBody | null | undefined>(undefined);

  $effect(() => {
    const holder = donating?.holder;
    payee = undefined;
    if (holder)
      getHoldingBody(holder).then(
        (b) => (payee = b),
        () => (payee = null),
      );
  });
  let loan = $state<AssetRequestItem | null>(null);
  let buyFor = $state(new Set<string>());

  $effect(() => {
    myPurchasing().then(
      (s) => (buyFor = s),
      () => undefined,
    );
  });
  let reload = $state(0);
  // A purchaser's desktop records the body's paid Stripe donations, once a visit (ADR 0140).
  let synced = '';
  $effect(() => {
    if (!loaded || !buyFor.size || synced === project.id) return;
    synced = project.id;
    syncStripe(project.id, funds, buyFor).then(
      (n) => (n ? reload++ : 0),
      () => undefined,
    );
  });
  const manager = $derived(charter.subtype === 'asset-management');

  $effect(() => {
    const id = project.id;
    void reload;
    Promise.all([
      manager ? inventory(id) : Promise.resolve([]),
      projectFunds(id),
      assetRequests(id),
    ]).then(
      ([a, f, r]) => {
        assets = a;
        funds = f;
        requests = r;
        loaded = true;
        // A feed card's Donate opens here on that fund (`?donate=<fund>`).
        const want = page.url.searchParams.get('donate');
        if (want && !askedDonate) donating = f.find((x) => x.id === want) ?? null;
        askedDonate = true;
      },
      (e: unknown) => {
        error = explain(e);
        loaded = true;
      },
    );
  });

  const names = $derived(new Map(assets.map((a) => [a.id, a.name])));
  const waiting = $derived(requests.filter((r) => r.status === 'open'));
  const now = Date.now();
  const withUs = $derived(
    requests.filter((r) => r.status === 'passed' && r.won && (r.useUp || (r.until ?? 0) > now)),
  );
  const lent = $derived(
    requests.filter(
      (r) =>
        r.status === 'passed' && !r.useUp && ['booked', 'out', 'overdue'].includes(r.state ?? ''),
    ),
  );
  const live = $derived(funds.filter((f) => LIVE_STAGES.includes(f.stage) || f.owed.length > 0));
  const shown = $derived(
    query.trim()
      ? assets.filter((a) => a.name.toLowerCase().includes(query.trim().toLowerCase()))
      : assets,
  );
  const close = () => (sheet = null);
  const done = () => ((sheet = null), (paying = null), (loan = null), reload++);
  let fundFor = $state<{ title: string; keeper?: string; useUp?: boolean }>({ title: '' });
  /** A request that funds its own delivery goes straight on to Start a fund (LAUNCH A3). */
  const requested = (getting: Getting, what: string, keeper: string) =>
    getting === 'Fund'
      ? ((fundFor = { title: t('Delivery of {what}', { what }), keeper, useUp: true }),
        (sheet = 'fund'),
        reload++)
      : done();
  const voteHref = (id: string) =>
    `${resolve('/projects/[id]', { id: project.id })}?open=vote&voteTarget=${id}`;
</script>

<section class="assets-tab">
  {#if !loaded}
    <SkeletonRows count={3} />
  {:else}
    {#if error}<p class="assets-error" role="alert">{error}</p>{/if}
    {#if manager}
      <h2>{t('Requests waiting for a vote · {n}', { n: waiting.length })}</h2>
      {#if waiting.length}
        <RequestRows requests={waiting} {names} {voteHref} />
      {:else}
        <p class="assets-soft">{t('No requests are waiting for a vote.')}</p>
      {/if}
      {#if lent.length}
        <h2>{t('Lent out · {n}', { n: lent.length })}</h2>
        <RequestRows
          requests={lent}
          {names}
          {voteHref}
          onLoan={project.amMember ? (r) => (loan = r) : undefined}
        />
      {/if}

      <h2>{t('Inventory · {n}', { n: assets.length })}</h2>
      {#if assets.length > 6}
        <input
          class="hb-select"
          type="search"
          aria-label={t('Search the inventory')}
          placeholder={t('Search {n} items', { n: assets.length })}
          bind:value={query}
        />
      {/if}
      {#if shown.length}
        <AssetRows assets={shown} />
      {:else}
        <p class="assets-soft">
          {t(
            'Nothing recorded yet. A gift is received by a member and voted in; funds buy the rest.',
          )}
        </p>
      {/if}
    {:else}
      {#if project.governance === 'organizer_controlled' && !project.amOrganizer}
        <p class="assets-soft small">
          {t('The organizers borrow from the commons for this event.')}
        </p>
      {:else if project.amMember}
        <div class="as-actions">
          <button class="assets-cta" type="button" onclick={() => (sheet = 'request')}
            >{t('Borrow from the commons')}</button
          >
          <button class="assets-cta alt" type="button" onclick={() => (sheet = 'fund')}
            >{t('Start a fund')}</button
          >
        </div>
        <p class="assets-soft small">
          {t('Look for what the network already has first. Requests open in Take part.')}
        </p>
      {/if}
      <h2>{t('With us · {n}', { n: withUs.length })}</h2>
      {#if withUs.length}
        <RequestRows
          requests={withUs}
          {names}
          {voteHref}
          onLoan={project.amMember ? (r) => (loan = r) : undefined}
        />
      {:else}
        <p class="assets-soft">
          {t('Nothing borrowed yet. Look for what the network already has before buying.')}
        </p>
      {/if}
      {#if waiting.length}
        <h2>{t('Requests · {n}', { n: waiting.length })}</h2>
        <RequestRows requests={waiting} {names} {voteHref} />
      {/if}
    {/if}

    <h2>{t('Funds · {n}', { n: live.length })}</h2>
    {#if live.length}
      <FundRows
        funds={live}
        recordable={buyFor}
        onRecord={(f) => (paying = f)}
        onDonate={(f) => (donating = f)}
      />
    {:else}
      <p class="assets-soft">
        {manager
          ? t('No funds under way. Each fund ends with a new commons item kept here.')
          : t('No funds under way.')}
      </p>
    {/if}
    {#if manager && project.amMember}
      <h2>{t('Add')}</h2>
      <p class="assets-soft">
        {t(
          'A gift: a member receives it, adds a photo, and members vote that it’s here. Running costs (rent, insurance, repairs) are funds raised against a quote.',
        )}
      </p>
      <div class="as-actions">
        <button class="assets-cta" type="button" onclick={() => (sheet = 'gift')}
          >{t('Record a gift')}</button
        >
        <button class="assets-cta alt" type="button" onclick={() => (sheet = 'fund')}
          >{t('Start a fund')}</button
        >
      </div>
    {/if}
    <p class="assets-soft small">
      <a class="assets-link" href={resolve('/assets')}
        >{t('Holding bodies and the network’s commons')}</a
      >
    </p>
  {/if}
</section>

{#if !manager}
  <RequestAssetSheet
    open={sheet === 'request'}
    space={project.id}
    spaceSeed={project.networkSeed}
    approvers={project.governance === 'organizer_controlled' ? 'organizers' : 'members'}
    hidden={isPrivateSeed(project.id)}
    spaceTitle={charter.title}
    onClose={close}
    onDone={requested}
  />
{:else}
  <RecordGiftSheet open={sheet === 'gift'} space={project.id} onClose={close} onDone={done} />
{/if}
<StartFundSheet
  open={sheet === 'fund'}
  space={project.id}
  spaceTitle={charter.title}
  isManager={manager}
  prefill={fundFor}
  onClose={close}
  onDone={done}
/>
<RecordPaymentSheet
  fund={paying}
  space={project.id}
  onClose={() => (paying = null)}
  onDone={done}
/>
<DonateSheet fund={donating} body={payee} onOpen={openPayment} onClose={() => (donating = null)} />
<HandOverSheet
  request={loan}
  name={loan ? (names.get(loan.asset) ?? (loan.assetName || t('a commons item'))) : ''}
  space={project.id}
  side={manager ? 'manager' : 'borrower'}
  onClose={() => (loan = null)}
  onDone={done}
/>
