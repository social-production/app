<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import BackButton from '#lib/components/BackButton.svelte';
  import {
    AGREEMENT_CLAUSES,
    HOLDING_GUIDES,
    countryCode,
    guideFor,
  } from '#lib/domain/holdingGuides.ts';
  import { myAgent } from '#lib/services/people.ts';
  import { readDefaultLocation } from '#lib/stores/defaultLocation.svelte.ts';

  import HoldingApplyForm from './HoldingApplyForm.svelte';

  import '#lib/components/styles/ux/assets.css';

  /**
   * Set up a holding body (approved mockup "Guide", 3 Dec): steps for the person's country (from
   * their saved home place; the United States when there's no guide), the holding agreement,
   * and the application, which goes to a network vote.
   */
  let picked = $state<string | null>(null);
  let home = $state<string | null>(null);

  $effect(() => {
    myAgent().then(
      (me) => (home = countryCode(readDefaultLocation(me)?.place.country)),
      () => undefined,
    );
  });

  const found = $derived(guideFor(picked ?? home));
  const guide = $derived(found.guide);
  const note = $derived(
    picked
      ? ''
      : found.known
        ? t('Showing {country}, from where you are.', { country: t(guide.name) })
        : t('No guide for your country yet, so this shows the United States.'),
  );
</script>

<section class="assets-page hb-guide">
  <BackButton />
  <header class="assets-head">
    <h1>{t('Set up a holding body')}</h1>
    <p>
      {t(
        'A non-profit that legally holds things for the network. It never sells them, and it doesn’t decide how they’re used. The people who use this app organise that together, and anyone can join in.',
      )}
    </p>
  </header>

  {#if note}<p class="assets-soft">{note}</p>{/if}
  <select
    class="hb-select"
    aria-label={t('Country')}
    value={guide.code}
    onchange={(e) => (picked = e.currentTarget.value)}
  >
    {#each HOLDING_GUIDES as g (g.code)}
      <option value={g.code}>{t(g.name)}</option>
    {/each}
  </select>

  <h2>{t('Steps in {country}', { country: t(guide.name) })}</h2>
  <ol class="hb-steps">
    {#each guide.steps as step (step.title)}
      <li><b>{t(step.title)}</b><span>{t(step.text)}</span></li>
    {/each}
  </ol>
  <p class="assets-soft small">
    {t('General guidance, not legal advice. Have a lawyer check your constitution.')}
  </p>

  <h2>{t('The holding agreement, v1')}</h2>
  <ol class="hb-clauses">
    {#each AGREEMENT_CLAUSES as clause (clause)}
      <li>{t(clause)}</li>
    {/each}
  </ol>

  <h2>{t('Apply')}</h2>
  {#key guide.code}
    <HoldingApplyForm example={guide.example} />
  {/key}
</section>
