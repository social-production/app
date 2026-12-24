<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import SkeletonRows from '#lib/components/loading/SkeletonRows.svelte';
  import EmptyState from '#lib/components/empty/EmptyState.svelte';
  import OverlaySheet from '#lib/components/overlay/OverlaySheet.svelte';
  import type { VoteChoice } from '#lib/domain/governance.ts';

  import type { ScopeArt } from './scopeArt.svelte.ts';
  import ScopeDecisionCard from './ScopeDecisionCard.svelte';
  import type { ScopeDecision, ScopeGovernance } from './scopeGovernance.svelte.ts';

  import '#lib/components/styles/scopes.css';

  /**
   * web's ScopeVoteSheet, redrawn (Channel Pictures mockups §3): the open decisions you
   * haven't voted on, one card at a time with "1 of N"; voting moves to the next. Votes are
   * final here (ADR 0033), so there is no changing one afterwards.
   */
  interface Props {
    open: boolean;
    gov: ScopeGovernance;
    memberName: (agent: string) => string;
    art?: ScopeArt | undefined;
    onClose: () => void;
  }

  let { open, gov, memberName, art, onClose }: Props = $props();

  let index = $state(0);

  $effect(() => {
    if (open) index = 0;
  });

  const votable = $derived(gov.votable);
  const current = $derived(votable[index] ?? votable[0] ?? null);

  /** On to the next one at once; the vote itself still waits for Undo (ADR 0190). */
  function cast(item: ScopeDecision, choice: VoteChoice): void {
    gov.vote(item.id, choice);
    index = 0;
    if (gov.votable.length === 0) onClose();
  }
</script>

{#snippet skip()}
  <button class="vote-next" type="button" onclick={() => (index = (index + 1) % votable.length)}
    >{t('Next')}</button
  >
{/snippet}

<OverlaySheet
  {open}
  headerActions={current && votable.length > 1 ? skip : undefined}
  title={t('Vote')}
  labelledById="scope-vote-title"
  rootClass="scope-vote"
  {onClose}
>
  <div class="vote-body">
    {#if gov.message}<p class="meta">{gov.message}</p>{/if}
    {#if current}
      <p class="vote-count">{t('{n} of {total}', { n: index + 1, total: votable.length || 1 })}</p>
      <ScopeDecisionCard
        item={current}
        {memberName}
        {art}
        busy={gov.busy}
        onVote={(choice) => current && cast(current, choice)}
      />
    {:else if !gov.loaded}
      <SkeletonRows count={2} kind="row" />
    {:else}
      <EmptyState
        icon="check"
        title={t('No open votes')}
        text={t('New proposals for this space show up here.')}
      />
    {/if}
  </div>
</OverlaySheet>
