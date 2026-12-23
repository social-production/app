<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import SegmentedChoice from '#lib/components/SegmentedChoice.svelte';
  import { bytesLabel } from '#lib/domain/network.ts';
  import { explain } from '#lib/services/errors.ts';
  import {
    checkUpdate,
    deviceStorage,
    installUpdate,
    setDeviceStorage,
    type DeviceStorage,
    type UpdateState,
  } from '#lib/services/network.ts';

  /**
   * The Network page's This device tab (mockup B, ADR 0132; ADR 0037's Storage setting): what
   * this desktop holds, how much it keeps, and a "use at most N GB" limit. Saving restarts.
   */
  type Mode = DeviceStorage['mode'];
  let device = $state<DeviceStorage | null>(null);
  let mode = $state<Mode>('slice');
  let limit = $state(20);
  let busy = $state(false);
  let error = $state<string>();

  let update = $state<UpdateState | null>(null);
  let updating = $state(false);

  $effect(() => {
    void checkUpdate().then((u) => (update = u));
  });

  async function runUpdate(): Promise<void> {
    updating = true;
    error = undefined;
    try {
      await installUpdate();
    } catch (e) {
      error = explain(e);
      updating = false;
    }
  }

  $effect(() => {
    void deviceStorage().then((d) => {
      device = d;
      if (!d) return;
      mode = d.mode;
      limit = d.limitGb ?? 20;
    });
  });

  const modes: { value: Mode; label: string }[] = [
    { value: 'light', label: t('Light [storage]') },
    { value: 'slice', label: t('A slice') },
    { value: 'everything', label: t('Everything') },
  ];
  const about: Record<Mode, string> = {
    light: t('Light: only your own data. This desktop asks other nodes for the rest.'),
    slice: t('A slice: your own data and a share of every public space, sized automatically.'),
    everything: t(
      'Everything: a whole copy of every public space and the feed index, so phones nearby can use this desktop.',
    ),
  };
  const limitBytes = $derived(limit * 1024 ** 3);
  const used = $derived(device ? Math.min(100, (device.heldBytes / limitBytes) * 100) : 0);
  const changed = $derived(!!device && (mode !== device.mode || limit !== (device.limitGb ?? 20)));

  async function save(): Promise<void> {
    busy = true;
    error = undefined;
    try {
      await setDeviceStorage(mode, limit);
    } catch (e) {
      error = explain(e);
      busy = false;
    }
  }
</script>

{#if device}
  <section class="net-card">
    <h2>{t('This desktop')}</h2>
    <div class="net-update">
      <p>
        {t('Version {v}', { v: update?.current ?? device.version })}
        {#if update?.enabled && !update.available}· {t('up to date')}{/if}
      </p>
      {#if update?.available}
        <button class="net-save" type="button" disabled={updating} onclick={() => void runUpdate()}>
          {updating ? t('Updating…') : t('Update to {v} and restart', { v: update.available })}
        </button>
      {/if}
    </div>
    <div class="net-meter" aria-hidden="true"><i style={`width: ${used}%`}></i></div>
    <p>
      {t('{used} of {limit} limit', {
        used: bytesLabel(device.heldBytes),
        limit: t('{n} GB', { n: limit }),
      })}
    </p>

    <h3>{t('How much this desktop holds')}</h3>
    {#if device.fixed}
      <p>{t('Set when the app was started; it can’t be changed here.')}</p>
    {:else}
      <SegmentedChoice
        value={mode}
        ariaLabel={t('Storage')}
        options={modes}
        onChange={(m) => (mode = m)}
      />
    {/if}
    <p>{t(about[mode])}</p>

    <label class="net-limit">
      <span>{t('Use at most')} <b>{t('{n} GB', { n: limit })}</b></span>
      <input type="range" min="1" max="200" step="1" bind:value={limit} disabled={device.fixed} />
    </label>
    <p>{t('Your own data and spaces you joined are always kept, whatever the limit.')}</p>
    {#if device.heldBytes > limitBytes}
      <p class="net-warn" role="status">
        {t(
          'This desktop holds more than your limit. While the network is small, every always-on node keeps a full copy; once there are about 30, each keeps a share inside its limit.',
        )}
      </p>
    {:else}
      <p>
        {t(
          'While the network is small, every always-on node keeps a full copy. Once there are about 30, each keeps a share inside its limit and they spread the rest between them.',
        )}
      </p>
    {/if}
    {#if error}<p class="net-error" role="alert">{error}</p>{/if}
    {#if changed}
      <button class="net-save" type="button" disabled={busy} onclick={() => void save()}>
        {busy ? t('Restarting…') : t('Save and restart')}
      </button>
    {/if}
  </section>
{/if}
