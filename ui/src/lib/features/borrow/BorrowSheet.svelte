<script lang="ts">
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { t } from '#lib/i18n/index.ts';
  import GettingChoice from '#lib/components/assets/GettingChoice.svelte';
  import OverdueWarning from '#lib/components/assets/OverdueWarning.svelte';
  import OverlaySheet from '#lib/components/overlay/OverlaySheet.svelte';
  import { clashes, dayOf, dayStart, fromDay } from '#lib/domain/assetRequestForm.ts';
  import { kindOfThing } from '#lib/domain/assetTable.ts';
  import type { AssetItem, AssetRequestItem, Getting } from '#lib/domain/assets.ts';
  import type { LoanItem } from '#lib/domain/loans.ts';
  import { lastSessionEnd } from '#lib/services/activities.ts';
  import { myFlags, requestAsset } from '#lib/services/assetRequests.ts';
  import { assetRequests } from '#lib/services/assets.ts';
  import { borrowForMe, type Borrower } from '#lib/services/borrow.ts';
  import { explain } from '#lib/services/errors.ts';

  import BorrowDates from './BorrowDates.svelte';
  import BorrowFind from './BorrowFind.svelte';
  import BorrowWho from './BorrowWho.svelte';

  import '#lib/components/styles/ux/assetsheet.css';
  import '#lib/components/styles/ux/things.css';

  /**
   * The one form for borrowing (owner, 23 and 26 Dec 2026): an item you tapped, for yourself, when
   * only the group that keeps it votes, or for a project or event you're in, when both do (ADR
   * 0136, 0138 §7). Opened from a project, it finds the item first, and can ask for several.
   */
  interface Props {
    /** The item you tapped, and the project that keeps it. */
    thing?: AssetItem;
    manager?: string;
    /** Opened from this project or event, so it is for that one. */
    space?: Borrower;
    /** Asked with a fund for the delivery: what, and who keeps it. */
    onFund?: (what: string, keeper: string) => void;
    onClose: () => void;
  }
  let { thing, manager, space: asker, onFund, onClose }: Props = $props();

  // The sheet is made anew each time it opens, so reading what opened it once is intended.
  /* svelte-ignore state_referenced_locally */
  const [item, group, home] = [thing, manager ?? null, asker ?? null];
  // Food and materials aren't usually brought back; tools and spaces always are, so of a tapped
  // item only supplies are asked about.
  const supplies = !!item && kindOfThing(item.category) === 'materials';
  let who = $state<'me' | 'project'>(home ? 'project' : 'me');
  let space = $state.raw<Borrower | null>(home);
  let keeper = $state<string | null>(group);
  let picked = $state<Record<string, number>>(item ? { [item.id]: 1 } : {});
  let things = $state.raw<AssetItem[]>(item ? [item] : []);
  let none = $state(false);
  let kind = $state<'lend' | 'use'>(supplies ? 'use' : 'lend');
  let from = $state(dayStart(1));
  let until = $state(dayStart(8));
  const COLLECT: Getting = 'Collect'; // i18n-ignore
  let getting = $state<Getting>(COLLECT);
  let note = $state('');
  let waiver = $state(false);
  let theirs = $state.raw<AssetRequestItem[]>([]);
  let flags = $state.raw<LoanItem[]>([]);
  let eventEnd = $state<string | null>(null);
  let busy = $state(false);
  let asked = $state(false);
  let error = $state<string>();
  const failed = (e: unknown) => (error = explain(e));

  $effect(() => {
    const id = keeper;
    theirs = [];
    if (!id) return;
    assetRequests(id).then(
      (r) => id === keeper && (theirs = r),
      () => undefined,
    );
  });
  // Your overdue loans, or the project's: shown before you ask, never a block.
  $effect(() => {
    const at = space;
    const where = at?.id ?? group;
    flags = [];
    if (!where) return;
    myFlags(where, at?.seed ?? null).then(
      (f) => at === space && (flags = f),
      () => undefined,
    );
  });
  // A private event's loans are due when it ends (ADR 0138 §6).
  $effect(() => {
    const at = space;
    eventEnd = null;
    if (!at?.hidden) return;
    void lastSessionEnd(at.id).then((ms) => {
      if (at !== space || !ms) return;
      until = eventEnd = dayOf(ms);
    });
  });

  const chosen = $derived(Object.entries(picked).filter(([, n]) => item || n > 0));
  const first = $derived(things.find((a) => a.id === chosen[0]?.[0])?.name ?? t('a commons item'));
  const span = $derived({ from: fromDay(from), until: kind === 'lend' ? fromDay(until) : null });
  const competing = $derived(
    clashes(
      theirs,
      chosen.map(([id]) => id),
      span.from,
      span.until,
    ),
  );
  const most = $derived(!item || item.counting === 'booked' ? 1 : item.count);
  const count = $derived(item ? (picked[item.id] ?? 0) : 1);
  const missing = $derived(
    who === 'project' && !space
      ? t('Choose the project or event it’s for.')
      : !keeper || !chosen.length
        ? t('Pick what you need first.')
        : !(count >= 1 && count <= most)
          ? t('There are {n} in all.', { n: most })
          : kind === 'lend' && (span.until ?? 0) < span.from
            ? t('The return date must come after the start.')
            : !waiver
              ? t('Tick the borrowing waiver to send it.')
              : '',
  );

  async function submit(): Promise<void> {
    if (missing || busy || !keeper) return;
    busy = true;
    error = undefined;
    // A loan for one day is due back at that day's end.
    const back = span.until === span.from ? span.from + 86_399_000 : span.until;
    try {
      for (const [asset, n] of chosen) {
        const r = {
          manager: keeper,
          asset,
          count: n,
          useUp: kind === 'use',
          from: span.from,
          until: back,
          note,
          getting,
        };
        if (space)
          await requestAsset({
            ...r,
            space: space.id,
            spaceSeed: space.seed,
            spaceName: space.title,
          });
        else await borrowForMe(r);
      }
      window.dispatchEvent(new CustomEvent('sp:borrowed'));
      // The project raises the money for its delivery next (LAUNCH A3).
      if (onFund && getting === 'Fund') {
        onFund(first, keeper);
        onClose();
      } else asked = true;
    } catch (e) {
      failed(e);
    } finally {
      busy = false;
    }
  }

  function toMine(): void {
    onClose();
    void goto(`${resolve('/assets')}?tab=mine`);
  }
