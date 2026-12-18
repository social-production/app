<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import SegmentedChoice from '#lib/components/SegmentedChoice.svelte';
  import AssetPicker from '#lib/components/assets/AssetPicker.svelte';
  import GettingChoice from '#lib/components/assets/GettingChoice.svelte';
  import AssetSearchList from '#lib/components/assets/AssetSearchList.svelte';
  import OverlaySheet from '#lib/components/overlay/OverlaySheet.svelte';
  import type { AssetItem, AssetRequestItem, Getting } from '#lib/domain/assets.ts';
  import { clashes, dayOf, dayStart, fromDay } from '#lib/domain/assetRequestForm.ts';
  import type { LoanItem } from '#lib/domain/loans.ts';
  import {
    assetManagers,
    myFlags,
    requestAsset,
    type Manager,
  } from '#lib/services/assetRequests.ts';
  import { lastSessionEnd } from '#lib/services/activities.ts';
  import { assetRequests, inventory } from '#lib/services/assets.ts';
  import { explain } from '#lib/services/errors.ts';
  import { networkAssets, type NetworkAsset } from '#lib/services/networkAssets.ts';

  import '#lib/components/styles/ux/assetsheet.css';

  /**
   * Borrow from the commons (approved mockup "Request", 3 Dec; ADR 0136): pick an asset management
   * project, then what you need, whether it comes back and when. Your members vote on your half
   * and the managing project's members on theirs; the first request to pass for those dates wins.
   */
  interface Props {
    open: boolean;
    space: string;
    spaceTitle: string;
    /** The space's network seed: how its loans are found (ADR 0138). */
    spaceSeed: string;
    /** Who approves on this side: the members' vote, or an organizer-run event's organizers. */
    approvers?: 'members' | 'organizers';
    /** A private event: the lenders see only "A private event" and the custodian's name. */
    hidden?: boolean;
    onClose: () => void;
    /** How it gets there, and what was asked for (a funded delivery goes on to Start a fund). */
    onDone: (getting: Getting, what: string, keeper: string) => void;
  }

  let {
    open,
    space,
    spaceTitle,
    spaceSeed,
    approvers = 'members',
    hidden = false,
    onClose,
    onDone,
  }: Props = $props();

  let managers = $state<Manager[] | null>(null);
  let manager = $state<string | null>(null);
  let assets = $state<AssetItem[] | null>(null);
  let theirs = $state<AssetRequestItem[]>([]);
  let picked = $state<Record<string, number>>({});
  let kind = $state<'lend' | 'use'>('lend');
  let from = $state(dayStart(1));
  let until = $state(dayStart(8));
  let note = $state('');
  let getting = $state<Getting>('Collect');
  let waiver = $state(false);
  let busy = $state(false);
  let error = $state<string>();
  let flags = $state<LoanItem[]>([]);
  let mode = $state<'search' | 'browse'>('search');
  let everything = $state<NetworkAsset[] | null>(null);
  /** An asset chosen in search, ticked once its group's assets load. */
  let wanted: string | null = null;

  $effect(() => {
    if (!open || mode !== 'search' || everything) return;
    networkAssets().then(
      (n) => (everything = n.assets),
      () => (everything = []),
    );
  });

  function choose(a: { id: string; manager: string }): void {
    mode = 'browse';
    // Its group may already be open (the only one): tick it now, as nothing reloads.
    if (manager === a.manager && assets?.some((x) => x.id === a.id)) picked = { [a.id]: 1 };
    else [wanted, manager] = [a.id, a.manager];
  }

  $effect(() => {
    if (!open) return;
    myFlags(space, spaceSeed).then(
      (f) => (flags = f),
      () => (flags = []),
    );
  });

  $effect(() => {
    if (!open || managers) return;
    assetManagers().then(
      (m) => {
        managers = m;
        if (m.length === 1 && m[0]) manager = m[0].id;
      },
      (e: unknown) => (error = explain(e)),
    );
  });

  $effect(() => {
    const id = manager;
    picked = {};
    if (!id) return;
    [assets, theirs] = [null, []];
    const failed = (e: unknown) => (error = explain(e));
    // Each read shows as it lands: the group's requests can be slow, its assets shouldn't wait.
    assetRequests(id).then((r) => (theirs = r), failed);
    inventory(id).then((a) => {
      assets = a.filter((x) => x.status === 'held');
      if (wanted && assets.some((x) => x.id === wanted)) picked = { [wanted]: 1 };
      wanted = null;
    }, failed);
  });

  /** A private event's loans are due when it ends (ADR 0138 §6): its last session's end day. */
  let eventEnd = $state<string | null>(null);
  $effect(() => {
    if (!open || !hidden) return;
    lastSessionEnd(space).then((ms) => {
      eventEnd = ms ? dayOf(ms) : null;
      if (eventEnd) until = eventEnd;
    });
  });

  const chosen = $derived(Object.entries(picked).filter(([, n]) => n > 0));
  const span = $derived({ from: fromDay(from), until: kind === 'lend' ? fromDay(until) : null });
  const competing = $derived(clashes(theirs, Object.keys(picked), span.from, span.until));
  const ready = $derived(
    !!manager && chosen.length > 0 && waiver && (kind === 'use' || (span.until ?? 0) > span.from),
  );

  async function submit(): Promise<void> {
    if (!ready || !manager || busy) return;
    busy = true;
    error = undefined;
    try {
      for (const [asset, count] of chosen) {
        await requestAsset({
          space,
          spaceSeed,
          spaceName: spaceTitle,
          manager,
          asset,
          count,
          useUp: kind === 'use',
          from: span.from,
          until: span.until,
          note,
          getting,
        });
      }
      const first = assets?.find((a) => a.id === chosen[0]?.[0]);
      onDone(getting, first?.name ?? t('an asset'), manager);
    } catch (e) {
      error = explain(e);
    } finally {
      busy = false;
    }
  }
