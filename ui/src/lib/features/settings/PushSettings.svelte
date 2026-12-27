<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import SettingRow from '#lib/components/settings/SettingRow.svelte';
  import SettingSwitch from '#lib/components/settings/SettingSwitch.svelte';
  import {
    allowFullScreenCalls,
    loadPush,
    push,
    setPushDetails,
    setPushOn,
    setUnifiedPush,
  } from '#lib/stores/push.svelte.ts';

  /** Push notifications on this device (ADR 0108), under the categories they follow. */
  $effect(() => {
    void loadPush();
    // Back from the phone's own settings, where a permission may have changed.
    const again = (): void => void loadPush();
    window.addEventListener('focus', again);
    return () => window.removeEventListener('focus', again);
  });

  const pushNote = $derived(
    push.where === 'browser'
      ? t('Get the categories above on this device, even when the app is closed.')
      : push.where === 'phone'
        ? t('Get the categories above on this phone, even when the app is closed.')
        : push.where === 'desktop'
          ? t('Your computer shows the categories above while the app runs in the background.')
          : t(
              'This browser can’t get notifications. On an iPhone or iPad, add Social Production to your Home Screen and open it from there.',
            ),
  );
</script>

<h3 class="settings-subhead">{t('On this device')}</h3>
<div class="card stack flush">
  <SettingSwitch
    label={t('Push notifications')}
    note={pushNote}
    checked={push.on}
    disabled={push.busy || push.where === 'none'}
    onToggle={() => void setPushOn(!push.on)}
  />
  <SettingSwitch
    label={t('Show what it’s about')}
    note={t('Off: a notification only says something is new, so your lock screen stays private.')}
    checked={push.details}
    disabled={push.busy || !push.on}
    onToggle={() => void setPushDetails(!push.details)}
  />
  {#if push.where === 'phone' && push.callsHidden}
    <SettingRow
      label={t('Show calls on the lock screen')}
      value={t('Off')}
      onOpen={allowFullScreenCalls}
    />
  {/if}
  {#if push.where === 'phone' && push.unifiedPush}
    <SettingSwitch
      label={t('Use UnifiedPush')}
      note={t(
        'Wake this phone through your UnifiedPush app (ntfy, for one) instead of Google’s service.',
      )}
      checked={push.useUnifiedPush}
      disabled={push.busy}
      onToggle={() => setUnifiedPush(!push.useUnifiedPush)}
    />
  {/if}
</div>
{#if push.problem}<p class="section-intro push-problem" role="alert">{push.problem}</p>{/if}
