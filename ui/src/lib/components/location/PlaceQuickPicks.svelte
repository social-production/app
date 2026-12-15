<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { isPickSelected, type PlaceQuickPick, type PlaceValue } from '#lib/domain/places.ts';

  /** Suggested places under a place search (your home area, recent places; LocationPicker). */
  interface Props {
    picks: PlaceQuickPick[];
    value: PlaceValue;
    /** In a raised card: three at most, smaller. */
    elevated?: boolean;
    disabled?: boolean;
    onPick: (pick: PlaceQuickPick) => void;
  }

  let { picks, value, elevated = false, disabled = false, onPick }: Props = $props();
</script>

<div
  class="quick-picks"
  class:compact-picks={elevated}
  role="group"
  aria-label={t('Suggested locations')}
>
  {#each picks.slice(0, elevated ? 3 : picks.length) as choice (choice.id)}
    <button
      class="quick-pick"
      class:active={isPickSelected(choice, value)}
      {disabled}
      type="button"
      onclick={() => onPick(choice)}
    >
      <span class="quick-pick-label">{t(choice.label)}</span>
      <span class="quick-pick-source">{t(choice.sourceLabel)}</span>
    </button>
  {/each}
</div>
