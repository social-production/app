<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { portal } from '#lib/components/actions/portal.ts';
  import type { FailedVote, HeldVote } from '#lib/domain/voteHold.ts';

  import '#lib/components/styles/ux/heldvote.css';

  /** The bar a vote waits behind for five seconds, with Undo; and a vote that didn't go
   * through, with Try again (ADR 0190). Over every page and sheet; screen readers hear it. */
  interface Props {
    waiting: HeldVote | null;
    failed: FailedVote[];
    undoButton?: HTMLButtonElement | undefined;
    onUndo: () => void;
    onRetry: (proposal: string) => void;
    onDismiss: (proposal: string) => void;
  }

  let { waiting, failed, undoButton = $bindable(), onUndo, onRetry, onDismiss }: Props = $props();
</script>

<div class="held-votes" role="status" use:portal>
  {#each failed as { vote, why } (vote.proposal)}
    <div class="held-vote failed">
      <span>{t('Your vote didn’t go through.')} <small>{why}</small></span>
      <button type="button" onclick={() => onRetry(vote.proposal)}>{t('Try again')}</button>
      <button
        class="held-vote-close"
        type="button"
        aria-label={t('Dismiss')}
        onclick={() => onDismiss(vote.proposal)}>×</button
      >
    </div>
  {/each}
  {#if waiting}
    {#key `${waiting.proposal} ${waiting.choice}`}
      <div class="held-vote">
        <span>✓ {waiting.choice === 'Yes' ? t('You voted Yes') : t('You voted No')}</span>
        <!-- A key held down on "Yes" must not press Undo as it takes the focus. -->
        <button
          bind:this={undoButton}
          type="button"
          onkeydown={(e) => e.repeat && e.preventDefault()}
          onclick={onUndo}>{t('Undo')}</button
        >
        <i class="held-vote-time" aria-hidden="true"></i>
      </div>
    {/key}
  {/if}
</div>
