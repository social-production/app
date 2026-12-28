<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import OverlaySheet from '#lib/components/overlay/OverlaySheet.svelte';
  import { connection } from '#lib/stores/connection.svelte.ts';
  import { allowFullScreenCalls, loadPush, push } from '#lib/stores/push.svelte.ts';
  import '#lib/components/styles/ux/passkeysheet.css';

  /** The Android app, once: Android doesn't let it ring over a locked screen yet (ADR 0181). The way
   * there is deep in the phone's settings (owner, 29 Dec 2026), so this opens the right page. Later:
   * the row in Settings › Notifications. */
  const KEY = 'sp-lock-screen-offer';

  let visible = $state(false);

  function offered(): boolean {
    try {
      return localStorage.getItem(KEY) !== null;
    } catch {
      return true; // Storage refused: don't nag at every start.
    }
  }

  $effect(() => {
    if (connection.current.status !== 'connected' || navigator.webdriver || offered()) return;
    void loadPush().then(() => {
      visible = push.where === 'phone' && push.on && push.callsHidden;
    });
  });

  function close(open: boolean): void {
    visible = false;
    try {
      localStorage.setItem(KEY, '1');
    } catch {
      // It may come back at the next start.
    }
    if (open) allowFullScreenCalls();
  }
</script>

<OverlaySheet
  open={visible}
  title={t('Show calls on the lock screen')}
  labelledById="lock-screen-offer-title"
  rootClass="passkey-sheet"
  onClose={() => close(false)}
>
  {#snippet kicker()}
    <span class="passkey-badge" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
        <rect x="6" y="2.5" width="12" height="19" rx="2.5" />
        <path d="M9.5 9.5a7 7 0 0 0 5 5M10 18.5h4" />
      </svg>
    </span>
  {/snippet}
  <p class="passkey-lead">
    {t(
      'Your phone needs your OK once. Until then a locked phone rings, but shows only a small message instead of the call.',
    )}
  </p>
  {#snippet footer()}
    <div class="sheet-actions">
      <button class="sheet-submit" type="button" onclick={() => close(true)}
        >{t('Open Settings')}</button
      >
    </div>
  {/snippet}
</OverlaySheet>
