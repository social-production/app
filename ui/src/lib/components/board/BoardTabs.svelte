<script lang="ts">
  import { t } from '#lib/i18n/index.ts';

  import '#lib/components/styles/ux/takedowns.css';

  /** The Moderators sheet's People | Activity row (ADR 0184). */
  let { tab = $bindable() }: { tab: 'people' | 'activity' } = $props();
</script>

<div class="board-tabs" role="tablist" aria-label={t('Moderators')}>
  <button role="tab" type="button" aria-selected={tab === 'people'} onclick={() => (tab = 'people')}
    >{t('People')}</button
  >
  <button
    role="tab"
    type="button"
    aria-selected={tab === 'activity'}
    onclick={() => (tab = 'activity')}>{t('Activity [log]')}</button
  >
</div>
