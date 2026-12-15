<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { resolve } from '$app/paths';
  import type { ManagerRow } from '#lib/services/networkAssets.ts';

  /**
   * The Commons management tab of More › Assets: each project that keeps assets for the network,
   * the holding body behind it, and how many assets and funds it has. A row opens its Assets tab.
   */
  let { managers }: { managers: ManagerRow[] } = $props();
</script>

{#if managers.length}
  <table class="as-table nat-table">
    <thead>
      <tr>
        <th>{t('Project')}</th>
        <th class="wide">{t('Legal holder')}</th>
        <th class="num">{t('Commons')}</th>
        <th class="num">{t('Funds')}</th>
      </tr>
    </thead>
    <tbody>
      {#each managers as m (m.id)}
        <tr>
          <td>
            <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- resolved, plus a query -->
            <a class="assets-link" href={`${resolve('/projects/[id]', { id: m.id })}?tab=assets`}
              >{m.title}</a
            >
            <small class="narrow">{m.body.legalName}</small>
          </td>
          <td class="wide soft">{m.body.legalName}</td>
          <td class="num">{m.assets}</td>
          <td class="num">{m.funds}</td>
        </tr>
      {/each}
    </tbody>
  </table>
{:else}
  <p class="assets-soft">
    {t(
      'None yet. An approved holding body opens one from its page, and its members look after what it holds.',
    )}
  </p>
{/if}
