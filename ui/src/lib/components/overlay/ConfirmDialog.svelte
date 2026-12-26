<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import type { Snippet } from 'svelte';
  import { portal } from '#lib/components/actions/portal.ts';

  import '#lib/components/styles/confirm.css';

  /** web's ConfirmHost (askConfirm): a small alert dialog with Keep and a confirm button. */
  interface Props {
    open: boolean;
    title: string;
    body?: string;
    confirmLabel?: string;
    danger?: boolean;
    keepLabel?: string;
    /** Focus the keep button, and colour it unless `danger` colours the other, when a stray
     * Enter could cost something. */
    keepFirst?: boolean;
    /** The confirm button can't be used (yet). */
    disabled?: boolean;
    /** More to say or choose, above the buttons. */
    children?: Snippet;
    onSettle: (confirmed: boolean) => void;
  }

  let {
    open,
    title,
    body = '',
    confirmLabel = t('Confirm'),
    danger = false,
    keepLabel = t('Keep'),
    keepFirst = false,
    disabled = false,
    children,
    onSettle,
  }: Props = $props();

  let confirmButton = $state<HTMLButtonElement>();
  let keepButton = $state<HTMLButtonElement>();

  $effect(() => {
    if (open) (keepFirst ? keepButton : confirmButton)?.focus();
  });
</script>

<svelte:window
  onkeydown={(event) => {
    if (!open || event.key !== 'Escape') return;
    event.preventDefault();
    onSettle(false);
  }}
/>

{#if open}
  <div class="confirm-root" use:portal>
    <button
      class="confirm-scrim"
      type="button"
      aria-label={t('Cancel')}
      onclick={() => onSettle(false)}
    ></button>
    <div
      class="confirm-card"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <h2 id="confirm-dialog-title">{title}</h2>
      {#if body}
        <p>{body}</p>
      {/if}
      {@render children?.()}
      <div class="confirm-actions">
        <button
          bind:this={keepButton}
          class={keepFirst && !danger ? 'go' : 'keep'}
          type="button"
          onclick={() => onSettle(false)}>{t(keepLabel)}</button
        >
        <button
          bind:this={confirmButton}
          class={keepFirst && !danger ? 'keep' : 'go'}
          class:danger
          {disabled}
          type="button"
          onclick={() => onSettle(true)}>{t(confirmLabel)}</button
        >
      </div>
    </div>
  </div>
{/if}
