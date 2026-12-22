<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import SegmentedChoice from '#lib/components/SegmentedChoice.svelte';
  import OverlaySheet from '#lib/components/overlay/OverlaySheet.svelte';
  import { money, type FundItem } from '#lib/domain/assets.ts';
  import { parseCents } from '#lib/domain/fundForm.ts';
  import { recordPayment } from '#lib/services/assetWrites.ts';
  import { explain } from '#lib/services/errors.ts';

  import '#lib/components/styles/ux/assetsheet.css';

  /**
   * A purchaser records a payment their holding body's account shows, or a refund it paid
   * (ADR 0139: no network payment account; the bar counts only what purchasers record).
   */
  interface Props {
    fund: FundItem | null;
    space: string;
    onClose: () => void;
    onDone: () => void;
  }

  let { fund, space, onClose, onDone }: Props = $props();

  let kind = $state<'pay' | 'refund'>('pay');
  let amount = $state('');
  let donor = $state('');
  let reference = $state('');
  let owedPick = $state<string | null>(null);
  let busy = $state(false);
  let error = $state<string>();

  const owed = $derived(fund?.owed ?? []);
  const picked = $derived(owed.find((o) => o.donation === owedPick) ?? null);
  const cents = $derived(kind === 'refund' ? (picked?.amount ?? 0) : parseCents(amount));
  const ready = $derived(
    !!fund && cents > 0 && reference.trim() !== '' && (kind === 'pay' || !!picked),
  );

  async function submit(): Promise<void> {
    if (!ready || !fund || busy) return;
    busy = true;
    error = undefined;
    try {
      await recordPayment({
        space,
        fund: fund.id,
        amount: cents,
        donor: kind === 'pay' ? donor : '',
        reference,
        refundOf: kind === 'refund' ? (picked?.donation ?? null) : null,
      });
      amount = donor = reference = '';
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
    <button class="sheet-submit" type="button" disabled={!ready || busy} onclick={submit}
      >{kind === 'pay' ? t('Record the payment') : t('Record the refund')}</button
    >
  </div>
{/snippet}

<OverlaySheet
  open={!!fund}
  title={t('Record a payment')}
  rootClass="assets-sheet"
  footer={actions}
  {onClose}
>
  {#if fund}
    <p class="as-sheet-lead">
      {t('{title}: {raised} of {total}. Record each payment once your account shows it.', {
        title: fund.title,
        raised: money(fund.raised, fund.currency),
        total: money(fund.total, fund.currency),
      })}
    </p>
    {#if owed.length}
      <div class="as-field">
        <span>{t('What happened')}</span>
        <SegmentedChoice
          value={kind}
          ariaLabel={t('What happened')}
          options={[
            { value: 'pay', label: t('A payment came in') },
            { value: 'refund', label: t('We paid a refund') },
          ]}
          onChange={(v) => (kind = v)}
        />
      </div>
    {/if}
    {#if kind === 'pay'}
      <label class="as-field"
        ><span>{t('Amount ({currency})', { currency: fund.currency })}</span><input
          inputmode="decimal"
          bind:value={amount}
        /></label
      >
      <label class="as-field"
        ><span>{t('Donor’s username (empty for a private donor)')}</span><input
          bind:value={donor}
          autocomplete="off"
        /></label
      >
    {:else}
      <label class="as-field">
        <span>{t('Refund owed')}</span>
        <select bind:value={owedPick}>
          <option value={null}>{t('Choose one')}</option>
          {#each owed as o (o.donation)}
            <option value={o.donation}>{money(o.amount, fund.currency)}</option>
          {/each}
        </select>
      </label>
    {/if}
    <label class="as-field"
      ><span>{t('Reference in your account')}</span><input
        bind:value={reference}
        maxlength="120"
      /></label
    >
    <p class="as-sheet-small">
      {t(
        'The reference stops a payment being counted twice. A private donor’s name stays in your own account, not on the network.',
      )}
    </p>
  {/if}
  {#if error}<p class="as-sheet-error" role="alert">{error}</p>{/if}
</OverlaySheet>
