<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import ToolbarIcon from '#lib/components/icons/ToolbarIcon.svelte';

  import '#lib/components/styles/ux/takedowns.css';

  /**
   * What stands in for an item enough people reported for child abuse, before a moderator decides
   * (ADR 0184). Nobody can uncover it here, also those who still have to vote. `small` fits a
   * chat bubble or a card.
   */
  let { small = false }: { small?: boolean } = $props();
</script>

{#if small}
  <span class="removed-plain">{t('Hidden: reported for child abuse')}</span>
{:else}
  <div class="removed-note">
    <ToolbarIcon name="shield" />
    <div>
      <b>{t('Hidden: reported for child abuse')}</b>
      <span>
        {t(
          'Enough people reported it, so its words and pictures are hidden. You can vote on the report without seeing them.',
        )}
      </span>
    </div>
  </div>
{/if}
