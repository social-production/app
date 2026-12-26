<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import ToolbarIcon from '#lib/components/icons/ToolbarIcon.svelte';
  import { removedLabel, type Moderation } from '#lib/domain/moderation.ts';

  import { resolve } from '$app/paths';

  import '#lib/components/styles/ux/takedowns.css';

  /**
   * What stands in for something that was removed. When a moderator did it alone (child abuse
   * only, ADR 0184), it says so, why, and where anyone can read who and when; otherwise members'
   * votes did, and it keeps web's "Removed for …" (ADR 0071). `small` fits a chat bubble.
   */
  let { moderation, small = false }: { moderation?: Moderation | undefined; small?: boolean } =
    $props();

  const activity = `${resolve('/platform')}?board=activity`;
</script>

{#if !moderation?.removal}
  {#if small}<span class="removed-plain">{removedLabel(moderation?.report?.reason)}</span>
  {:else}<p class="tab-loading">{removedLabel(moderation?.report?.reason)}</p>{/if}
{:else if small}
  <span class="removed-plain">
    {t('Removed by a moderator')} · {t('Reason: child abuse')} ·
    <a href={activity}>{t('See who and when')}</a>
  </span>
{:else}
  <div class="removed-note">
    <ToolbarIcon name="shield" />
    <div>
      <b>{t('Removed by a moderator')}</b>
      <span>
        {t('Reason: child abuse')}.
        <a href={activity}
          >{t('Members can see who removed it and when under Platform › Moderators › Activity.')}</a
        >
      </span>
    </div>
  </div>
{/if}
