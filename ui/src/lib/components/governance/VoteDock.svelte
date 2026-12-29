<script lang="ts">
  import { nameIn } from '#lib/domain/people.ts';
  import { t } from '#lib/i18n/index.ts';
  import OverlaySheet from '#lib/components/overlay/OverlaySheet.svelte';
  import type { Proposal, VoteChoice } from '#lib/domain/governance.ts';
  import { relativeTime } from '#lib/domain/time.ts';
  import { voteHeadline, voteKindLabel } from '#lib/domain/voteSheet.ts';
  import type { Charter } from '#lib/domain/projects.ts';

  import VoteChoiceBar from './VoteChoiceBar.svelte';
  import VoteDecisionBody from './VoteDecisionBody.svelte';
  import VoteKicker from './VoteKicker.svelte';

  import '#lib/components/styles/governance.css';

  /**
   * web's VoteDockControl: a row above the action dock (ADR 0125: what is up for a vote, how
   * many, ›) opening the full vote sheet that walks through open proposals; voting moves on
   * to the next one until all are done. The row itself never casts a vote.
   */
  interface Props {
    proposals: Proposal[];
    names: Record<string, string>;
    charter: Charter;
    stage: string;
    phaseLabel: (id: string) => string;
    onVote: (proposal: Proposal, choice: VoteChoice) => void;
    /** A proposal a link asks to open (web's `?open=vote&voteTarget=…`). */
    reveal?: string | null;
    /** The revealed sheet closed: the link is dropped, so it doesn't reopen. */
    onRevealDone?: (() => void) | undefined;
    /** The viewer isn't a Full member yet, so they read the votes but can't vote (ADR 0116). */
    newVoter?: boolean;
  }

  let {
    proposals,
    names,
    charter,
    stage,
    phaseLabel,
    onVote,
    reveal = null,
    onRevealDone,
    newVoter = false,
  }: Props = $props();

  let open = $state(false);
  // By id, not by place: the list sorts itself again as votes are cast or undone (ADR 0190).
  let shownId = $state<string | null>(null);

  const current = $derived(proposals.find((p) => p.id === shownId) ?? proposals[0]);
  const remaining = $derived(proposals.filter((p) => !p.myVote).length);

  let revealed = $state<string | null>(null);

  // web's VoteDockControl reveal: open the sheet on the linked proposal once it has loaded.
  $effect(() => {
    if (!reveal || revealed === reveal) return;
    if (!proposals.some((p) => p.id === reveal)) return;
    shownId = reveal;
    open = true;
    revealed = reveal;
  });

  function close(): void {
    open = false;
    if (revealed) onRevealDone?.();
  }

  function openVotes(): void {
    shownId = proposals.find((p) => !p.myVote)?.id ?? null;
    open = true;
  }

  function showNext(): void {
    const at = proposals.findIndex((p) => p.id === current?.id);
    shownId = proposals[(at + 1) % proposals.length]?.id ?? null;
  }

  function cast(p: Proposal, choice: VoteChoice): void {
    const next = proposals.find((q) => !q.myVote && q.id !== p.id);
    if (next) shownId = next.id;
    else close();
    onVote(p, choice);
  }
</script>

{#if proposals[0]}
  {@const first = proposals[0]}
  <div class="vote-dock-root" style="display: contents">
    <!-- ADR 0125: one row, no vote buttons; it opens the full vote page to read and vote. -->
    <div class="vote-dock">
      <button
        type="button"
        class="vote-dock-row"
        aria-haspopup="dialog"
        aria-label={`${t('Vote')}: ${voteKindLabel(first.kind)}, ${voteHeadline(first.kind, phaseLabel)}`}
        onclick={openVotes}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" class="vote-dock-mark"
          ><path
            d="M4 14h16v6H4zM7 14V5h10v9M9 10l2 2 4-4"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
          /></svg
        >
        <span class="vote-dock-text"
          ><b>{voteKindLabel(first.kind)}:</b>
          {voteHeadline(first.kind, phaseLabel)}</span
        >
        {#if proposals.length > 1}<span class="vote-dock-count">{proposals.length}</span>{/if}
        <svg aria-hidden="true" viewBox="0 0 24 24" class="vote-dock-go flip"
          ><path
            d="m9 6 6 6-6 6"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          /></svg
        >
      </button>
    </div>
  </div>
{/if}

<!-- Going on without voting isn't an answer, so it sits at the top, apart from No and Yes. -->
{#snippet skip()}
  <button class="vote-next" type="button" onclick={showNext}>
    <span>{t('Next')}</span>
    <span class="vote-progress">{remaining}</span>
  </button>
{/snippet}

<OverlaySheet
  {open}
  title={current ? voteHeadline(current.kind, phaseLabel) : t('Vote')}
  labelledById="project-votes"
  rootClass="vote-dock-root"
  headerActions={proposals.length > 1 && !newVoter ? skip : undefined}
  onClose={close}
>
  {#snippet kicker()}
    {#if current}
      <VoteKicker
        label={voteKindLabel(current.kind)}
        meta={`${nameIn(names, current.author)} · ${relativeTime(current.createdAt)}`}
      />
    {/if}
  {/snippet}
  {#if current}
    <div class="vote-list">
      <article class="vote-block">
        <VoteDecisionBody proposal={current} {charter} {stage} {phaseLabel} {newVoter} />
      </article>
    </div>
  {/if}
  {#snippet footer()}
    {#if current && !newVoter}
      <VoteChoiceBar docked mine={current.myVote} onChoose={(c) => cast(current, c)} />
    {/if}
  {/snippet}
</OverlaySheet>
