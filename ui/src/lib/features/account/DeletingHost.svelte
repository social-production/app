<script lang="ts">
  import { untrack } from 'svelte';

  import DeletingScreen from '#lib/components/account/DeletingScreen.svelte';
  import { connection } from '#lib/stores/connection.svelte.ts';
  import { deleteRequest } from '#lib/stores/deleteRequest.svelte.ts';

  import { deleting } from './deleting.svelte.ts';

  /** Shows an account being deleted over the app, and carries on with one that was interrupted.
   * Signing out has its own dialogs (LeaveDialogs), so it steps aside then. */
  $effect(() => {
    const current = connection.current;
    if (current.status === 'connected') untrack(() => void deleting.resume(current.agent));
  });
  $effect(() => {
    const { agent } = deleteRequest;
    if (!agent) return;
    deleteRequest.agent = '';
    untrack(() => void deleting.start(agent));
  });
</script>

{#if deleting.step && deleting.step !== 'leaving'}
  <DeletingScreen
    step={deleting.step}
    {...deleting.taken}
    error={deleting.error}
    onAgain={() => void deleting.again()}
    onCloseAnyway={() => void deleting.closeAnyway()}
  />
{/if}
