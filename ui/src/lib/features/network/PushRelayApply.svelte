<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import SettingPanel from '#lib/components/settings/SettingPanel.svelte';
  import { explain } from '#lib/services/errors.ts';
  import {
    applyPushRelay,
    pushRelayState,
    setPushRelayKeys,
    type PushRelayState,
  } from '#lib/services/pushRelays.ts';

  /**
   * Network › Help, desktop only (ADR 0150): offer this always-on computer as a push relay.
   * Applying puts it to the network's vote; once approved, its operator is given the app's
   * push keys privately and pastes them here. They stay in a file on this computer.
   */
  let relay = $state<PushRelayState | null>(null);
  let name = $state('');
  let area = $state('');
  let keys = $state('');
  let busy = $state(false);
  let done = $state<string>();
  let error = $state<string>();

  $effect(() => {
    void pushRelayState().then((s) => (relay = s));
  });

  async function run(action: () => Promise<void>, message: string) {
    busy = true;
    error = undefined;
    done = undefined;
    try {
      await action();
      done = message;
    } catch (e) {
      error = explain(e);
    } finally {
      busy = false;
    }
  }

  const apply = () =>
    run(
      () => applyPushRelay(name.trim(), area.trim()),
      t('Applied. The network is voting on this computer.'),
    );

  function parsedKeys(): unknown {
    try {
      return JSON.parse(keys) as unknown;
    } catch {
      throw new Error(t('The keys aren’t valid JSON.'));
    }
  }

  const saveKeys = () =>
    run(async () => {
      await setPushRelayKeys(parsedKeys());
      keys = '';
      relay = await pushRelayState();
    }, t('Saved. This computer relays from its next start.'));
</script>

{#if relay?.possible}
  <SettingPanel
    label={t('Push relay')}
    value={relay.keys ? t('Has keys') : t('Off')}
    hint={t(
      'Wake people’s phones when their app is closed. Apply first; if the network approves this computer, you’ll be given the relay keys to paste here. Keep it on and online.',
    )}
  >
    <input bind:value={name} aria-label={t('Relay name')} placeholder={t('Relay name')} />
    <input
      bind:value={area}
      aria-label={t('Where it runs')}
      placeholder={t('Where it runs, e.g. Melbourne')}
    />
    <textarea
      bind:value={keys}
      rows="3"
      spellcheck="false"
      aria-label={t('Relay keys')}
      placeholder={t('Relay keys (after approval)')}></textarea>
    {#if error}<p class="setting-hint error" role="alert">{error}</p>{/if}
    {#if done}<p class="setting-hint">{done}</p>{/if}
    {#snippet footer()}
      <div class="sheet-actions">
        <button
          class="sheet-cancel"
          type="button"
          disabled={busy || !name.trim() || !area.trim()}
          onclick={() => void apply()}>{t('Apply')}</button
        >
        <button
          class="sheet-submit"
          type="button"
          disabled={busy || !keys.trim()}
          onclick={() => void saveKeys()}>{t('Save keys')}</button
        >
      </div>
    {/snippet}
  </SettingPanel>
{/if}
