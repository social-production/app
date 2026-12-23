<script lang="ts">
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { t } from '#lib/i18n/index.ts';
  import SegmentedChoice from '#lib/components/SegmentedChoice.svelte';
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
  import { borrowForMe, myBorrowers, type Borrower } from '#lib/services/borrow.ts';
  import { explain } from '#lib/services/errors.ts';

  import '#lib/components/styles/ux/assetsheet.css';
  import '#lib/components/styles/ux/things.css';

  /**
   * Borrow the item you tapped (owner, 23 Dec 2026): for yourself, when only the group that keeps
   * it votes, or for a project or event you're in, when both do (ADR 0136, 0138 §7).
   */
  interface Props {
    thing: AssetItem;
    /** The project that keeps it. */
    manager: string;
    onClose: () => void;
  }
  let { thing, manager, onClose }: Props = $props();

  let who = $state<'me' | 'project'>('me');
  let borrowers = $state<Borrower[] | null>(null);
  let project = $state<string | null>(null);
  let count = $state(1);
  // The sheet is made anew for each item, so reading it once is intended. Food and materials
  // aren't usually brought back; tools and spaces always are, so only supplies are asked about.
  // svelte-ignore state_referenced_locally
  const supplies = kindOfThing(thing.category) === 'materials';
  let kind = $state<'lend' | 'use'>(supplies ? 'use' : 'lend');
  let from = $state(dayStart(1));
  let until = $state(dayStart(8));
  const COLLECT: Getting = 'Collect'; // i18n-ignore
  let getting = $state<Getting>(COLLECT);
  let note = $state('');
  let waiver = $state(false);
  let theirs = $state<AssetRequestItem[]>([]);
  let flags = $state<LoanItem[]>([]);
  let eventEnd = $state<string | null>(null);
  let busy = $state(false);
  let asked = $state(false);
  let error = $state<string>();

  const space = $derived(
    who === 'project' ? (borrowers?.find((b) => b.id === project) ?? null) : null,
  );

  $effect(() => {
    assetRequests(manager).then(
      (r) => (theirs = r),
      () => undefined,
    );
  });
  $effect(() => {
    if (who !== 'project' || borrowers) return;
    myBorrowers().then(
      (b) => {
        borrowers = b;
        if (b.length === 1) project = b[0]?.id ?? null;
      },
      (e: unknown) => (error = explain(e)),
    );
  });
  // Your overdue loans, or the project's: shown before you ask, never a block.
  $effect(() => {
    const at = space;
    flags = [];
    myFlags(at?.id ?? manager, at?.seed ?? null).then(
      (f) => (flags = f),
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

  const span = $derived({ from: fromDay(from), until: kind === 'lend' ? fromDay(until) : null });
  const competing = $derived(clashes(theirs, [thing.id], span.from, span.until));
  const most = $derived(thing.counting === 'booked' ? 1 : thing.count);
  const missing = $derived(
    who === 'project' && !space
      ? t('Choose the project or event it’s for.')
      : !(count >= 1 && count <= most)
        ? t('There are {n} in all.', { n: most })
        : kind === 'lend' && (span.until ?? 0) < span.from
          ? t('The return date must come after the start.')
          : !waiver
            ? t('Tick the borrowing waiver to send it.')
            : '',
  );

  async function submit(): Promise<void> {
    if (missing || busy) return;
    busy = true;
    error = undefined;
    // A loan for one day is due back at that day's end.
    const back = span.until === span.from ? span.from + 86_399_000 : span.until;
    const r = {
      manager,
      asset: thing.id,
      count,
      useUp: kind === 'use',
      from: span.from,
      until: back,
      note,
      getting,
    };
    try {
      if (space)
        await requestAsset({
          ...r,
          space: space.id,
          spaceSeed: space.seed,
          spaceName: space.title,
        });
      else await borrowForMe(r);
      asked = true;
      window.dispatchEvent(new CustomEvent('sp:borrowed'));
    } catch (e) {
      error = explain(e);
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
        >{busy ? t('Working...') : t('Request it')}</button
      >
    {/if}
  </div>
{/snippet}

<OverlaySheet
  open
  title={asked
    ? t('Asked for {name}', { name: thing.name })
    : t('Borrow {name}', { name: thing.name })}
  labelledById="borrow-sheet-title"
  rootClass="assets-sheet"
  footer={actions}
  {onClose}
>
  {#if asked}
    <p class="as-sheet-lead">
      {space
        ? t('Members of {title} and the group that keeps it vote now. You’ll find it under Mine.', {
            title: space.title,
          })
        : t('The group that keeps it votes now. You’ll find it under Mine.')}
    </p>
  {:else}
    <div class="as-field">
      <span>{t('Who is it for?')}</span>
      <SegmentedChoice
        value={who}
        ariaLabel={t('Who is it for?')}
        options={[
          { value: 'me', label: t('Just me') },
          { value: 'project', label: t('My project') },
        ]}
        onChange={(v) => (who = v)}
      />
    </div>
    {#if who === 'project'}
      {#if borrowers?.length === 0}
        <p class="as-sheet-note">{t('You’re not in a project or event that can borrow yet.')}</p>
      {:else}
        <label class="as-field">
          <span>{t('Which project or event?')}</span>
          <select bind:value={project} disabled={!borrowers}>
            <option value={null}>{borrowers ? t('Choose one') : t('Loading…')}</option>
            {#each borrowers ?? [] as b (b.id)}<option value={b.id}>{b.title}</option>{/each}
          </select>
        </label>
      {/if}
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

    {#if most > 1}
      <label class="as-field">
        <span>{thing.unit ? `${t('How many')} (${thing.unit})` : t('How many')}</span>
        <input type="number" inputmode="numeric" min="1" max={most} bind:value={count} />
      </label>
    {/if}
    {#if supplies}
      <div class="as-field">
        <span>{t('Will they come back?')}</span>
        <SegmentedChoice
          value={kind}
          ariaLabel={t('Will they come back?')}
          options={[
            { value: 'lend', label: t('Lend · they return') },
            { value: 'use', label: t('Used up') },
          ]}
          onChange={(v) => (kind = v)}
        />
      </div>
    {/if}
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
    {#if thing.counting !== 'booked'}
      <GettingChoice value={getting} funds={false} onChange={(v) => (getting = v)} />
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
  {#if error}<p class="as-sheet-error" role="alert">{error}</p>{/if}
</OverlaySheet>
