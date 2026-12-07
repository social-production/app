<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import OverlaySheet from '#lib/components/overlay/OverlaySheet.svelte';
  import { shortDate } from '#lib/domain/botReview.ts';
  import type { AssetRequestItem } from '#lib/domain/assets.ts';
  import { LOAN_STATES, WRITE_OFF_AFTER_DAYS } from '#lib/domain/loans.ts';
  import { signHandOver, writeOffLoan } from '#lib/services/assetWrites.ts';
  import { explain } from '#lib/services/errors.ts';

  import '#lib/components/styles/ux/assetsheet.css';

  /**
   * A lend's next step for its manager (ADR 0138): sign that it was handed over, that it came
   * back, or, from 30 days overdue, propose writing it off. Each goes to the members' vote.
   */
  interface Props {
    request: AssetRequestItem | null;
    name: string;
    /** The asset management project. */
    manager: string;
    onClose: () => void;
    onDone: () => void;
  }

  let { request, name, manager, onClose, onDone }: Props = $props();

  let note = $state('');
  let busy = $state(false);
  let error = $state<string>();

  const step = $derived.by(() => {
    if (!request) return null;
    if (request.state === 'booked' && !request.sent) return 'send';
    if (request.state === 'out' || request.state === 'overdue') {
      if (request.daysOverdue >= WRITE_OFF_AFTER_DAYS && !request.returned) return 'either';
      return request.returned ? null : 'back';
    }
    return null;
  });

  async function act(what: 'Sent' | 'Returned' | 'write-off'): Promise<void> {
    if (!request || busy) return;
    busy = true;
    error = undefined;
    try {
      if (what === 'write-off') await writeOffLoan(manager, request.id, note);
      else await signHandOver(manager, request.id, what, note);
      note = '';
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
    {#if step === 'either'}
      <button
        class="sheet-cancel"
        type="button"
        disabled={busy || !note.trim()}
        onclick={() => act('write-off')}>{t('Write it off')}</button
      >
    {/if}
    <button
      class="sheet-submit"
      type="button"
      disabled={busy}
      onclick={() => act(step === 'send' ? 'Sent' : 'Returned')}
      >{step === 'send' ? t('We handed it over') : t('It came back')}</button
    >
  </div>
{/snippet}

<OverlaySheet
  open={!!request}
  title={t('Loan')}
  rootClass="assets-sheet"
  footer={step ? actions : undefined}
  {onClose}
>
  {#if request}
    <p class="as-sheet-lead">
      <b>{name}{request.count > 1 ? ` ×${request.count}` : ''}</b>
      {request.forSpace ? t('for {space}', { space: request.forSpace }) : t('for a person')} ·
      {shortDate(request.from)}{request.until ? `–${shortDate(request.until)}` : ''}
    </p>
    <p class="as-field-line">
      {t(LOAN_STATES[request.state ?? ''] ?? 'Agreed')}{request.state === 'overdue'
        ? ` · ${t('{n} days late', { n: request.daysOverdue })}`
        : ''}
    </p>
    {#if step}
      <label class="as-field"
        ><span
          >{step === 'either'
            ? t('Note, or why it’s written off')
            : t('Note: condition, who took it (optional)')}</span
        ><input bind:value={note} maxlength="500" /></label
      >
      <p class="as-sheet-small">
        {step === 'send'
          ? t('Members vote that it went out. The loan is out until it comes back.')
          : step === 'either'
            ? t(
                'It’s {n} days late. Members can vote it written off: the flag clears and nobody is penalised.',
                { n: request.daysOverdue },
              )
            : t('Members vote that it’s back. Only this project signs a return.')}
      </p>
    {:else}
      <p class="as-sheet-note">
        {request.state === 'returned' || request.state === 'written_off'
          ? t('This loan is closed.')
          : t('A vote on its hand-over is under way.')}
      </p>
    {/if}
  {/if}
  {#if error}<p class="as-sheet-error" role="alert">{error}</p>{/if}
</OverlaySheet>
