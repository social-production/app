<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import SettingSwitch from '#lib/components/settings/SettingSwitch.svelte';
  import { LINK_KIND_LABELS, type LinkKind } from '#lib/domain/linkWeb.ts';
  import { mapLinks, setLinkKind, setLinksOn, setPastLinks } from '#lib/stores/mapLinks.svelte.ts';
  import '#lib/components/styles/ux/settingrows.css';
  import '#lib/components/styles/ux/maplinks.css';

  /** The map filters' Links section (ADR 0154): the switch, which kinds, and past links. */
  const moved: LinkKind[] = ['lent', 'used', 'produce', 'fund'];
  const prefs = $derived(mapLinks.prefs);
</script>

<section class="links-filters">
  <SettingSwitch
    label={t('Links')}
    note={t('Draw lines between linked things')}
    checked={prefs.on}
    onToggle={() => setLinksOn(!prefs.on)}
  />
  {#if prefs.on}
    <div class="links-group">
      <label class="links-row links-row-head">
        <i class="links-swatch solid" aria-hidden="true"></i>
        <span>{t('Voted links')}<small>{t('Members voted to link them')}</small></span>
        <input
          type="checkbox"
          checked={prefs.kinds.voted}
          onchange={(e) => setLinkKind('voted', e.currentTarget.checked)}
        />
      </label>
    </div>
    <div class="links-group">
      <p class="links-row links-row-head">
        <i class="links-swatch dashed" aria-hidden="true"></i>
        <span
          >{t('Automatic links')}<small
            >{t('Made when things move, with an arrow showing which way')}</small
          ></span
        >
      </p>
      {#each moved as kind (kind)}
        <label class="links-row">
          <span>{t(LINK_KIND_LABELS[kind])}</span>
          <input
            type="checkbox"
            checked={prefs.kinds[kind]}
            onchange={(e) => setLinkKind(kind, e.currentTarget.checked)}
          />
        </label>
      {/each}
    </div>
    <SettingSwitch
      label={t('Show past links')}
      note={t('Severed links and returned loans, faded')}
      checked={prefs.past}
      onToggle={() => setPastLinks(!prefs.past)}
    />
  {/if}
</section>
