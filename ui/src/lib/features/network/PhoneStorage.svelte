<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import ToolbarIcon from '#lib/components/icons/ToolbarIcon.svelte';
  import ConfirmDialog from '#lib/components/overlay/ConfirmDialog.svelte';
  import SettingSwitch from '#lib/components/settings/SettingSwitch.svelte';
  import {
    chargingLine,
    copyOfLimit,
    copyShare,
    sizeLabel,
    type ChargingHelp,
  } from '#lib/domain/charging.ts';
  import { chargingHelp, chooseCharging, removeCopy } from '#lib/services/charging.ts';
  import { explain } from '#lib/services/errors.ts';

  import LimitSheet from './LimitSheet.svelte';

  import '#lib/components/styles/ux/charging.css';

  /**
   * Network › This device on Android (approved drawing "Help the network while charging", ADR
   * 0183): what this phone keeps, and helping while it charges. The numbers are measured on the
   * phone, and looked at again while the page is open.
   */
  const LOOK_EVERY_MS = 3000;
  const icons = { wait: 'plug', go: 'check', stop: 'warning' };

  let help = $state<ChargingHelp | null>(null);
  let choosing = $state(false);
  let asking = $state<'off' | 'full' | null>(null);
  let removing = $state(false);
  let error = $state<string>();

  const line = $derived(help ? chargingLine(help) : null);

  async function look(): Promise<void> {
    if (removing) return;
    try {
      help = await chargingHelp();
    } catch (e) {
      error = explain(e);
    }
  }

  $effect(() => {
    void look();
    const timer = setInterval(() => void look(), LOOK_EVERY_MS);
    return () => clearInterval(timer);
  });

  function toggle(): void {
    if (!help) return;
    const on = !help.on;
    error = undefined;
    chooseCharging(on, help.limitGb);
    help.on = on;
    if (!on && help.copyBytes > 0) asking = 'off';
    void look();
  }

  function limitTo(limitGb: number): void {
    choosing = false;
    if (!help) return;
    chooseCharging(help.on, limitGb);
    void look();
  }

  async function settle(remove: boolean): Promise<void> {
    asking = null;
    if (!remove || !help) return;
    removing = true;
    error = undefined;
    try {
      await removeCopy(help.limitGb);
    } catch (e) {
      error = explain(e);
    } finally {
      removing = false;
      void look();
    }
  }
</script>

{#if help && line}
  <section class="net-card charging-card">
    <h2>{t('What this phone keeps')}</h2>
    <p>{t('Your posts, projects and private chats, and what you opened.')}</p>
    <div class="charging-row">
      <span>{t('Space used')}</span><b>{sizeLabel(help.ownBytes)}</b>
    </div>
  </section>

  <section class="net-card charging-card settings-scope">
    <SettingSwitch
      label={t('Help the network while charging')}
      checked={help.on}
      disabled={removing}
      onToggle={toggle}
    />
    {#if !help.on}
      <p>
        {t(
          'Keeps a copy of everyone’s public posts and projects, so they stay available when computers are off. Only while this phone charges on Wi‑Fi.',
        )}
      </p>
    {:else}
      <div class="charging-state {line.look}" role="status">
        <ToolbarIcon name={icons[line.look]} />{line.text}
      </div>
      {#if line.look !== 'stop' && (help.state === 'helping' || help.copyBytes > 0)}
        <div class="charging-row">
          <span>{t('For the network')}</span><b>{copyOfLimit(help)}</b>
        </div>
      {/if}
      {#if help.state !== 'waiting' || help.copyBytes > 0}
        <div class="net-meter" aria-hidden="true">
          <i style={`width: ${copyShare(help)}%`}></i>
        </div>
      {/if}
      <button class="charging-row" type="button" onclick={() => (choosing = true)}>
        <span>{t('Use at most')}</span>
        <b
          >{t('{n} GB', { n: help.limitGb })}<span class="flip"><ToolbarIcon name="chevron" /></span
          ></b
        >
      </button>
    {/if}
    {#if removing}
      <div class="charging-row" role="status"><span>{t('Removing the copy…')}</span></div>
    {:else if help.copyBytes > 0 && (!help.on || line.look === 'stop')}
      <button
        class="charging-row"
        type="button"
        onclick={() => (asking = help?.on ? 'full' : 'off')}
      >
        <span>{t('Free up this space')}</span>
        <b>{t('Remove copy')}<span class="flip"><ToolbarIcon name="chevron" /></span></b>
      </button>
    {/if}
    {#if error}<p class="net-error" role="alert">{error}</p>{/if}
  </section>

  {#if choosing}
    <LimitSheet {help} onChoose={limitTo} onClose={() => (choosing = false)} />
  {/if}

  <ConfirmDialog
    open={asking !== null}
    title={asking === 'full' ? t('Remove the copy?') : t('Remove the copy too?')}
    body={asking === 'full'
      ? t(
          'It takes {size} on this phone. Helping turns off as well, or the copy would come straight back. Your own things are always kept.',
          { size: sizeLabel(help.copyBytes) },
        )
      : t('It takes {size} on this phone. Your own things are always kept.', {
          size: sizeLabel(help.copyBytes),
        })}
    confirmLabel={t('Remove copy')}
    keepLabel={t('Keep it')}
    onSettle={(remove) => void settle(remove)}
  />
{:else if error}
  <p class="net-error" role="alert">{error}</p>
{/if}
