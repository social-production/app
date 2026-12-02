<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import AddMenu from '#lib/components/governance/AddMenu.svelte';
  import PhaseWorkToolbar from '#lib/components/governance/PhaseWorkToolbar.svelte';

  /**
   * The Take part dock's + on the Code tab (owner, 2026-12-02): the same Add ▾ as the Activities
   * tab's calendar (Activity, Pull request), which unmounts while Code is showing.
   */
  interface Props {
    canCreate: boolean;
    canPropose: boolean;
    onActivity: () => void;
    onPullRequest: () => void;
  }

  let { canCreate, canPropose, onActivity, onPullRequest }: Props = $props();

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
    ...(canPropose
      ? [
          {
            id: 'pull-request',
            glyph: '⑂',
            label: t('Pull request'),
            detail: t('Propose a change to the code for members to vote on.'),
            onSelect: onPullRequest,
          },
        ]
      : []),
  ]);
</script>

{#if items.length}
  <PhaseWorkToolbar>
    <AddMenu {items} single={t('Add activity')} />
  </PhaseWorkToolbar>
{/if}
