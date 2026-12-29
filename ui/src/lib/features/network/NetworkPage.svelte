<script lang="ts">
  import Loading from '#lib/components/loading/Loading.svelte';
  import { t } from '#lib/i18n/index.ts';
  import { resolve } from '$app/paths';
  import NetworkOverview from '#lib/components/network/NetworkOverview.svelte';
  import SegmentedChoice from '#lib/components/SegmentedChoice.svelte';
  import type { NetworkSummary } from '#lib/domain/network.ts';
  import { explain } from '#lib/services/errors.ts';
  import { inNativeApp, networkSummary } from '#lib/services/network.ts';
  import { canHelpWhileCharging } from '#lib/services/charging.ts';
  import { connection } from '#lib/stores/connection.svelte.ts';
  import { onPull } from '#lib/stores/returns.ts';

  import DeviceStorageCard from './DeviceStorageCard.svelte';
  import HelpTab from './HelpTab.svelte';
  import PhoneStorage from './PhoneStorage.svelte';
  import PushRelays from './PushRelays.svelte';
  import StartSwitch from './StartSwitch.svelte';

  import '#lib/components/styles/settings.css';
  import '#lib/components/styles/ux/helping.css';

  /**
   * More › Network (mockup B, owner 2026-12-02; ADR 0132): the network's health for everyone,
   * and on a desktop two more tabs, This device and Help (ADR 0168).
   */
  type Tab = 'network' | 'device' | 'help';
  const native = inNativeApp();
  let tab = $state<Tab>('network');
  let summary = $state<NetworkSummary | null>(null);
  let error = $state<string>();
  const hosted = $derived(!native && connection.current.status === 'connected');

  const load = (): Promise<unknown> =>
    networkSummary().then(
      (s) => (summary = s),
      (e: unknown) => (error = explain(e)),
    );
  $effect(() => {
    void load();
    return onPull(load);
  });

  const tabs: { value: Tab; label: string }[] = [
    { value: 'network', label: t('Network') },
    { value: 'device', label: t('This device') },
    { value: 'help', label: t('Help') },
  ];
</script>

<section class="network-page">
  <header class="network-head">
    <h1>{t('Network')}</h1>
    <p>{t('How the network is doing, and what this device holds.')}</p>
  </header>

  {#if native}
    <SegmentedChoice
      value={tab}
      ariaLabel={t('Network')}
      options={tabs}
      onChange={(v) => (tab = v)}
    />
  {:else if hosted}
    <div class="net-notice">
      <b>{t('Your account lives on a seed node.')}</b>
      {t(
        'Its keys and your chats are kept by the seed’s operator. Move to the app to keep them on your own phone or desktop, and to help hold the network.',
      )}
      <a class="net-save" href={resolve('/about')}>{t('Get the app')}</a>
    </div>
  {/if}

  {#if tab === 'network'}
    {#if summary}
      <NetworkOverview {summary} />
      <PushRelays />
    {:else if error}
      <p class="net-error" role="alert">
        {t('The network’s numbers aren’t available right now.')}
        {error}
      </p>
    {:else}
      <Loading />
    {/if}
  {:else if tab === 'device'}
    {#if canHelpWhileCharging()}
      <PhoneStorage />
    {:else}
      <StartSwitch />
      <DeviceStorageCard />
    {/if}
  {:else}
    <HelpTab onStorage={() => (tab = 'device')} />
  {/if}
</section>
