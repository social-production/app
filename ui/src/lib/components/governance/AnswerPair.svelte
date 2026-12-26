<script lang="ts">
  import { t } from '#lib/i18n/index.ts';

  import '#lib/components/styles/ux/answers.css';

  /**
   * The one way to say yes or no (ADR 0190): no first, yes second, two pills with a gap. A
   * `vote` looks the same on both sides and marks your answer with a tick; an answer to a
   * `person` fills the yes side. The dock's joined No | Yes is VoteChoiceBar's.
   */
  interface Props {
    kind?: 'vote' | 'person';
    no?: string;
    /** `null` while only no can be said (a role that is locked). */
    yes?: string | null;
    /** Your answer so far. */
    mine?: 'no' | 'yes' | null;
    /** It can't be changed: once answered both sides rest, and yours says "You voted …". */
    final?: boolean;
    disabled?: boolean;
    /** What is asked, for screen readers. */
    label?: string | undefined;
    onAnswer: (yes: boolean) => void;
  }

  let {
    kind = 'vote',
    no = t('No'),
    yes = t('Yes'),
    mine = null,
    final = false,
    disabled = false,
    label,
    onAnswer,
  }: Props = $props();

  const rests = $derived(disabled || (final && mine !== null));

  function words(side: 'no' | 'yes'): string {
    const plain = (side === 'yes' ? yes : no) ?? '';
    if (mine !== side) return plain;
    if (!final) return `✓ ${plain}`;
    return `✓ ${side === 'yes' ? t('You voted Yes') : t('You voted No')}`;
  }
</script>

{#snippet side(which: 'no' | 'yes')}
  <button
    class={`answer say-${which}`}
    class:mine={mine === which}
    type="button"
    aria-pressed={kind === 'vote' ? mine === which : undefined}
    disabled={rests}
    onclick={() => onAnswer(which === 'yes')}>{words(which)}</button
  >
{/snippet}

<div class={`answers ${kind}`} class:answered={mine !== null} role="group" aria-label={label}>
  {@render side('no')}
  {#if yes !== null}{@render side('yes')}{/if}
</div>
