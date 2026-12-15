<script lang="ts">
  import { isEvent } from '#lib/domain/projects.ts';
  import { eventInvites, type EventInvite } from '#lib/services/eventInvites.ts';

  import { DetailState } from '../detail/detailState.svelte.ts';
  import MembersPage from './MembersPage.svelte';

  /**
   * The project's member page opened from somewhere other than the project (a project chat in
   * Messages): reads the project by its page id, then shows the same `MembersPage` as the
   * project's own Members button (owner, 2026-12-01).
   */
  let { id, onClose }: { id: string; onClose: () => void } = $props();

  // The caller keys this per project, so reading `id` once is intended.
  // svelte-ignore state_referenced_locally
  const detail = new DetailState(id);
  let invites = $state<EventInvite[]>([]);
  const event = $derived(isEvent(detail.project?.charter?.mode));

  $effect(() => {
    void detail.open();
  });

  $effect(() => {
    if (!event) return;
    void eventInvites(id).then(
      (found) => (invites = found),
      () => undefined,
    );
  });
</script>

<MembersPage {detail} invites={event ? invites : null} {onClose} />
