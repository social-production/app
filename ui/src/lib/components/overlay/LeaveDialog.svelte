<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import type { LeaveGuard } from '#lib/components/actions/leaveGuard.svelte.ts';
  import { portal } from '#lib/components/actions/portal.ts';

  import '#lib/components/styles/confirm.css';

  /**
   * "Leave without finishing?" (ADR 0192): Discard on the left, Keep writing filled on the right.
   * Tapping beside it, Escape and Enter all keep what was typed.
   */
  let { guard }: { guard: LeaveGuard } = $props();
</script>

<svelte:window
  onkeydown={(event) => {
    if (!guard.asking || event.key !== 'Escape' || event.defaultPrevented) return;
    event.preventDefault();
    guard.keep();
  }}
/>

{#if guard.asking}
  <div class="confirm-root leave-root" use:portal>
    <button
      class="confirm-scrim"
      type="button"
      aria-label={t('Keep writing')}
      tabindex="-1"
      onclick={() => guard.keep()}
    ></button>
    <div
      class="confirm-card"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="leave-dialog-title"
      aria-describedby="leave-dialog-text"
    >
      <h2 id="leave-dialog-title">{t('Leave without finishing?')}</h2>
      <p id="leave-dialog-text">{t('What you typed will be lost.')}</p>
      <div class="confirm-actions">
        <button class="keep" type="button" onclick={() => guard.discard()}>{t('Discard')}</button>
        <button
          class="go"
          type="button"
          {@attach (node) => node.focus()}
          onclick={() => guard.keep()}>{t('Keep writing')}</button
        >
      </div>
    </div>
  </div>
{/if}
