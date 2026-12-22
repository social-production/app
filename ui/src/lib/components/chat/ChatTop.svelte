<script lang="ts">
  import { plural, t } from '#lib/i18n/index.ts';

  import '#lib/components/styles/ux/chattop.css';

  import type { ChatHistory } from './chatHistory.svelte.ts';

  /** The top of a long chat (ADR 0171): older messages on their way, a way to ask again if
   * they didn't come, and the start once it is reached. */
  let { history }: { history: ChatHistory } = $props();
</script>

{#if history.more}
  <div class="chat-top" role="status">
    {#if history.error}<span>{t("Older messages didn't load.")}</span>{/if}
    <button type="button" disabled={history.loading} onclick={() => void history.load()}
      >{history.loading
        ? t('Loading older messages…')
        : history.error
          ? t('Try again')
          : t('Older messages')}</button
    >
  </div>
{:else if history.read}
  <div class="chat-top">
    <span>{t('This is the start of the chat.')}</span>
    {#if history.missing}
      <span
        >{plural(
          history.missing,
          '{n} older message is on a device that is offline now.',
          '{n} older messages are on devices that are offline now.',
        )}</span
      >
    {/if}
  </div>
{/if}
