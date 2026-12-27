<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { LeaveGuard } from '#lib/components/actions/leaveGuard.svelte.ts';
  import LeaveDialog from '#lib/components/overlay/LeaveDialog.svelte';
  import StepButtons from '#lib/components/overlay/StepButtons.svelte';
  import { INSURANCE_MAX, type HoldingBody } from '#lib/domain/holding.ts';
  import { explain } from '#lib/services/errors.ts';
  import { setHoldingInsurance } from '#lib/services/holding.ts';

  /**
   * The body's insurance line in its Details (approved mockup "Body"; LAUNCH A4): what it is
   * insured for and how that's paid. Any purchaser changes it.
   */
  interface Props {
    body: HoldingBody;
    purchaser: boolean;
    onChanged: () => void;
  }

  let { body, purchaser, onChanged }: Props = $props();

  // No × here, so Cancel stays (ADR 0192).
  const guard = new LeaveGuard();
  let editing = $state(false);
  let draft = $state('');
  let busy = $state(false);
  let error = $state<string>();

  async function save(): Promise<void> {
    busy = true;
    error = undefined;
    try {
      await setHoldingInsurance(body.id, draft);
      editing = false;
      onChanged();
    } catch (e) {
      error = explain(e);
    } finally {
      busy = false;
    }
  }
</script>

<div {@attach guard.watch}>
  <dt>{t('Insurance')}</dt>
  <dd>
    {#if editing}
      <input
        class="hb-insurance-input"
        bind:value={draft}
        maxlength={INSURANCE_MAX}
        aria-label={t('Insurance')}
        placeholder={t('e.g. Public liability and tools, paid by a fund, renews March')}
      />
      <StepButtons
        next={t('Save')}
        disabled={busy}
        onNext={save}
        back={t('Cancel')}
        onBack={() => guard.leave(() => (editing = false))}
      />
      {#if error}<span class="assets-error" role="alert">{error}</span>{/if}
    {:else}
      {body.insurance ?? t('None recorded')}
      {#if purchaser}
        <button
          class="as-row-action"
          type="button"
          onclick={() => ((draft = body.insurance ?? ''), (editing = true))}
          >{body.insurance ? t('Change') : t('Add')}</button
        >
      {/if}
    {/if}
  </dd>
</div>

<LeaveDialog {guard} />
