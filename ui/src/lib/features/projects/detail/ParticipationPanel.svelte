<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import DetailPhaseContext from '#lib/components/governance/DetailPhaseContext.svelte';
  import PhaseStepper from '#lib/components/governance/PhaseStepper.svelte';
  import LoadingLine from '#lib/components/loading/LoadingLine.svelte';
  import PhaseWorkToolbar from '#lib/components/governance/PhaseWorkToolbar.svelte';
  import { phaseProgressLabel, phaseSummary } from '#lib/domain/phaseCopy.ts';
  import { planKindFor, planPhaseOf } from '#lib/domain/plans.ts';

  import ActivityPhase from '../phases/ActivityPhase.svelte';
  import ClosedSummary from '../phases/ClosedSummary.svelte';
  import type { DetailState } from './detailState.svelte.ts';
  import PhaseChangeSection from '../phases/PhaseChangeSection.svelte';
  import PlanPhase from '../phases/PlanPhase.svelte';
  import ValuePhase from '../phases/ValuePhase.svelte';

  /**
   * web's ProjectLifecyclePanel: the phase stepper, the selected phase's context (kicker, title,
   * summary), then its work (values in Proposal, plans, M3b; activities and roles in the
   * Activity phase, M5b) and the phase-change menu.
   */
  interface Props {
    detail: DetailState;
    /** A plan a vote link asks to open (web's `?open=vote&voteKind=plan&voteTarget=…`). */
    revealPlan?: string | null;
    onRevealDone?: (() => void) | undefined;
  }

  let { detail, revealPlan = null, onRevealDone }: Props = $props();

  let selected = $state('');
  // web's focusVoteCard: show the plan's phase, then open the plan's sheet.
  let revealed: string | null = null;
  $effect(() => {
    const plan = detail.plans?.plans.find((p) => p.id === revealPlan);
    if (!plan || revealed === plan.id) return;
    revealed = plan.id;
    selected = planPhaseOf(plan.plan.kind);
  });
  const project = $derived(detail.project);
  const shown = $derived(selected || project?.phase || 'phase-1');
  const planKind = $derived(project?.charter ? planKindFor(project.charter.mode, shown) : null);
  // web's activity phase.
  const activityPhase = $derived(shown === 'phase-5');
</script>

{#if project}
  <section class="lifecycle-shell overview-governance">
    <PhaseStepper
      steps={project.phases}
      current={project.phase}
      selected={shown}
      onSelect={(id) => (selected = id)}
    />
    <DetailPhaseContext
      position={t('Phase {n} of {total}', {
        n: project.phases.findIndex((p) => p.id === shown) + 1,
        total: project.phases.length,
      })}
      kicker={shown === project.phase
        ? ''
        : phaseProgressLabel(project.phases, project.phase, shown)}
      title={detail.phaseLabel(shown)}
      summary={t(phaseSummary(project.charter?.mode, shown, project.charter?.subtype))}
    />
    <section class="phase-panel overview-phase-work">
      {#if !detail.whole}
        <LoadingLine />
      {:else if planKind}
        <PlanPhase {detail} kind={planKind} {revealPlan} {onRevealDone} />
      {:else if activityPhase}
        <ActivityPhase {detail} current={project.phase === shown} />
      {:else if shown === 'phase-1'}
        <ValuePhase {detail} />
      {:else}
        {#if shown === 'phase-7' && project.phase === 'phase-7'}
          <ClosedSummary {detail} onActivity={() => (selected = 'phase-5')} />
        {/if}
        <!-- Each of web's phase contents carries a toolbar; it gives the Phase menu its place
             in the dock. -->
        <PhaseWorkToolbar />
      {/if}
      <PhaseChangeSection {detail} {shown} />
    </section>
  </section>
{/if}
