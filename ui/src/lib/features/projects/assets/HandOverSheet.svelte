<script lang="ts">
  import Loading from '#lib/components/loading/Loading.svelte';
  import { t } from '#lib/i18n/index.ts';
  import { untrack } from 'svelte';
  import HandOverTimeline from '#lib/components/assets/HandOverTimeline.svelte';
  import OverlaySheet from '#lib/components/overlay/OverlaySheet.svelte';
  import { toCover } from '#lib/components/people/avatar.ts';
  import type { AssetRequestItem } from '#lib/domain/assets.ts';
  import { shortDate } from '#lib/domain/botReview.ts';
  import { nextFor, timeline, type HandOverSide } from '#lib/domain/handOver.ts';
  import { WRITE_OFF_AFTER_DAYS } from '#lib/domain/loans.ts';
  import { signHandOver, writeOffLoan } from '#lib/services/assetWrites.ts';
  import { signReceivedForMe } from '#lib/services/borrow.ts';
  import { explain } from '#lib/services/errors.ts';
  import { namesFor } from '#lib/services/names.ts';
  import { putScopeImage, scopeImageUrl } from '#lib/services/scopeImages.ts';

  import '#lib/components/styles/ux/assetsheet.css';

  /**
   * A request's hand-over (approved mockup "Handover", 3 Dec; ADR 0136, 0138): the steps so far,
   * then this side's next one. The group that keeps it signs sent and back; the borrowing side
   * signs received. Each goes to that side's members' vote. From 30 days overdue the manager
   * may instead propose writing the loan off.
   */
  interface Props {
    request: AssetRequestItem | null;
    name: string;
    /** The viewer's space: the manager, or the borrowing project. */
    space: string;
    /** `me`: borrowed for yourself, so you sign it in the manager, with no vote. `none`: you
     * only read it. */
    side: 'manager' | 'borrower' | 'me' | 'none';
    onClose: () => void;
    onDone: () => void;
  }

  let { request, name, space, side, onClose, onDone }: Props = $props();

  let note = $state('');
  let photo = $state<File | null>(null);
  let agreed = $state(false);
  let busy = $state(false);
  let error = $state<string>();
  let names = $state<Record<string, string>>({});
  let photos = $state<Record<string, string>>({});

  $effect(() => {
    const steps = request?.steps ?? [];
    const signers = steps.map((s) => s.signer);
    untrack(() => void namesFor(signers, (agent, name) => (names[agent] = name)));
    for (const p of steps.flatMap((s) => s.photos))
      scopeImageUrl(p).then((url) => url && (photos = { ...photos, [p]: url }));
  });

  const rows = $derived(request ? timeline(request) : []);
  const next = $derived<HandOverSide | null>(
    request && side !== 'none' ? nextFor(request, side === 'me' ? 'borrower' : side) : null,
  );
  const late = $derived(
    side === 'manager' && !!request && request.daysOverdue >= WRITE_OFF_AFTER_DAYS && !!next,
  );
  const ready = $derived(next !== 'Received' || agreed);
  const LABEL: Record<HandOverSide, string> = {
    Sent: t('Sign: sent'),
    Received: t('Sign: received'),
    Returned: t('Sign: it’s back'),
  };

  async function act(what: HandOverSide | 'write-off'): Promise<void> {
    if (!request || busy) return;
    busy = true;
    error = undefined;
    try {
      if (what === 'write-off') await writeOffLoan(space, request.id, note);
      else {
        const shots = photo ? [await putScopeImage(await toCover(photo))] : [];
        if (side === 'me') await signReceivedForMe(space, request.id, note, shots);
        else await signHandOver(space, request.id, what, note, shots);
      }
      note = '';
      photo = null;
      agreed = false;
      onDone();
    } catch (e) {
      error = explain(e);
    } finally {
      busy = false;
    }
  }
</script>

{#snippet actions()}
  <div class="sheet-actions">
    {#if late}
      <button
        class="sheet-cancel"
        type="button"
        disabled={busy || !note.trim()}
        onclick={() => act('write-off')}>{t('Write it off')}</button
      >
    {/if}
    {#if next}
      <button
        class="sheet-submit"
        type="button"
        disabled={busy || !ready}
        onclick={() => next && act(next)}>{t(LABEL[next])}</button
      >
    {/if}
  </div>
{/snippet}

<OverlaySheet
  open={!!request}
  title={t('Hand-over: {name}', { name })}
  rootClass="assets-sheet"
  footer={next ? actions : undefined}
  {onClose}
>
  {#if request}
    <p class="as-sheet-lead">
      {request.forSpace ? t('For {space}', { space: t(request.forSpace) }) : t('For a person')} ·
      {request.useUp ? t('used up') : t('lend')}{request.count > 1 ? ` ×${request.count}` : ''} ·
      {shortDate(request.from)}{request.until
        ? ` – ${t('back by {date}', { date: shortDate(request.until) })}`
        : ''}{request.state === 'overdue'
        ? ` · ${t('{n} days late', { n: request.daysOverdue })}`
        : ''}
    </p>
    {#if request.steps.every((s) => s.signer in names)}<HandOverTimeline {rows} {names} {photos} />
    {:else}<Loading />{/if}
    {#if next}
      <div class="ho-sign">
        <b
          >{t(
            next === 'Received'
              ? 'Sign that you received it'
              : next === 'Sent'
                ? 'Sign that it went out'
                : 'Sign that it’s back',
          )}</b
        >
        <label class="as-field">
          <span>{t('Photo')}</span>
          <input
            type="file"
            accept="image/*"
            onchange={(e) => (photo = e.currentTarget.files?.[0] ?? null)}
          />
        </label>
        <label class="as-field"
          ><span
            >{late
              ? t('Note, or why it’s written off')
              : t('Note: condition, who took it (optional)')}</span
          ><input bind:value={note} maxlength="500" /></label
        >
        {#if next === 'Received'}
          <label class="as-check">
            <input type="checkbox" bind:checked={agreed} />
            <span>{t('It arrived, in the condition shown when it was sent.')}</span>
          </label>
        {/if}
      </div>
    {/if}
    <p class="as-sheet-small">
      {late
        ? t(
            'It’s {n} days late. Members can vote it written off: the flag clears and nobody is penalised.',
            { n: request.daysOverdue },
          )
        : t(
            'Damage or loss is recorded and both sides vote on what happened. Nothing else happens to anyone.',
          )}
    </p>
  {/if}
  {#if error}<p class="as-sheet-error" role="alert">{error}</p>{/if}
</OverlaySheet>
