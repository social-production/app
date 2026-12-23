<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import PillChoice from '#lib/components/PillChoice.svelte';
  import { LINK_GROUPS } from '#lib/domain/linkWeb.ts';
  import { mapLinks, setLinkKind, setLinksOn, setPastLinks } from '#lib/stores/mapLinks.svelte.ts';
  import '#lib/components/styles/ux/maplinks.css';

  /**
   * The map filters' Links section (ADR 0154), styled like the sections above it (owner,
   * 19 Dec): Hidden or Shown; then which kinds, each chip with its line's look; then past links.
   */
  const prefs = $derived(mapLinks.prefs);
</script>

<section class="links-filters">
  <h3>{t('Links')}</h3>
  <PillChoice
    value={prefs.on ? 'on' : 'off'}
    ariaLabel={t('Links on the map')}
    options={[
      { value: 'off', label: t('Hidden') },
      { value: 'on', label: t('Shown') },
    ]}
    onChange={(v) => setLinksOn(v === 'on')}
  />
  {#if prefs.on}
    <p class="links-hint">
      {t(
        'A line shows when both its pins are on screen. Solid: members voted. Dashed: things moved, with an arrow.',
      )}
    </p>
    <div class="pill-choice" role="group" aria-label={t('Which links')}>
      {#each LINK_GROUPS as g (g.label)}
        {@const on = g.kinds.some((k) => prefs.kinds[k])}
        <button
          type="button"
          aria-pressed={on}
          class:on
          onclick={() => g.kinds.forEach((k) => setLinkKind(k, !on))}
          ><i class="links-swatch" class:dashed={!g.kinds.includes('voted')} aria-hidden="true"
          ></i>{t(g.label)}</button
        >
      {/each}
    </div>
    <PillChoice
      value={prefs.past ? 'past' : 'current'}
      ariaLabel={t('Past links')}
      options={[
        { value: 'current', label: t('Current only') },
        { value: 'past', label: t('Include past') },
      ]}
      onChange={(v) => setPastLinks(v === 'past')}
    />
  {/if}
</section>
