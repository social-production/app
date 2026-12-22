<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import ToolbarIcon from '#lib/components/icons/ToolbarIcon.svelte';
  import { hostOf } from '#lib/domain/helping.ts';
  import { explain } from '#lib/services/errors.ts';
  import {
    networkServers,
    resetNetworkServer,
    saveNetworkServer,
    type NetworkServers,
  } from '#lib/services/network.ts';

  /** Desktop only, folded away (ADR 0091, 0168): the meeting point (bootstrap server) this app
   * uses, and one to try first. Saving restarts the app; an empty box means the built-in list. */
  let servers = $state<NetworkServers | null>(null);
  let url = $state('');
  let busy = $state(false);
  let error = $state<string>();

  $effect(() => {
    void networkServers().then((s) => {
      servers = s;
      url = s?.saved?.bootstrap ?? '';
    });
  });

  const typed = $derived(url.trim());
  const changed = $derived(typed !== (servers?.saved?.bootstrap ?? ''));
  const canSave = $derived(!busy && changed && (!typed || /^https:\/\/\S+$/.test(typed)));

  async function save(): Promise<void> {
    busy = true;
    error = undefined;
    try {
      await (typed ? saveNetworkServer(typed) : resetNetworkServer());
    } catch (e) {
      error = explain(e);
      busy = false;
    }
  }
</script>

{#if servers}
  <details class="help-fold" id="network-servers">
    <summary>{t('Advanced')}<ToolbarIcon name="chevron" /></summary>
    <div class="net-card">
      <div class="help-head">
        <div class="help-copy">
          <h2>{t('Meeting point in use')}</h2>
          <p class="net-address">{hostOf(servers.current.bootstrap)}</p>
        </div>
        <span class="help-pill" class:on={servers.answered}
          >{servers.answered ? t('Working') : t('Not answering')}</span
        >
      </div>
    </div>
    {#if servers.fixed}
      <p class="help-lead">{t('Set when the app was started; it can’t be changed here.')}</p>
    {:else}
      <div class="net-card">
        <label class="help-field">
          <b>{t('Use a different meeting point first')}</b>
          <input bind:value={url} spellcheck="false" autocapitalize="off" inputmode="url" />
          <small>{t('Starts with https://. Leave it empty to use the built-in list.')}</small>
        </label>
        {#if error}<p class="help-note" role="alert">{error}</p>{/if}
        <button class="net-save" type="button" disabled={!canSave} onclick={() => void save()}
          >{busy ? t('Restarting…') : t('Save and restart')}</button
        >
      </div>
    {/if}
  </details>
{/if}
