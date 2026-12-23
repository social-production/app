<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import FundRows from '#lib/components/assets/FundRows.svelte';
  import RequestRows from '#lib/components/assets/RequestRows.svelte';
  import ThingFilters from '#lib/components/assets/ThingFilters.svelte';
  import ThingRows from '#lib/components/assets/ThingRows.svelte';
  import ThingSheet from '#lib/components/assets/ThingSheet.svelte';
  import SkeletonRows from '#lib/components/loading/SkeletonRows.svelte';
  import { EMPTY_FILTER, matches, type AssetFilter } from '#lib/domain/assetTable.ts';
  import {
    LIVE_STAGES,
    type AssetItem,
    type AssetRequestItem,
    type FundItem,
    type Getting,
  } from '#lib/domain/assets.ts';
  import { isPrivateSeed, type Charter, type Project } from '#lib/domain/projects.ts';
  import { connection } from '#lib/stores/connection.svelte.ts';
  import { myPurchasing } from '#lib/services/assetWrites.ts';
  import { nextFor } from '#lib/domain/handOver.ts';
  import { explain } from '#lib/services/errors.ts';
  import { myAgent } from '#lib/services/people.ts';
  import { syncStripe } from '#lib/services/stripeSync.ts';

  import HandOverSheet from './HandOverSheet.svelte';
  import RecordGiftSheet from './RecordGiftSheet.svelte';
  import RecordPaymentSheet from './RecordPaymentSheet.svelte';
  import RequestAssetSheet from './RequestAssetSheet.svelte';
  import FundDonate from './FundDonate.svelte';
  import StartFundSheet from './StartFundSheet.svelte';
  import { loadAssets } from './assetsLoad.ts';

  import '#lib/components/styles/ux/assets.css';
  import '#lib/components/styles/ux/things.css';

  /**
   * A project's Assets tab (ADR 0136, approved drawing "Links and commons,
   * tidied", owner 23 Dec 2026): what to do, what needs someone, then a commons project's things
   * or what any other project has borrowed, and the funds.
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
  let filter = $state<AssetFilter>({ ...EMPTY_FILTER });
  /** The item whose details are open. */
  let opened = $state<string | null>(null);
  let sheet = $state<'request' | 'fund' | 'gift' | null>(null);
  let paying = $state<FundItem | null>(null);
  let donating = $state<FundItem | null>(null);
  let askedDonate = false;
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
    const round = reload;
    const signedIn = connection.current.status === 'connected';
    loadAssets(
      id,
      { manager, first: round === 0, signedIn },
      ([a, f, r]) => {
        if (id !== project.id || round !== reload) return;
        [assets, funds, requests, loaded, error] = [a, f, r, true, undefined];
        // An open hand-over moves on with what the page now knows.
        if (loan) loan = r.find((x) => x.id === loan?.id) ?? loan;
        // A feed card's Donate opens here on that fund (`?donate=<fund>`).
        const want = page.url.searchParams.get('donate');
        if (want && !askedDonate) donating = f.find((x) => x.id === want) ?? null;
        askedDonate = true;
      },
      (e) => ([error, loaded] = [explain(e), true]),
    );
  });

  const names = $derived(new Map(assets.map((a) => [a.id, a.name])));
  const kinds = $derived(new Map(assets.map((a) => [a.id, a.category])));
  const thing = $derived(assets.find((a) => a.id === opened));
  const organizersOnly = $derived(
    !manager && project.governance === 'organizer_controlled' && !project.amOrganizer,
  );
  const now = Date.now();
  const passed = $derived(requests.filter((r) => r.status === 'passed'));
  // What waits on someone comes first: what is overdue, then what waits for a vote.
  const overdue = $derived(passed.filter((r) => !r.useUp && r.state === 'overdue'));
  const urgent = $derived([...overdue, ...requests.filter((r) => r.status === 'open')]);
  const withUs = $derived(
    passed.filter((r) => r.won && (r.useUp || (r.until ?? 0) > now) && !overdue.includes(r)),
  );
  const lent = $derived(
    passed.filter((r) => !r.useUp && ['booked', 'out'].includes(r.state ?? '')),
  );
  const live = $derived(funds.filter((f) => LIVE_STAGES.includes(f.stage) || f.owed.length > 0));
  const shown = $derived(assets.filter((a) => matches(a, filter)));
  // Asked for from an item here (BorrowHost): show it among what waits for a vote.
  $effect(() => {
    const again = () => void reload++;
    window.addEventListener('sp:borrowed', again);
    return () => window.removeEventListener('sp:borrowed', again);
  });
  /** You borrowed it for yourself, so you sign for it, member here or not. */
  let me = $state('');
  $effect(
    () =>
      void myAgent()
        .then((a) => (me = a))
        .catch(() => undefined),
  );
  const isMine = (r: AssetRequestItem): boolean => r.forUser && r.custodian === me;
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

