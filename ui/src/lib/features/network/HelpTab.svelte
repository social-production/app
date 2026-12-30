<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import HelpCard from '#lib/components/network/HelpCard.svelte';
  import { bytesLabel } from '#lib/domain/network.ts';
  import {
    deviceStorage,
    helpNetworkState,
    type DeviceStorage,
    type HelpState,
  } from '#lib/services/network.ts';
  import {
    callRelayState,
    pushRelayState,
    type CallRelayState,
    type PushRelayState,
  } from '#lib/services/pushRelays.ts';

  import AdvancedServers from './AdvancedServers.svelte';
  import MeetingPointSheet from './MeetingPointSheet.svelte';
  import PassCallsSheet from './PassCallsSheet.svelte';
  import WakePhonesSheet from './WakePhonesSheet.svelte';

  /**
   * Network › Help, desktop only (approved drawing, 23 Dec 2026; ADR 0168): the ways this
   * computer can help, easiest first, each saying what it does and whether it's on.
   */
  let { onStorage }: { onStorage: () => void } = $props();

  let device = $state<DeviceStorage | null>(null);
  let help = $state<HelpState | null>(null);
  let relay = $state<PushRelayState | null>(null);
  let calls = $state<CallRelayState | null>(null);
  let open = $state<'meeting' | 'phones' | 'calls' | null>(null);

  const loadRelay = () => pushRelayState().then((s) => (relay = s));
  const loadCalls = () => callRelayState().then((s) => (calls = s));
  $effect(() => {
    void deviceStorage().then((d) => (device = d));
    void helpNetworkState().then((h) => (help = h));
    void loadRelay();
    void loadCalls();
  });

  const MODES = { light: t('Light'), slice: t('A slice'), everything: t('Everything') };
  const sharing = $derived(!!device && device.mode !== 'light');
  const meeting = $derived(
    help?.running ? t('On now') : help?.settings.enabled ? t('Not working') : t('Off'),
  );
  const accepted = $derived(relay?.standing === 'approved' || relay?.standing === 'grace');
  /** One vote for both jobs, waking phones and passing calls on (ADR 0209). */
  const voted = $derived(
    accepted
      ? t('Members said yes')
      : relay?.standing === 'pending'
        ? t('Members are voting')
        : t('Off'),
  );
  const phones = $derived(relay?.keys ? t('On') : voted);
  const passing = $derived(
    calls?.running ? t('On now') : accepted && calls?.error ? t('Not working') : voted,
  );
</script>

<div class="help-tab">
  <p class="help-lead">
    {t(
      'There’s no company behind this network. It runs on people’s computers. Here’s how yours can help, easiest first.',
    )}
  </p>

  <HelpCard
    icon="computer"
    title={t('Leave this app open')}
    text={sharing || !device
      ? t(
          'While it’s open, this computer keeps a copy of the public data and shares it with others.',
        )
      : t(
          'This computer only keeps your own things. Choose “A slice” below to share the public data too.',
        )}
    state={sharing ? t('On now') : t('Off')}
    on={sharing}
  />

  {#if device}
    <HelpCard
      icon="storage"
      title={t('Keep more')}
      text={t('Choose how much space to give. You’re using {size}.', {
        size: bytesLabel(device.heldBytes),
      })}
      state={MODES[device.mode]}
      on={sharing}
    >
      <button class="help-act" type="button" onclick={onStorage}>{t('Choose how much')}</button>
    </HelpCard>
  {/if}

  {#if help}
    <HelpCard
      icon="signpost"
      title={t('Be a meeting point')}
      text={t(
        'New people’s apps need a place to ask “who’s here?”. Yours can be one of those places. Takes some setting up.',
      )}
      state={meeting}
      on={help.running}
    >
      {#if help.error}<p class="help-note">{help.error}</p>{/if}
      <button class="help-act" type="button" onclick={() => (open = 'meeting')}
        >{help.settings.enabled ? t('Change') : t('Set it up')}</button
      >
    </HelpCard>
  {/if}

  {#if relay?.possible}
    <HelpCard
      icon="bell"
      title={t('Wake people’s phones')}
      text={t(
        'Tells a phone that something new arrived while its app is closed. You never see what it is. Members vote on who can do this.',
      )}
      state={phones}
      on={relay.keys || accepted}
    >
      {#if !relay.keys && relay.standing !== 'pending'}
        <button class="help-act" type="button" onclick={() => (open = 'phones')}
          >{accepted ? t('Paste your key') : t('Offer this computer')}</button
        >
      {/if}
    </HelpCard>
  {/if}

  {#if relay?.possible && calls}
    <HelpCard
      icon="phone"
      title={t('Pass calls on')}
      text={t(
        'When two phones can’t reach each other, their call goes through this computer. You can’t hear it. Members vote on who can do this.',
      )}
      state={passing}
      on={calls.running || (accepted && !calls.error)}
    >
      {#if accepted && calls.error}<p class="help-note">{calls.error}</p>{/if}
      {#if accepted || calls.enabled}
        <button class="help-act" type="button" onclick={() => (open = 'calls')}
          >{calls.enabled ? t('Change') : t('Set it up')}</button
        >
      {:else if relay.standing !== 'pending'}
        <button class="help-act" type="button" onclick={() => (open = 'phones')}
          >{t('Offer this computer')}</button
        >
      {/if}
    </HelpCard>
  {/if}

  <AdvancedServers />
</div>

{#if help && open === 'meeting'}
  <MeetingPointSheet {help} onClose={() => (open = null)} />
{/if}
{#if relay && open === 'phones'}
  <WakePhonesSheet {accepted} onClose={() => (open = null)} onChanged={() => void loadRelay()} />
{/if}
{#if calls && open === 'calls'}
  <PassCallsSheet
    relay={calls}
    onClose={() => (open = null)}
    onChanged={() => void loadCalls().then(() => (open = null))}
  />
{/if}
