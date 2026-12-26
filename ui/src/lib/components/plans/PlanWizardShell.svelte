<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import type { Snippet } from 'svelte';

  import { beforeNavigate } from '$app/navigation';

  import { aboveKeyboard } from '#lib/components/actions/aboveKeyboard.ts';
  import { fitText } from '#lib/components/actions/fitText.ts';
  import { LeaveGuard } from '#lib/components/actions/leaveGuard.svelte.ts';
  import { portal } from '#lib/components/actions/portal.ts';
  import LeaveDialog from '#lib/components/overlay/LeaveDialog.svelte';
  import StepButtons from '#lib/components/overlay/StepButtons.svelte';

  import '#lib/components/styles/wizard.css';

  /** web's PlanWizardShell: a step-by-step dialog, full screen on phones, in the create flows'
   * look (Owner Notes Mockups §4): the ×, step bars, and Back and Next (ADR 0192). Leaving with
   * something typed on any step asks first. */
  interface Props {
    open: boolean;
    title: string;
    stepIndex: number;
    stepCount: number;
    nextLabel: string;
    canGoBack: boolean;
    canGoNext: boolean;
    onClose: () => void;
    onBack: () => void;
    onNext: () => void;
    children: Snippet;
  }

  let {
    open,
    title,
    stepIndex,
    stepCount,
    nextLabel,
    canGoBack,
    canGoNext,
    onClose,
    onBack,
    onNext,
    children,
  }: Props = $props();

  let compact = $state(false);
  let body = $state<HTMLDivElement>();

  $effect(() => {
    const media = window.matchMedia('(max-width: 760px)');
    const sync = (): void => {
      compact = media.matches;
    };
    sync();
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  });

  // Each step opens at its top.
  $effect(() => {
    void stepIndex;
    body?.scrollTo({ top: 0, behavior: 'instant' });
  });

  const guard = new LeaveGuard(() => true);
  const leave = (): void => guard.leave(onClose);

  function keydown(event: KeyboardEvent): void {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    leave();
  }

  // The phone's own back button would lose what was typed.
  beforeNavigate((navigation) => {
    if (!open || navigation.type !== 'popstate' || !guard.typed) return;
    navigation.cancel();
    leave();
  });
</script>

{#if open}
  <div
    class="wizard-backdrop"
    class:compact
    role="presentation"
    use:portal
    onclick={(e) => e.target === e.currentTarget && leave()}
    onkeydown={keydown}
    {@attach guard.watch}
    {@attach aboveKeyboard}
  >
    <div class="wizard-shell" class:compact role="dialog" aria-modal="true" aria-label={title}>
      <!-- The create flows' top bar (Owner Notes Mockups §4): a plain × on the left, the title
           centred with its step under it, then one short bar per step. -->
      <header class="wizard-header wizard-topbar" class:compact>
        <button aria-label={t('Close')} class="wizard-x" type="button" onclick={leave}>×</button>
        <div class="wizard-heading">
          <span class="wizard-title" use:fitText={{ min: 11, text: title }}>{title}</span>
          {#if stepCount > 1}
            <span class="wizard-step-count"
              >{t('Step {n} of {total}', { n: stepIndex + 1, total: stepCount })}</span
            >
          {/if}
        </div>
        {#if stepCount > 1}
          <div class="wizard-step-bars" aria-hidden="true">
            {#each Array.from({ length: stepCount }, (_, i) => i) as i (i)}<i
                class:on={i <= stepIndex}
              ></i>{/each}
          </div>
        {/if}
      </header>

      <div class="wizard-body" bind:this={body}>{@render children()}</div>

      <footer class="wizard-footer">
        <StepButtons
          next={t(nextLabel)}
          disabled={!canGoNext}
          {onNext}
          onBack={canGoBack ? onBack : undefined}
        />
      </footer>
    </div>
  </div>
{/if}

<LeaveDialog {guard} />
