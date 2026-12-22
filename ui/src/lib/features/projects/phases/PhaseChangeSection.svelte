<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { tick } from 'svelte';

  import { portal } from '#lib/components/actions/portal.ts';
  import PhaseMenu, { type PhaseMenuItem } from '#lib/components/governance/PhaseMenu.svelte';
  import PhaseMoveSheet, {
    type PhaseExtra,
    type PhaseMove,
  } from '#lib/components/governance/PhaseMoveSheet.svelte';
  import { planGateMessage, signalGateMet } from '#lib/domain/phaseCopy.ts';

  import type { DetailState } from '../detail/detailState.svelte.ts';

  /**
   * web's ProjectPhaseChangeSection: the gate note and the Phase ▾ button, which opens every
   * move (advance or close, and each return) on one sheet with the reason (Plan, Phase and
   * Feedback Screens, 4).
   */
  let { detail, shown }: { detail: DetailState; shown: string } = $props();

  const project = $derived(detail.project);
  const currentVisible = $derived(shown === project?.phase);
  const phaseVoteOpen = $derived(detail.phaseVoteOpen);
  let moving = $state(false);
  const signalGatePasses = $derived(
    project?.phase !== 'phase-1' || signalGateMet(project.demand, project.opposition),
  );
  const gate = $derived(detail.plans?.gate ?? null);
  const planGate = $derived(
    gate && !detail.plans?.gateLeader
      ? planGateMessage(gate, !!detail.plans?.plans.some((p) => p.plan.kind === gate))
      : '',
  );
  const gatePasses = $derived(signalGatePasses && !planGate);
  const closing = $derived(project?.nextPhase?.id === 'phase-7');
  // web's EventPhaseChangeSection words the menu for events (ADR 0057, 0061).
  const event = $derived(project?.charter?.mode === 'event');
  const how = $derived(
    project?.governance === 'organizer_controlled'
      ? t('Organizers decide; members are notified.')
      : t('Members vote. Proposing counts as your Yes.'),
  );

  // web's embedInToolbar: the menu goes into the phase toolbar's end slot, or straight into the
  // Take part dock when this phase has no toolbar (nothing to add). A toolbar can mount after
  // this section (plans and activities load later), so the slot is looked up again whenever the
  // page changes, never only once.
  let endHost = $state<HTMLElement | null>(null);
  $effect(() => {
    void shown;
    const find = (): void => {
      const host =
        document.getElementById('phase-nav-end') ??
        document.getElementById('detail-participation-actions');
      if (host !== endHost) endHost = host;
    };
    void tick().then(find);
    const changes = new MutationObserver(find);
    changes.observe(document.body, { childList: true, subtree: true });
    return () => changes.disconnect();
  });

  function lockReason(): string {
    if (phaseVoteOpen) return t('A phase vote is already open. Vote on it in Pending votes first.');
    if (!signalGatePasses) return t('Unlocks after this project gets a Support signal.');
    return planGate;
  }

  async function file(move: PhaseMove, reason: string): Promise<void> {
    const done = move.convert
      ? await detail.proposeConvert(reason)
      : move.to
        ? await detail.proposeReturn(move.to, reason)
        : await detail.proposeNextPhase(reason);
    if (done) moving = false;
  }

  // Every move on one sheet: the move on (advance, or close from the last phase), then each
  // earlier phase it can return to.
  const moves = $derived.by((): PhaseMove[] => {
    if (!detail.canPropose || !project) return [];
    const moves: PhaseMove[] = [];
    const next = project.nextPhase;
    const allowed = gatePasses && !phaseVoteOpen && !detail.saving;
    const locked = allowed ? '' : lockReason();
    if (next)
      moves.push({
        id: 'advance',
        label: closing
          ? event
            ? t('Close event')
            : t('Close project')
          : t('Advance to {phase}', { phase: t(next.label) }),
        detail:
          locked ||
          (closing
            ? event
              ? `${t('Ends the event and keeps its record.')} ${how}`
              : t('Ends the work here. Members vote on it.')
            : event
              ? how
              : t('Members vote to move on. Proposing counts as your Yes.')),
        disabled: !allowed,
        danger: closing,
      });
    // Convert (ADR 0106): any phase after Proposal, until it closes; not for events.
    if (!event && project.phase !== 'phase-1' && project.phase !== 'phase-7')
      moves.push({
        id: 'convert',
        label: t('Convert to a new proposal'),
        detail: phaseVoteOpen
          ? lockReason()
          : t(
              'Closes this and continues its work as a new proposal with the same title, place and tags. Members vote on it.',
            ),
        disabled: phaseVoteOpen || detail.saving,
        danger: true,
        convert: true,
      });
    for (const phase of project.returns)
      moves.push({
        id: `return-${phase.id}`,
        label: t('Return to {phase}', { phase: t(phase.label) }),
        detail: phaseVoteOpen
          ? lockReason()
          : event
            ? `${t('Go back and rework the plan.')} ${how}`
            : t('Members vote to go back and rework the plans.'),
        disabled: phaseVoteOpen || detail.saving,
        to: phase.id,
      });
    return moves;
  });

  const open = (): void => {
    detail.sheetMessage = undefined;
    moving = true;
  };
  // A software project's Repository votes sit under the moves (owner-approved mockup,
  // 2026-11-26), so its dock keeps three labelled segments.
  const sw = $derived(detail.software);
  const repository = $derived.by<PhaseExtra[]>(() => {
    const g = sw.governance;
    if (!g?.canPropose) return [];
    const pick = (sheet: 'repository-replacement' | 'merge-capability') => (): void => {
      moving = false;
      sw.open(sheet);
    };
    const list: PhaseExtra[] = [
      {
        id: 'replace-repository',
        label: t('Replace repository'),
        detail: t('Members vote to move the project to a different repository.'),
        onSelect: pick('repository-replacement'),
      },
    ];
    if (!g.platform)
      list.push({
        id: 'merge-capability',
        label: t('Grant or revoke merge capability'),
        detail: t('Members vote on who can merge approved pull requests.'),
        onSelect: pick('merge-capability'),
      });
    return list;
  });
  const items = $derived<PhaseMenuItem[]>(
    moves.length || repository.length
      ? [{ id: 'moves', glyph: '›', label: t('Phase'), detail: '', onSelect: open }]
      : [],
  );
</script>

{#if project && currentVisible && (phaseVoteOpen || detail.canPropose)}
  <div id="participation-phase-change" class="phase-change-stack">
    {#if project.nextPhase && detail.canPropose && !gatePasses}
      <p class="phase-gate-note">
        {signalGatePasses
          ? planGate
          : t('Advance unlocks after this project gets a Support signal.')}
      </p>
    {/if}
    {#if detail.sheetMessage && !moving}
      <p class="warning-card" role="alert">{detail.sheetMessage}</p>
    {/if}
    {#if items.length > 0 && endHost}
      <div class="phase-nav-side end" use:portal={endHost}>
        <PhaseMenu {items} icon="steps" onOpen={open} />
      </div>
    {:else if items.length > 0}
      <div class="change-action-row">
        <div class="action-group action-group-right">
          <PhaseMenu {items} icon="steps" onOpen={open} />
        </div>
      </div>
    {/if}
  </div>
  <PhaseMoveSheet
    open={moving}
    {moves}
    pending={detail.saving}
    message={detail.sheetMessage}
    onSubmit={(move, reason) => void file(move, reason)}
    onClose={() => (moving = false)}
    extras={repository.length ? { title: t('Repository'), items: repository } : undefined}
  />
{/if}
