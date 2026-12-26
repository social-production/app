<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { resolve } from '$app/paths';
  import RulesLinks from '#lib/components/settings/RulesLinks.svelte';
  import { connection } from '#lib/stores/connection.svelte.ts';

  import AccountSettings from './AccountSettings.svelte';
  import AppearanceSettings from './AppearanceSettings.svelte';
  import DeviceSettings from './DeviceSettings.svelte';
  import BlockedSettings from './BlockedSettings.svelte';
  import FollowSettings from './FollowSettings.svelte';
  import NotificationSettings from './NotificationSettings.svelte';
  import ProfileSettings from './ProfileSettings.svelte';
  import RegionalSettings from './RegionalSettings.svelte';

  import '#lib/components/styles/settings.css';

  /** web's settings layout: a section nav beside cards (Profile, Appearance, Regional, Notifications, Devices, Follow requests, Privacy, Account). */
  let requestCount = $state(0);
  const me = $derived(connection.current.status === 'connected' ? connection.current.agent : '');
</script>

<div class="settings-scope">
  <section class="settings-layout">
    <nav class="settings-nav" aria-label={t('Settings sections')}>
      <p class="settings-nav-label">{t('Settings')}</p>
      <a class="nav-item" href="#settings-profile">{t('Profile')}</a>
      <a class="nav-item" href="#settings-appearance">{t('Appearance')}</a>
      <a class="nav-item" href="#settings-regional">{t('Regional')}</a>
      <a class="nav-item" href="#settings-notifications">{t('Notifications')}</a>
      <a class="nav-item" href="#settings-devices">{t('Devices')}</a>
      <!-- The network's servers and Help moved to the Network page (ADR 0132). -->
      <a class="nav-item" href={resolve('/network')}>{t('Network')}</a>
      {#if requestCount > 0}
        <a class="nav-item" href="#settings-follow-requests">{t('Follow requests')}</a>
      {/if}
      <a class="nav-item" href="#settings-privacy">{t('Privacy')}</a>
      <a class="nav-item" href="#settings-blocked">{t('Blocked people')}</a>
      <a class="nav-item" href="#settings-account">{t('Account')}</a>
      <a class="nav-item" href="#settings-rules">{t('Rules and privacy')}</a>
    </nav>

    <section class="settings-page">
      <header class="page-header">
        <h1>{t('Settings')}</h1>
        <p>{t('Your profile, appearance, notifications, devices, privacy and sign-in.')}</p>
      </header>

      {#if me}
        <ProfileSettings {me} />
        <AppearanceSettings />
        <RegionalSettings {me} />
        <NotificationSettings />
        <DeviceSettings />
        <FollowSettings {me} onRequests={(n) => (requestCount = n)} />
        <BlockedSettings />
        <AccountSettings {me} />
      {/if}
      <section class="settings-section" id="settings-rules">
        <h2>{t('Rules and privacy')}</h2>
        <RulesLinks />
      </section>
    </section>
  </section>
</div>
