<script lang="ts">
  import { spokenCode } from '#lib/domain/linkCode.ts';
  import { t } from '#lib/i18n/index.ts';
  import { explain } from '#lib/services/errors.ts';
  import { approveLink, peekLink, type LinkTarget } from '#lib/services/linking.ts';

  /**
   * Confirming a scanned or typed code on the signed-in device (approved mockups, 2026-12-09 and
   * 23 Dec 2026; ADR 0175). Nothing is added until you tap the button; then both work at once.
   */
  interface Props {
    code: string;
    onDone: () => void;
    onCancel: () => void;
  }
  let { code, onDone, onCancel }: Props = $props();

  let target = $state<LinkTarget | null>(null);
  let error = $state('');
  let busy = $state(false);
  let done = $state(false);

  $effect(() => {
    target = null;
    error = '';
    done = false;
    void peekLink(code).then(
      (found) => (target = found),
      (e: unknown) => (error = explain(e)),
    );
  });

  async function confirm(): Promise<void> {
    if (!target || busy) return;
    busy = true;
    error = '';
    try {
      await approveLink(code, target);
      done = true;
    } catch (e) {
      error = explain(e);
    } finally {
      busy = false;
    }
  }
</script>

<section class="link-confirm" aria-live="polite">
  <span class="link-confirm-code">{spokenCode(code)}</span>
  {#if done && target}
    <p class="link-confirm-lead">{t('{device} is signed in.', { device: target.device })}</p>
    <p class="link-confirm-note">{t('This one stays signed in too.')}</p>
    <div class="sheet-actions">
      <button class="sheet-submit" type="button" onclick={onDone}>{t('Done')}</button>
    </div>
  {:else if error}
    <p class="status-note" role="alert">{error}</p>
    <div class="sheet-actions">
      <button class="sheet-cancel" type="button" onclick={onCancel}>{t('Try another code')}</button>
    </div>
  {:else if !target}
    <p class="link-confirm-lead">{t('Checking the code…')}</p>
  {:else}
    <p class="link-confirm-lead">
      {t('Add “{device}” to your account?', { device: target.device })}
    </p>
    <p class="link-confirm-note">
      {t(
        'It will act as you: post, vote and read your private chats. Only add a device that’s yours.',
      )}
    </p>
    <div class="sheet-actions">
      <button class="sheet-cancel" type="button" onclick={onCancel}>{t('Cancel')}</button>
      <button class="sheet-submit" type="button" disabled={busy} onclick={() => void confirm()}>
        {busy ? t('Adding…') : t('Add device')}
      </button>
    </div>
  {/if}
</section>
