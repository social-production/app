<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import OverlaySheet from '#lib/components/overlay/OverlaySheet.svelte';
  import { NEAR_DISTANCES, type NearSettings } from '#lib/domain/nearSettings.ts';

  /** What "near me" adds to your calendar (ADR 0155): how far from your starting place, which
   * public things, and what your channels and communities have on wherever it is. */
  interface Props {
    open: boolean;
    settings: NearSettings;
    /** Your starting place's name, or null when none is set (the map's centre is used). */
    area: string | null;
    onChange: (change: Partial<NearSettings>) => void;
    onClose: () => void;
  }

  let { open, settings, area, onChange, onClose }: Props = $props();

  const kinds = $derived([
    { key: 'events', label: t('Events and meetups'), on: settings.events },
    { key: 'activities', label: t('Project sessions'), on: settings.activities },
    { key: 'help', label: t('Help requests'), on: settings.help },
    { key: 'scopes', label: t('My channels and communities'), on: settings.scopes },
  ] as const);
</script>

<OverlaySheet
  {open}
  title={t('What’s on near me')}
  rootClass="setting-sheet cal-near-sheet"
  {onClose}
>
  <label class="cal-near-row">
    <span>{t('Show it in my calendar')}</span>
    <input
      type="checkbox"
      class="cal-check"
      checked={settings.on}
      onchange={() => onChange({ on: !settings.on })}
    />
    <i class="cal-switch" class:on={settings.on} aria-hidden="true"><b></b></i>
  </label>

  <p class="cal-near-label">{t('How far')}</p>
  <p class="cal-near-note">
    {area
      ? t('From {area}, your starting place.', { area })
      : t('From the map’s centre. Set a starting place in Settings.')}
  </p>
  <div class="cal-near-chips" role="group" aria-label={t('How far')}>
    {#each NEAR_DISTANCES as km (km)}
      <button
        type="button"
        class:on={settings.km === km}
        aria-pressed={settings.km === km}
        onclick={() => onChange({ km })}>{t('{n} km', { n: km })}</button
      >
    {/each}
  </div>

  <p class="cal-near-label">{t('Show')}</p>
  {#each kinds as k (k.key)}
    <label class="cal-near-row">
      <span>
        {k.label}
        {#if k.key === 'scopes'}<small>{t('Their dated posts, wherever they are')}</small>{/if}
      </span>
      <input
        type="checkbox"
        class="cal-check"
        checked={k.on}
        onchange={() => onChange({ [k.key]: !k.on })}
      />
      <i class="cal-switch" class:on={k.on} aria-hidden="true"><b></b></i>
    </label>
  {/each}
</OverlaySheet>
