<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import type { Snippet } from 'svelte';
  import type { VoteChoice } from '#lib/domain/governance.ts';

  import AnswerPair from './AnswerPair.svelte';

  /**
   * web's VoteChoiceBar: No, then Yes, neither side pushed (ADR 0190). Votes are final (ADR
   * 0033), so once cast it says how you voted. On a card it is the shared pair of pills;
   * `docked` puts it in a sheet's joined dock (owner, 2026-11-18), with `lead` (the vote
   * sheet's Next) before it.
   */
  interface Props {
    mine: VoteChoice | null;
    onChoose: (choice: VoteChoice) => void;
    docked?: boolean;
    /** Not yet: a plan's vote waits for every question's answer. */
    disabled?: boolean;
    lead?: Snippet;
  }

  let { mine, onChoose, docked = false, disabled = false, lead }: Props = $props();

  const answer = $derived(mine === 'Yes' ? 'yes' : mine === 'No' ? 'no' : null);
</script>

{#if docked}
  <div class="choice-bar sheet-actions" class:chosen={!!mine}>
    {@render lead?.()}
    {#if mine}
      <button class="choice voted" type="button" disabled aria-pressed="true"
        >✓ {mine === 'Yes' ? t('You voted Yes') : t('You voted No')}</button
      >
    {:else}
      <button
        class="choice no"
        type="button"
        aria-pressed="false"
        {disabled}
        onclick={() => onChoose('No')}>{t('No')}</button
      >
      <button
        class="choice yes"
        type="button"
        aria-pressed="false"
        {disabled}
        onclick={() => onChoose('Yes')}>{t('Yes')}</button
      >
    {/if}
  </div>
{:else}
  <div class="choice-bar pair">
    <AnswerPair final mine={answer} {disabled} onAnswer={(yes) => onChoose(yes ? 'Yes' : 'No')} />
  </div>
{/if}
