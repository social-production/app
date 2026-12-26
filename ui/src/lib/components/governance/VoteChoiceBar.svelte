<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import type { Snippet } from 'svelte';
  import type { VoteChoice } from '#lib/domain/governance.ts';

  import AnswerPair from './AnswerPair.svelte';

  /**
   * web's VoteChoiceBar: No, then Yes, neither side pushed (ADR 0190). Until the decision is made
   * tapping the other side changes your vote, and a line says so (ADR 0191); `closed` shows how
   * you voted. On a card it is the shared pair of pills; `docked` puts it in a sheet's dock, with
   * `lead` (the vote sheet's Next) before it.
   */
  interface Props {
    mine: VoteChoice | null;
    onChoose: (choice: VoteChoice) => void;
    docked?: boolean;
    /** Not yet: a plan's vote waits for every question's answer. */
    disabled?: boolean;
    /** The decision is made: votes are locked. */
    closed?: boolean;
    lead?: Snippet;
  }

  let { mine, onChoose, docked = false, disabled = false, closed = false, lead }: Props = $props();

  const answer = $derived(mine === 'Yes' ? 'yes' : mine === 'No' ? 'no' : null);
  const said = $derived(mine === 'Yes' ? t('You voted Yes') : t('You voted No'));

  function choose(yes: boolean): void {
    if (answer !== (yes ? 'yes' : 'no')) onChoose(yes ? 'Yes' : 'No');
  }
</script>

{#snippet side(yes: boolean)}
  {@const own = answer === (yes ? 'yes' : 'no')}
  {@const word = yes ? t('Yes') : t('No')}
  <button
    class="choice"
    class:yes
    class:no={!yes}
    class:mine={own}
    type="button"
    aria-pressed={own}
    aria-label={own ? said : undefined}
    {disabled}
    onclick={() => choose(yes)}>{own ? `✓ ${word}` : word}</button
  >
{/snippet}

{#snippet note()}
  {#if answer && !closed && !disabled}
    <p class="vote-change-note">{t('You can change your vote until it’s decided.')}</p>
  {/if}
{/snippet}

{#if docked}
  {@render note()}
  <div class="choice-bar sheet-actions" class:chosen={!!answer}>
    {@render lead?.()}
    {#if closed && answer}
      <button class="choice mine" type="button" disabled aria-pressed="true">✓ {said}</button>
    {:else}
      {@render side(false)}
      {@render side(true)}
    {/if}
  </div>
{:else}
  <div class="choice-bar pair">
    <AnswerPair voted mine={answer} disabled={disabled || closed} onAnswer={choose} />
    {@render note()}
  </div>
{/if}
