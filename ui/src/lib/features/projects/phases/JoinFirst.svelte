<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import ConfirmDialog from '#lib/components/overlay/ConfirmDialog.svelte';

  import type { ActivitiesState } from './activitiesState.svelte.ts';
  import type { DetailState } from '../detail/detailState.svelte.ts';

  /** Everyone sees Join on a role; only members take one, so a non-member is asked to join
   * the project first, and one tap does both (owner, 2026-12-15). */
  let { state, detail }: { state: ActivitiesState; detail: DetailState } = $props();

  async function joinThenTake(yes: boolean): Promise<void> {
    const wanted = state.joinFirst;
    state.joinFirst = null;
    if (!yes || !wanted) return;
    await detail.toggleJoin();
    if (detail.project?.amMember) await state.commit(wanted.activity, wanted.role, wanted.ticked);
  }
</script>

<ConfirmDialog
  open={!!state.joinFirst}
  title={t('Join {name} first?', { name: detail.project?.charter?.title ?? t('this project') })}
  body={t('Only members take roles. You can leave any time.')}
  confirmLabel={t('Join and take the role')}
  onSettle={(yes) => void joinThenTake(yes)}
/>
