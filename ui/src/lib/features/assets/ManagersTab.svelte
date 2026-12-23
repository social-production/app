<script lang="ts">
  import { plural, t } from '#lib/i18n/index.ts';
  import { resolve } from '$app/paths';
  import CategoryIcon from '#lib/components/assets/CategoryIcon.svelte';
  import type { ManagerRow } from '#lib/services/networkAssets.ts';

  /**
   * The Groups tab of More › Assets: each project that keeps assets for the network,
   * the holding body behind it, and how many assets and funds it has. A row opens its Assets tab.
   */
  let { managers }: { managers: ManagerRow[] } = $props();
</script>

{#if managers.length}
  <p class="assets-soft">{t('Projects that look after commons for the network.')}</p>
  <ul class="thing-list">
    {#each managers as m (m.id)}
      <li>
        <a class="thing-row" href={`${resolve('/projects/[id]', { id: m.id })}?tab=assets`}>
          <CategoryIcon category="space" />
          <span class="thing-copy">
            <b>{m.title}</b>
            <small
              >{plural(m.assets, '{n} thing', '{n} things')} · {plural(
                m.funds,
                '{n} fund',
                '{n} funds',
              )}</small
            >
            {#if m.body.legalName !== m.title}<small>{t('Legal holder')}: {m.body.legalName}</small
              >{/if}
          </span>
          <svg class="thing-go flip" viewBox="0 0 24 24" aria-hidden="true"
            ><path d="m9 6 6 6-6 6" /></svg
          >
        </a>
      </li>
    {/each}
  </ul>
{:else}
  <p class="assets-soft">
    {t(
      'None yet. An approved holding body opens one from its page. Anyone can join it and help look after the things.',
    )}
  </p>
{/if}
