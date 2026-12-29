<script lang="ts">
  import { lastUsed, type DeviceRow } from '#lib/domain/devices.ts';
  import { t } from '#lib/i18n/index.ts';
  import { myDevices } from '#lib/services/devices.ts';
  import { explain } from '#lib/services/errors.ts';
  import { onPull } from '#lib/stores/returns.ts';

  import { resolve } from '$app/paths';

  import RemoveDevice from './RemoveDevice.svelte';

  /** Your devices (approved screens, 23 Dec 2026; ADR 0175): all in use at once as one person.
   * Adding one is the QR code or three words (ADR 0145); taking one away needs the 24 words. */
  let rows = $state.raw<DeviceRow[] | null>(null);
  let removing = $state.raw<DeviceRow | null>(null);
  let status = $state('');
  let error = $state('');

  async function load(): Promise<void> {
    try {
      rows = await myDevices();
      error = '';
    } catch (e) {
      error = explain(e);
    }
  }

  $effect(() => {
    void load();
    return onPull(load);
  });
</script>

<section class="settings-section" id="settings-devices">
  <h2>{t('Devices')}</h2>
  <p class="section-intro">
    {t('You can use all of these at once. People see one of you, and you have one vote.')}
  </p>
  <div class="card stack flush">
    {#each rows ?? [] as row (row.id)}
      <div class="set-row set-action device-row">
        <span class="set-row-label">
          {row.name}
          <small>{lastUsed(row)}</small>
        </span>
        {#if row.this}
          <span class="device-this">{t('This one')}</span>
        {:else}
          <button
            class="device-remove"
            type="button"
            aria-label={t('Remove {device}', { device: row.name })}
            onclick={() => (removing = row)}>{t('Remove')}</button
          >
        {/if}
      </div>
    {:else}
      {#if !error}<p class="device-wait" role="status">{t('Finding your devices…')}</p>{/if}
    {/each}
    <!-- ADR 0145: by QR or three words. -->
    <a class="set-row set-action link-row" href={resolve('/link-device')}>
      <span class="set-row-label">
        {t('Add a device')}
        <small>{t('Scan its code or type its three words.')}</small>
      </span>
      <span class="set-pill">{t('Open')}</span>
    </a>
  </div>
  {#if error || status}
    <p class:profile-image-error={!!error} class:bio-saved={!error}>{error || status}</p>
  {/if}
</section>

{#if removing}
  <RemoveDevice
    row={removing}
    others={(rows ?? []).filter((r) => r.via.includes(removing?.id ?? ''))}
    onClose={() => (removing = null)}
    onDone={(name) => {
      removing = null;
      status = t('{device} was removed.', { device: name });
      void load();
    }}
  />
{/if}
