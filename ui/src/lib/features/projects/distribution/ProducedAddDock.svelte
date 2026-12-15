<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import AddMenu from '#lib/components/governance/AddMenu.svelte';
  import PhaseWorkToolbar from '#lib/components/governance/PhaseWorkToolbar.svelte';

  import { takePartAdds } from '../phases/takePartAdds.ts';

  /**
   * The Take part dock's + on the Produced tab (walkthrough, owner 9 Dec): the same Add ▾ as
   * the Activities tab's calendar (Activity, Produced for distribution), which is hidden here.
   */
  let {
    canCreate,
    onActivity,
    produced,
  }: { canCreate: boolean; onActivity: () => void; produced: (() => void) | null } = $props();

  const items = $derived([
    ...(canCreate
      ? [
          {
            id: 'activity',
            glyph: '+',
            label: t('Activity'),
            detail: t('A session, shift or task people can sign up for.'),
            onSelect: onActivity,
          },
        ]
      : []),
    ...(takePartAdds(null, produced) ?? []),
  ]);
</script>

{#if items.length}
  <PhaseWorkToolbar>
    <AddMenu {items} single={t('Add what was made')} />
  </PhaseWorkToolbar>
{/if}
