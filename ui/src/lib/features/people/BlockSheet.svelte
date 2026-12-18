<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import OverlaySheet from '#lib/components/overlay/OverlaySheet.svelte';

  import '#lib/components/styles/ux/blocking.css';

  /** "Block rex_q?" (ADR 0133, approved mockup): what blocking does, and what it can't. */
  interface Props {
    open: boolean;
    name: string;
    busy: boolean;
    error?: string | undefined;
    onBlock: () => void;
    onClose: () => void;
  }

  let { open, name, busy, error, onBlock, onClose }: Props = $props();
</script>

{#snippet actions()}
  <div class="sheet-actions">
    <button class="sheet-cancel" type="button" onclick={onClose}>{t('Cancel')}</button>
    <button class="sheet-submit danger" type="button" disabled={busy} onclick={onBlock}
      >{t('Block')}</button
    >
  </div>
{/snippet}

<OverlaySheet
  {open}
  title={t('Block {name}?', { name })}
  footer={actions}
  rootClass="block-sheet"
  {onClose}
>
  <p class="block-lead">{t('They won’t be told. You can unblock them any time in Settings.')}</p>
  <ul class="block-list">
    <li>
      <i aria-hidden="true">✓</i><span
        >{t(
          'You stop seeing their posts, comments and messages. Spaces they’re in still show; their part is folded away.',
        )}</span
      >
    </li>
    <li>
      <i aria-hidden="true">✓</i><span
        >{t(
          'They can’t message you or add you to a chat. Your app turns their invitations away.',
        )}</span
      >
    </li>
    <li><i aria-hidden="true">✓</i><span>{t('No notifications from anything they do.')}</span></li>
    <li>
      <i class="no" aria-hidden="true">–</i><span
        >{t('Votes don’t change: theirs still count, and so do yours.')}</span
      >
    </li>
  </ul>
  <p class="block-honest">
    {t(
      'On an open network anyone can read what’s public, so they can still see your public posts and spaces. Blocking keeps them out of your feed and your messages.',
    )}
  </p>
  <p class="block-also">
    {t('Harassing people or posting spam? Mark them or report what they post as well.')}
  </p>
  {#if error}<p class="as-sheet-error" role="alert">{error}</p>{/if}
</OverlaySheet>
