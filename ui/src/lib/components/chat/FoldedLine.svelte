<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import type { Snippet } from 'svelte';

  import '#lib/components/styles/ux/blocking.css';

  /** Something from a person you blocked, folded away until you choose Show (ADR 0133). */
  interface Props {
    folded: boolean;
    label?: string;
    children: Snippet;
  }

  let { folded, label = t('Message from someone you blocked'), children }: Props = $props();
  let shown = $state(false);
</script>

{#if folded && !shown}
  <div class="block-folded">
    <span>{t(label)}</span>
    <button type="button" onclick={() => (shown = true)}>{t('Show')}</button>
  </div>
{:else}
  {@render children()}
{/if}
