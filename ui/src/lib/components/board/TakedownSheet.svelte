<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import OverlaySheet from '#lib/components/overlay/OverlaySheet.svelte';
  import { actedAt, removedLine, type Takedown } from '#lib/domain/takedowns.ts';

  import '#lib/components/styles/ux/takedowns.css';

  /**
   * One removal's decision (ADR 0184): who, why, when, and whether moderators are putting it
   * back. Moderators vote on that here; more than half of them put it back. It never shows or
   * links to what was removed.
   */
  interface Props {
    takedown: Takedown | null;
    name: string;
    working: boolean;
    problem: string;
    onVote: (takedown: Takedown, yes: boolean) => void;
    onClose: () => void;
  }

  let { takedown, name, working, problem, onVote, onClose }: Props = $props();

  const needed = $derived(takedown ? Math.floor(takedown.of / 2) + 1 : 0);
</script>

<OverlaySheet
  open={takedown !== null}
  title={takedown ? removedLine(takedown.kind, name) : ''}
  labelledById="takedown-title"
  rootClass="platform-board"
  elevated
  {onClose}
>
  {#if takedown}
    <div class="takedown-body">
      <p>
        <b>{t('Reason: child abuse')}</b> · {actedAt(takedown.at)}
      </p>
      {#if takedown.putBack}
        <p>
          {t('Moderators put it back: {yes} of {n} agreed it was a mistake.', {
            yes: takedown.putBack.yes,
            n: takedown.putBack.of,
          })}
        </p>
      {:else}
        <p>
          {t(
            'It’s gone for everyone. If it was a mistake, more than half of the moderators can put it back.',
          )}
        </p>
        <p class="takedown-tally">
          {t('{yes} of {n} moderators want it back · {needed} needed', {
            yes: takedown.yes,
            n: takedown.of,
            needed,
          })}
        </p>
      {/if}
      {#if problem}<p class="board-problem" role="alert">{problem}</p>{/if}
    </div>
  {/if}
  {#snippet footer()}
    {#if takedown?.mayVote}
      <div class="sheet-actions">
        {#if takedown.mine}
          <button
            class="sheet-submit"
            type="button"
            disabled={working}
            onclick={() => takedown && onVote(takedown, false)}>{t('Keep it removed')}</button
          >
        {:else}
          <button
            class="sheet-submit"
            type="button"
            disabled={working}
            onclick={() => takedown && onVote(takedown, true)}>{t('Put it back')}</button
          >
        {/if}
      </div>
    {/if}
  {/snippet}
</OverlaySheet>
