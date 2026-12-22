<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { SHARE_RULES, toggleMethod, type ShareForm } from '#lib/domain/distribution.ts';
  import ChoiceRows from '#lib/components/create/ChoiceRows.svelte';
  import SettingSwitch from '#lib/components/settings/SettingSwitch.svelte';

  import '#lib/components/styles/ux/share.css';

  /** A distribution plan's methods (ADR 0141, owner 9 Dec): tick every way this project may
   * share. No item and no amount: each batch made during Activity picks one of these. Rotation
   * breaks a lottery's ties. */
  let { share = $bindable() }: { share: ShareForm } = $props();

  // A queue, dice, an equal split, a shelter and a van.
  const ICONS = {
    first_come: 'M4 7h10M4 12h7M4 17h4M17 5v14M14 16l3 3 3-3',
    lottery: 'M4 4h16v16H4zM9 9h.01M15 15h.01M15 9h.01M9 15h.01',
    equal_shares: 'M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16M12 4v16M4 12h16',
    commons: 'M4 19V7l8-4 8 4v12M9 19v-6h6v6',
    deliver:
      'M3 6h11v10H3zM14 10h4l3 3v3h-7M7 19a2 2 0 1 0 0-4a2 2 0 0 0 0 4M17 19a2 2 0 1 0 0-4a2 2 0 0 0 0 4',
  } as const;
</script>

<ChoiceRows
  values={share.methods}
  ariaLabel={t('Distribution methods')}
  options={SHARE_RULES.map((r) => ({
    value: r.value,
    label: t(r.label),
    hint: t(r.hint),
    icon: ICONS[r.value],
  }))}
  onChange={(rule) => (share = toggleMethod(share, rule))}
/>

{#if share.methods.includes('lottery')}
  <div class="share-fields">
    <SettingSwitch
      label={t('Rotation breaks ties')}
      note={t('Whoever missed out at the last hand-out is drawn first.')}
      checked={share.rotation}
      onToggle={() => (share.rotation = !share.rotation)}
    />
  </div>
{/if}
<p class="helper-copy">
  {t(
    'Tick none if it’s simply published, or said in the description. Still to talk about: by need, and standing orders. Nothing is priced or weighted by hours worked.',
  )}
</p>