</script>

{#snippet actions()}
  <div class="sheet-actions">
    <button class="sheet-submit" type="button" disabled={!ready || busy} onclick={submit}
      >{chosen.length > 1 ? t('Request {n} items', { n: chosen.length }) : t('Request it')}</button
    >
  </div>
{/snippet}

<OverlaySheet
  {open}
  title={t('Borrow from the commons')}
  rootClass="assets-sheet"
  footer={managers?.length === 0 ? undefined : actions}
  {onClose}
>
  <p class="as-sheet-lead">
    {approvers === 'organizers'
      ? t('For {title}. As an organizer you approve it here; the group that keeps it votes.', {
          title: spaceTitle,
        })
      : t('For {title}. Your members and the group that keeps it both vote.', {
          title: spaceTitle,
        })}
  </p>
  {#if hidden}
    <p class="as-sheet-custodian">
      <b>{t('You’ll be the custodian.')}</b>
      {t(
        'Your name goes on the request and you answer for it until it’s back. The lending group sees only “A private event”.',
      )}
    </p>
  {/if}

  {#if flags.length}
    <div class="as-sheet-warn" role="status">
      <b>{t('Still out past its return date')}</b>
      <ul>
        {#each flags as f (f.request)}
          <li>
            {t('{name}: due back {date} ({days} days late)', {
              name: f.assetName || t('A commons item'),
              date: f.until ? new Date(f.until).toLocaleDateString() : '',
              days: f.daysOverdue,
            })}
          </li>
        {/each}
      </ul>
      <span>{t('You can still ask. The lenders will see this while they vote.')}</span>
    </div>
  {/if}

  {#if managers && managers.length === 0}
    <p class="as-sheet-note">
      {t('No commons management project is open yet: an approved holding body opens one.')}
    </p>
  {:else}
    <div class="as-field">
      <SegmentedChoice
        value={mode}
        ariaLabel={t('How to find it')}
        options={[
          { value: 'search', label: 'Search the whole commons' },
          { value: 'browse', label: 'Browse a group' },
        ]}
        onChange={(v) => (mode = v)}
      />
    </div>
    {#if mode === 'search'}
      <AssetSearchList rows={everything} onPick={choose} />
    {:else}
      <label class="as-field">
        <span>{t('Commons management project')}</span>
        <select bind:value={manager}>
          <option value={null}>{t('Choose one')}</option>
          {#each managers ?? [] as m (m.id)}
            <option value={m.id}>{m.title} · {m.body.legalName}</option>
          {/each}
        </select>
      </label>

      {#if manager}
        <AssetPicker {assets} {picked} onPick={(id, n) => (picked = { ...picked, [id]: n })} />
      {/if}
    {/if}

    <div class="as-field">
      <span>{t('Will they come back?')}</span>
      <SegmentedChoice
        value={kind}
        ariaLabel={t('Will they come back?')}
        options={[
          { value: 'lend', label: 'Lend · they return' },
          { value: 'use', label: 'Used up' },
        ]}
        onChange={(v) => (kind = v)}
      />
    </div>
    <div class="as-dates">
      <label class="as-field"><span>{t('From')}</span><input type="date" bind:value={from} /></label
      >
      {#if kind === 'lend'}
        <label class="as-field">
          <span>{t('Return by')}</span>
          <input type="date" bind:value={until} min={from} disabled={!!eventEnd} />
        </label>
        {#if eventEnd}<p class="as-sheet-note">{t('Due back when the event ends.')}</p>{/if}
      {/if}
    </div>
    <GettingChoice value={getting} onChange={(v) => (getting = v)} />
    <label class="as-field">
      <span>{t('What it’s for (optional)')}</span>
      <input bind:value={note} maxlength="280" />
    </label>
    <label class="as-check">
      <input type="checkbox" bind:checked={waiver} />
      <span
        >{t(
          'We accept the borrowing waiver: we use them at our own risk, look after them and report any damage.',
        )}</span
      >
    </label>
    {#if competing > 0}
      <p class="as-sheet-note">
        {t(
          'Someone else has asked for this for overlapping dates. Both requests go to a vote; the first to pass gets it.',
        )}
      </p>
    {/if}
  {/if}
  {#if error}<p class="as-sheet-error" role="alert">{error}</p>{/if}
</OverlaySheet>
