<script lang="ts" generics="V extends string">
  import { t } from '#lib/i18n/index.ts';
  /**
   * One choice out of a few, as a soft segmented pill (ADR 0102): the UX pass's replacement
   * for an icon menu when the options fit on one line.
   */
  interface Props {
    value: V;
    ariaLabel: string;
    /** `count` shows as a small number after the label (Take part's Activities | Code). */
    options: { value: V; label: string; count?: number; disabled?: boolean }[];
    onChange: (value: V) => void;
  }

  let { value, ariaLabel, options, onChange }: Props = $props();
</script>

<div class="segmented" role="radiogroup" aria-label={ariaLabel}>
  {#each options as option (option.value)}
    <button
      type="button"
      role="radio"
      aria-checked={option.value === value}
      class:on={option.value === value}
      disabled={option.disabled}
      onclick={() => onChange(option.value)}
      >{t(option.label)}{#if option.count !== undefined}<span class="segmented-count"
          >{option.count}</span
        >{/if}</button
    >
  {/each}
</div>