{#snippet head(title: string, n: number)}
  <h2 class="thing-head">{title}<small>{n}</small></h2>
{/snippet}
{#snippet loans(list: AssetRequestItem[])}
  <RequestRows
    requests={list}
    {names}
    {kinds}
    {voteHref}
    onLoan={(r) => (loan = r)}
    canLoan={(r) => project.amMember || isMine(r)}
  />
{/snippet}

<section class="assets-tab">
  {#if !loaded}
    <SkeletonRows count={3} />
  {:else if error}
    <p class="assets-error" role="alert">
      {error}
      <button class="assets-retry" type="button" onclick={() => ((loaded = false), reload++)}
        >{t('Try again')}</button
      >
    </p>
  {:else}
    {#if project.amMember && !organizersOnly}
      <div class="as-actions">
        <button
          class="assets-cta"
          type="button"
          onclick={() => (sheet = manager ? 'gift' : 'request')}
          >{manager ? t('Record a gift') : t('Borrow')}</button
        >
        <button class="assets-cta alt" type="button" onclick={() => (sheet = 'fund')}
          >{t('Start a fund')}</button
        >
      </div>
    {:else if organizersOnly}
      <p class="assets-soft small">{t('The organizers borrow from the commons for this event.')}</p>
    {/if}

    {#if urgent.length}
      {@render head(t('Needs attention'), urgent.length)}
      {@render loans(urgent)}
    {/if}
    {#if manager}
      {#if lent.length}
        {@render head(t('Lent out'), lent.length)}
        {@render loans(lent)}
      {/if}
      {@render head(t('What’s here'), assets.length)}
      {#if assets.length > 6}
        <ThingFilters things={assets} {filter} onFilter={(f) => (filter = f)} />
      {/if}
      {#if shown.length}
        <ThingRows things={shown} onOpen={(id) => (opened = id)} />
      {:else}
        <p class="assets-soft">
          {assets.length
            ? t('Nothing matches. Try another word or filter.')
            : t(
                'Nothing recorded yet. A gift is received by a member and voted in; funds buy the rest.',
              )}
        </p>
      {/if}
    {:else}
      {@render head(t('With us'), withUs.length)}
      {#if withUs.length}
        {@render loans(withUs)}
      {:else}
        <p class="assets-soft">{t('Nothing borrowed yet.')}</p>
      {/if}
    {/if}

    {@render head(t('Funds'), live.length)}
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
    <p class="assets-soft small">
      {#if project.amMember}{manager
          ? t(
              'A gift: a member receives it, adds a photo, and members vote that it’s here. Running costs (rent, insurance, repairs) are funds raised against a quote.',
            )
          : t('Look for what the network already has first. Requests open in Take part.')}<br
        />{/if}
      <a class="assets-link" href={resolve('/assets')}>{t('See everything the network holds')} ›</a>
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
<FundDonate
  fund={donating}
  space={project.id}
  title={charter.title}
  onClose={() => (donating = null)}
/>
<HandOverSheet
  request={loan}
  name={loan ? (names.get(loan.asset) ?? (loan.assetName || t('a commons item'))) : ''}
  space={project.id}
  side={loan && isMine(loan) && (!project.amMember || nextFor(loan, 'borrower'))
    ? 'me'
    : manager
      ? 'manager'
      : 'borrower'}
  onClose={() => (loan = null)}
  onDone={done}
/>
{#if thing}<ThingSheet {thing} manager={project.id} onClose={() => (opened = null)} />{/if}
