<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { portal } from '#lib/components/actions/portal.ts';

  import '#lib/components/styles/confirm.css';
  import '#lib/components/styles/ux/share.css';

  /** How much someone took at a hand-out, when it matters (owner, 9 Dec): an equal share, or
   * more when more is up for grabs. Settles with the amount, or null to cancel. */
  interface Props {
    open: boolean;
    title: string;
    item: string;
    start: number;
    /** The most they can take now; none when the hand-out isn't counted. */
    max: number | null;
    onSettle: (amount: number | null) => void;
  }

  let { open, title, item, start, max, onSettle }: Props = $props();

  let amount = $state(1);
  let field = $state<HTMLInputElement>();
  $effect(() => {
    if (!open) return;
    amount = start;
    field?.select();
  });
  const valid = $derived(
    Number.isInteger(amount) && amount >= 1 && (max === null || amount <= max),
  );
</script>

<svelte:window
  onkeydown={(event) => {
    if (!open || event.key !== 'Escape') return;
    event.preventDefault();
    onSettle(null);
  }}
/>

{#if open}
  <div class="confirm-root" use:portal>
    <button
      class="confirm-scrim"
      type="button"
      aria-label={t('Cancel')}
      onclick={() => onSettle(null)}
    ></button>
    <div class="confirm-card" role="dialog" aria-modal="true" aria-labelledby="take-dialog-title">
      <form
        onsubmit={(e) => {
          e.preventDefault();
          if (valid) onSettle(amount);
        }}
      >
        <h2 id="take-dialog-title">{title}</h2>
        <label class="share-amount">
          <span>{item}</span>
          <input
            bind:this={field}
            bind:value={amount}
            type="number"
            inputmode="numeric"
            min="1"
            max={max ?? undefined}
          />
        </label>
        {#if max !== null}
          <p>{t('Up to {n} left for them.', { n: max })}</p>
        {/if}
        <div class="confirm-actions">
          <button class="keep" type="button" onclick={() => onSettle(null)}>{t('Cancel')}</button>
          <button class="go" type="submit" disabled={!valid}>{t('Received')}</button>
        </div>
      </form>
    </div>
  </div>
{/if}
