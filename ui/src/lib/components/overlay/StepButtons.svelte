<script lang="ts">
  import { t } from '#lib/i18n/index.ts';

  /**
   * One way to go back or go on (ADR 0192, drawings docs/mockups/step-buttons.html): Back on the
   * left, outlined and smaller; the main action on the right, filled. The first step has no Back.
   * `next` is "Next" while a step follows, and says what happens on the last one. Looks:
   * ux/stepbuttons.css, shared with every sheet's footer.
   */
  interface Props {
    next?: string | undefined;
    onNext?: ((event: MouseEvent) => void) | undefined;
    /** The main button sends the form around it, or the one with this id. */
    submit?: boolean;
    form?: string | undefined;
    disabled?: boolean;
    /** Not ready, but tapping says what is missing. */
    faded?: boolean;
    danger?: boolean;
    onBack?: (() => void) | undefined;
    /** Only where there is no ×, "Cancel". */
    back?: string;
    backDisabled?: boolean;
  }

  let {
    next,
    onNext,
    submit = false,
    form,
    disabled = false,
    faded = false,
    danger = false,
    onBack,
    back = t('Back'),
    backDisabled = false,
  }: Props = $props();
</script>

<div class="steps sheet-actions">
  {#if onBack}
    <button class="sheet-cancel step-back" type="button" disabled={backDisabled} onclick={onBack}
      >{back}</button
    >
  {/if}
  {#if next}
    <button
      class="sheet-submit step-next"
      class:faded
      class:danger
      type={submit || form ? 'submit' : 'button'}
      {form}
      aria-disabled={faded}
      {disabled}
      onclick={onNext}>{next}</button
    >
  {/if}
</div>
