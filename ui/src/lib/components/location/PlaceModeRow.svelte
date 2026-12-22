<script lang="ts">
  import { msg, t } from '#lib/i18n/index.ts';
  import type { PlaceMode } from '#lib/domain/places.ts';

  /** The Physical · Online · TBD chips above a place search (LocationPicker). */
  interface Props {
    modes: PlaceMode[];
    current: PlaceMode;
    disabled?: boolean;
    onSelect: (mode: PlaceMode) => void;
  }

  let { modes, current, disabled = false, onSelect }: Props = $props();

  const LABELS: Record<PlaceMode, string> = {
    physical: t('Physical'),
    online: msg('Online'),
    tbd: 'TBD',
  };
</script>

<div class="mode-row" role="group" aria-label={t('Location type')}>
  {#each modes as mode (mode)}
    <button
      class="mode-chip"
      class:active={current === mode}
      {disabled}
      type="button"
      onclick={() => onSelect(mode)}>{t(LABELS[mode])}</button
    >
  {/each}
</div>
