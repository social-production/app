<script lang="ts">
  import { t } from '#lib/i18n/index.ts';

  import '#lib/components/styles/ux/connerror.css';

  /**
   * Can't reach the network, after the quiet retries (option B, owner 2026-12-02): an icon, one
   * friendly line and one Try again; the technical reason waits under Details. It keeps trying
   * every 30 s by itself.
   */
  let { reason, onRetry, onSignIn }: { reason: string; onRetry: () => void; onSignIn: () => void } =
    $props();

  $effect(() => {
    const timer = setInterval(onRetry, 30_000);
    return () => clearInterval(timer);
  });
</script>

<div class="connection-error" role="alert">
  <span class="connection-error-icon" aria-hidden="true">
    <svg viewBox="0 0 24 24"
      ><path
        d="M2 8.8a15 15 0 0 1 4.2-2.6M9.5 5.2A15 15 0 0 1 22 8.8M5 12.5a10 10 0 0 1 3.4-2M13.6 10.3A10 10 0 0 1 19 12.5M8.5 16a5 5 0 0 1 7 0M12 20h.01M3 3l18 18"
      /></svg
    >
  </span>
  <h1>{t("Can't connect right now")}</h1>
  <p>{t("Check your internet connection. We'll keep trying in the background.")}</p>
  <button class="connection-error-retry" type="button" onclick={onRetry}>{t('Try again')}</button>
  <button class="connection-error-signin" type="button" onclick={onSignIn}
    >{t('Sign in again')}</button
  >
  {#if reason}
    <details class="connection-error-details">
      <summary>{t('Details')}</summary>
      <code>{reason}</code>
    </details>
  {/if}
</div>
