<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import SettingSwitch from '#lib/components/settings/SettingSwitch.svelte';
  import { explain } from '#lib/services/errors.ts';
  import { setStartsWithComputer, startsWithComputer } from '#lib/services/network.ts';

  /** Network › This device, desktop only (ADR 0168): off until someone turns it on. */
  let on = $state<boolean | null>(null);
  let busy = $state(false);
  let error = $state<string>();

  $effect(() => {
    void startsWithComputer().then((s) => (on = s));
  });

  async function toggle(): Promise<void> {
    busy = true;
    error = undefined;
    try {
      await setStartsWithComputer(!on);
      on = await startsWithComputer();
    } catch (e) {
      error = explain(e);
    } finally {
      busy = false;
    }
  }
</script>

{#if on !== null}
  <section class="net-card settings-scope help-start">
    <SettingSwitch
      label={t('Start when I turn on this computer')}
      note={t(
        'Opens quietly in the background, so you keep helping without thinking about it. A small icon near the clock opens or stops it.',
      )}
      checked={on}
      disabled={busy}
      onToggle={() => void toggle()}
    />
    {#if error}<p class="net-error" role="alert">{error}</p>{/if}
  </section>
{/if}
