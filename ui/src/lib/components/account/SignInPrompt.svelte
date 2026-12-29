<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import OverlaySheet from '#lib/components/overlay/OverlaySheet.svelte';
  import '#lib/components/styles/ux/passkeysheet.css';

  /** "Sign in to take part" (owner's drawing 6, 29 Dec 2026; ADR 0204): what someone signed out
   * sees when they press anything that needs an account. */
  interface Props {
    open: boolean;
    onChoose: (mode: 'login' | 'signup') => void;
    onClose: () => void;
  }

  let { open, onChoose, onClose }: Props = $props();
</script>

<OverlaySheet
  {open}
  title={t('Sign in to take part')}
  labelledById="sign-in-prompt-title"
  rootClass="passkey-sheet sign-in-prompt"
  elevated
  {onClose}
>
  {#snippet kicker()}
    <span class="passkey-badge" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9">
        <circle cx="9.5" cy="8" r="3.4" />
        <path d="M3.5 19c.8-3 3-4.6 6-4.6s5.2 1.6 6 4.6M18 7.5v6M15 10.5h6" />
      </svg>
    </span>
  {/snippet}
  <p class="passkey-lead">
    {t(
      'Voting, joining and commenting are for members. An account takes a minute and needs no email. You come straight back here afterwards.',
    )}
  </p>
  {#snippet footer()}
    <div class="sheet-actions">
      <button class="sheet-cancel" type="button" onclick={() => onChoose('login')}
        >{t('Log in')}</button
      >
      <button class="sheet-submit" type="button" onclick={() => onChoose('signup')}
        >{t('Sign up')}</button
      >
    </div>
  {/snippet}
</OverlaySheet>
