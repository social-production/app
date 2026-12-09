<script lang="ts">
  import { taggedName, type Person } from '#lib/domain/people.ts';
  import { spokenCode } from '#lib/domain/linkCode.ts';
  import { t } from '#lib/i18n/index.ts';
  import { explain } from '#lib/services/errors.ts';
  import {
    approveLink,
    canSignInOthers,
    peekLink,
    type LinkTarget,
  } from '#lib/services/linking.ts';
  import { getPerson, writeDeviceLink } from '#lib/services/people.ts';

  /**
   * Confirming a scanned or typed code on the signed-in device (approved mockup, 2026-12-09).
   * A waiting browser's code signs it in as you; another device's key code pairs it with you
   * (ADR 0024), which that device then confirms. Nothing links until you tap the button.
   */
  interface Props {
    me: string;
    code: string;
    onDone: () => void;
    onCancel: () => void;
  }
  let { me, code, onDone, onCancel }: Props = $props();

  let target = $state<LinkTarget | null>(null);
  let other = $state<Person | null>(null);
  let error = $state('');
  let busy = $state(false);
  let done = $state('');

  $effect(() => {
    target = null;
    error = '';
    done = '';
    void peekLink(code).then(
      async (found) => {
        target = found;
        if (found.kind === 'key') other = await getPerson(found.agent).catch(() => null);
      },
      (e: unknown) => (error = explain(e)),
    );
  });

  async function confirm(): Promise<void> {
    if (!target || busy) return;
    busy = true;
    error = '';
    try {
      if (target.kind === 'session') {
        await approveLink(code);
        done = t('{device} is signed in.', { device: target.device });
      } else {
        await writeDeviceLink({ primary: me, device: target.agent });
        done = t('Request sent. Confirm it on that device, under Settings › Devices.');
      }
    } catch (e) {
      error = explain(e);
    } finally {
      busy = false;
    }
  }
</script>

<section class="link-confirm" aria-live="polite">
  <span class="link-confirm-code">{spokenCode(code)}</span>
  {#if done}
    <p class="link-confirm-lead">{done}</p>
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
    {#if target.kind === 'session'}
      <p class="link-confirm-lead">
        {t('Sign in on {device}?', { device: target.device })}
      </p>
      <p class="link-confirm-note">
        {t('It will use your account. Only confirm a device you are holding or can see.')}
      </p>
    {:else if target.agent === me}
      <p class="link-confirm-lead">{t('That is this device’s own code.')}</p>
    {:else}
      <p class="link-confirm-lead">
        {t('Pair {name} with your account?', {
          name: other ? taggedName(other) : t('that device'),
        })}
      </p>
      <p class="link-confirm-note">
        {t('People will see both devices as you once it is confirmed there.')}
      </p>
    {/if}
    {#if target.kind === 'session' && !canSignInOthers()}
      <p class="link-confirm-note">
        {t('The desktop app can’t sign a browser in. On that device, log in with your 24 words.')}
      </p>
    {/if}
    <div class="sheet-actions">
      <button class="sheet-cancel" type="button" onclick={onCancel}>{t('Cancel')}</button>
      {#if !(target.kind === 'key' && target.agent === me) && !(target.kind === 'session' && !canSignInOthers())}
        <button class="sheet-submit" type="button" disabled={busy} onclick={() => void confirm()}>
          {target.kind === 'session' ? t('Link it') : t('Pair')}
        </button>
      {/if}
    </div>
  {/if}
</section>
