<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { resolve } from '$app/paths';
  import { parseJurisdictions } from '#lib/domain/holding.ts';
  import type { HoldingGuide } from '#lib/domain/holdingGuides.ts';
  import { explain } from '#lib/services/errors.ts';
  import { applyHoldingBody } from '#lib/services/holding.ts';
  import PayOptionsFields from '#lib/components/assets/PayOptionsFields.svelte';
  import { formatPay, payProblem, type PayOptions } from '#lib/domain/payOptions.ts';

  /** The holding body application (approved mockup): the applicant signs agreement v1 and
   * becomes its founder and first purchaser; the whole network then votes. */
  interface Props {
    example: HoldingGuide['example'];
  }

  let { example }: Props = $props();

  let legalName = $state('');
  let form = $state('');
  let registration = $state('');
  let where = $state('');
  let constitution = $state('');
  let pay = $state<PayOptions>({});
  let signed = $state(false);
  let busy = $state(false);
  let error = $state<string>();

  const places = $derived(parseJurisdictions(where));
  const ready = $derived(
    signed &&
      !payProblem(pay) &&
      !!legalName.trim() &&
      !!form.trim() &&
      !!registration.trim() &&
      places.length > 0,
  );

  async function submit(e: SubmitEvent): Promise<void> {
    e.preventDefault();
    if (!ready || busy) return;
    busy = true;
    error = undefined;
    try {
      const id = await applyHoldingBody({
        legalName,
        form,
        registration,
        jurisdictions: places,
        constitution: constitution || null,
        pay: formatPay(pay),
      });
      location.assign(resolve('/assets/bodies/[id]', { id }));
    } catch (err) {
      error = explain(err);
      busy = false;
    }
  }
</script>

<form class="hb-form" onsubmit={submit}>
  <label>
    <span>{t('Legal name')}</span>
    <input bind:value={legalName} placeholder={example.name} required />
  </label>
  <label>
    <span>{t('Legal form')}</span>
    <input bind:value={form} placeholder={example.form} required />
  </label>
  <label>
    <span>{t('Registration number')}</span>
    <input bind:value={registration} placeholder={example.reg} required />
  </label>
  <label>
    <span>{t('Where it may hold the commons')}</span>
    <input bind:value={where} placeholder={example.where} required />
    <small
      >{t(
        'Country or region codes, comma separated: "AU" for all of Australia, "AU-VIC" for Victoria.',
      )}
      {#if places.length}<b>{places.join(', ')}</b>{/if}</small
    >
  </label>
  <label>
    <span>{t('Constitution (link)')}</span>
    <input bind:value={constitution} type="url" placeholder="https://" />
  </label>
  <PayOptionsFields bind:options={pay} />
  <p class="assets-soft small">
    {t(
      'All optional. Shown once the network approves the body. You and any purchaser can change them later on its page.',
    )}
  </p>
  <p class="assets-soft small">
    {t(
      'You become its founder and first purchaser: shown publicly on its page, and told when a fund is full and the item needs buying.',
    )}
  </p>
  <label class="hb-sign">
    <input type="checkbox" bind:checked={signed} />
    <span
      >{t(
        'On behalf of this body, I sign holding agreement v1 and confirm its clauses are in our constitution.',
      )}</span
    >
  </label>
  {#if error}<p class="assets-error" role="alert">{error}</p>{/if}
  <button class="assets-cta" type="submit" disabled={!ready || busy}
    >{t('Send for a network vote')}</button
  >
</form>
