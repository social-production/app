<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import type { Snippet } from 'svelte';

  import OverlaySheet from '#lib/components/overlay/OverlaySheet.svelte';
  import StepButtons from '#lib/components/overlay/StepButtons.svelte';

  import '#lib/components/styles/create.css';

  /**
   * web's CreateFlowLayout + CreateWizard (Polish Pass mockups, 2026-11-16): the × at the top, the
   * title with "Step 1 of 4" under it over one progress line, each step's question as its
   * heading, and Back / Next at the bottom (ADR 0192). Next stays faded until the step is
   * complete; tapping it then says what is missing and goes to that field.
   */
  interface Props {
    title: string;
    description: string;
    /** `question` heads the step ("Where does it happen?"). */
    steps: { id: string; title: string; question?: string }[];
    stepIndex: number;
    /** Empty required fields on this step; Next waits and a line names them. */
    missing: string[];
    submitLabel: string;
    /** web's `submittingLabel` ("Posting..." for posts). */
    submittingLabel?: string;
    /** One-step forms (web's non-wizard CreateFlowLayout) just disable Publish. */
    canSubmit?: boolean;
    submitting: boolean;
    /** A post: one field, Post at the top right and no dock (Polish Pass mockups). */
    composer?: boolean;
    /** The composer's own short word, when it isn't "Post" (editing one saves it). */
    composerLabel?: string;
    onStep: (index: number) => void;
    onSubmit: () => void;
    onClose: () => void;
    children: Snippet;
  }

  let p: Props = $props();

  let fields = $state<HTMLDivElement>();
  // Set when someone taps a faded Next: the hint shows until the step changes.
  let tried = $state(false);

  const last = $derived(p.stepIndex === p.steps.length - 1);
  const stepped = $derived(p.steps.length > 1);
  const question = $derived(p.steps[p.stepIndex]?.question ?? '');
  const blocked = $derived(p.missing.length > 0 || p.canSubmit === false);
  // "Help request title is required." reads "help request title" in the hint.
  const hint = $derived(
    p.missing
      .map((m) => m.replace(/\.$/, '').replace(/ is required$/i, ''))
      .map((m) => m.charAt(0).toLowerCase() + m.slice(1))
      .join(', '),
  );

  function advance(): void {
    if (p.submitting) return;
    if (blocked) {
      tried = true;
      const required = fields?.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
        'input[aria-required="true"], textarea[aria-required="true"]',
      );
      const empty = [...(required ?? [])].find((field) => !field.value.trim());
      empty?.focus();
      return;
    }
    if (last) p.onSubmit();
    else go(p.stepIndex + 1);
  }

  function go(index: number): void {
    tried = false;
    p.onStep(Math.max(0, Math.min(index, p.steps.length - 1)));
    document.querySelector('.overlay-sheet .overlay-body')?.scrollTo({ top: 0 });
  }
</script>

{#snippet post()}
  <button
    class="composer-submit"
    class:faded={blocked}
    type="button"
    aria-label={p.submitLabel}
    aria-disabled={blocked}
    disabled={p.submitting}
    onclick={advance}
    >{p.submitting
      ? (p.submittingLabel ?? t('Posting...'))
      : (p.composerLabel ?? t('Post [action]'))}</button
  >
{/snippet}

<OverlaySheet
  open
  title={p.title}
  labelledById="create-sheet-title"
  wide
  rootClass={p.composer ? 'create-sheet create-main composer' : 'create-sheet create-main'}
  steps
  headerActions={p.composer ? post : undefined}
  onClose={p.onClose}
>
  {#snippet subtitle()}
    {#if stepped}<p class="sheet-description step-count">
        {t('Step {n} of {total}', { n: p.stepIndex + 1, total: p.steps.length })}
      </p>{/if}
  {/snippet}
  {#snippet toolbar()}
    {#if stepped}<div class="step-line" aria-hidden="true">
        {#each p.steps.map((_, i) => i) as i (i)}<i class:on={i <= p.stepIndex}></i>{/each}
      </div>{/if}
  {/snippet}
  <div class="sheet-form">
    <div class="sheet-fields" bind:this={fields}>
      <section class="panel bare">
        <div class="body">
          <div class="wizard">
            {#if question}<h3 class="step-question">{question}</h3>
            {:else if !stepped && !p.composer && p.description}<p class="step-intro">
                {p.description}
              </p>{/if}
            <div class="step-body">{@render p.children()}</div>
            {#if tried && hint}
              <p class="missing-note" role="status">
                {t('To continue, add: {what}.', { what: hint })}
              </p>
            {/if}
          </div>
        </div>
      </section>
    </div>
  </div>
  {#snippet footer()}
    <StepButtons
      next={!last
        ? t('Next')
        : p.submitting
          ? (p.submittingLabel ?? t('Creating...'))
          : p.submitLabel}
      faded={blocked}
      disabled={p.submitting}
      onNext={advance}
      onBack={p.stepIndex > 0 ? () => go(p.stepIndex - 1) : undefined}
    />
  {/snippet}
</OverlaySheet>