</script>

{#snippet actions()}
  <div class="sheet-actions">
    {#if asked}
      <button class="sheet-submit" type="button" onclick={toMine}>{t('See it in Mine')}</button>
    {:else}
      <button class="sheet-submit" type="button" disabled={!!missing || busy} onclick={submit}
        >{busy
          ? t('Working...')
          : chosen.length > 1
            ? t('Request {n} items', { n: chosen.length })
            : t('Request it')}</button
      >
    {/if}
  </div>
{/snippet}

<OverlaySheet
  open
  title={asked
    ? chosen.length > 1
      ? t('Asked for {n} items', { n: chosen.length })
      : t('Asked for {name}', { name: first })
    : item
      ? t('Borrow {name}', { name: item.name })
      : t('Borrow from the commons')}
  labelledById="borrow-sheet-title"
  rootClass="assets-sheet"
  footer={none ? undefined : actions}
  {onClose}
>
  {#if asked}
    <p class="as-sheet-lead">
      {space && !space.organizers
        ? t('Members of {title} and the group that keeps it vote now. You’ll find it under Mine.', {
            title: space.title,
          })
        : t('The group that keeps it votes now. You’ll find it under Mine.')}
    </p>
  {:else}
    {#if !home}<BorrowWho bind:who onSpace={(b) => (space = b)} onError={failed} />{/if}
    {#if space}
      <p class="as-sheet-lead">
        {space.organizers
          ? t('For {title}. As an organizer you approve it here; the group that keeps it votes.', {
              title: space.title,
            })
          : t('For {title}. Your members and the group that keeps it both vote.', {
              title: space.title,
            })}
      </p>
    {/if}
    {#if space?.hidden}
      <p class="as-sheet-custodian">
        <b>{t('You’ll be the custodian.')}</b>
        {t(
          'Your name goes on the request and you answer for it until it’s back. The lending group sees only “A private event”.',
        )}
      </p>
    {/if}
    <OverdueWarning {flags} />

    {#if !item}
      <BorrowFind
        bind:manager={keeper}
        bind:picked
        bind:things
        onNone={() => (none = true)}
        onError={failed}
      />
    {/if}
    {#if none}
      <p class="as-sheet-note">
        {t('No commons management project is open yet: an approved holding body opens one.')}
      </p>
    {:else}
      {#if item && most > 1}
        <label class="as-field">
          <span>{item.unit ? `${t('How many')} (${item.unit})` : t('How many')}</span>
          <input
            type="number"
            inputmode="numeric"
            min="1"
            max={most}
            bind:value={picked[item.id]}
          />
        </label>
      {/if}
      <BorrowDates asks={supplies || !item} due={eventEnd} bind:kind bind:from bind:until />
      {#if item?.counting !== 'booked'}
        <GettingChoice value={getting} funds={!!onFund} onChange={(v) => (getting = v)} />
      {/if}
      <label class="as-field">
        <span>{t('What it’s for (optional)')}</span>
        <input bind:value={note} maxlength="280" />
      </label>
      <label class="as-check">
        <input type="checkbox" bind:checked={waiver} />
        <span
          >{space
            ? t(
                'We accept the borrowing waiver: we use them at our own risk, look after them and report any damage.',
              )
            : t(
                'I accept the borrowing waiver: I use it at my own risk, look after it and report any damage.',
              )}</span
        >
      </label>
      {#if missing}<p class="as-sheet-small as-missing">{missing}</p>{/if}
      {#if competing > 0}
        <p class="as-sheet-note">
          {t(
            'Someone else has asked for this for overlapping dates. Both requests go to a vote; the first to pass gets it.',
          )}
        </p>
      {/if}
    {/if}
  {/if}
  {#if error}<p class="as-sheet-error" role="alert">{error}</p>{/if}
</OverlaySheet>
