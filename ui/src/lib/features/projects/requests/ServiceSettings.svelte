<script lang="ts">
  import type { DetailState } from '../detail/detailState.svelte.ts';
  import RequestSettingsSheet from './RequestSettingsSheet.svelte';
  import { requestSettingsOf, serviceMenu } from './serviceMenu.svelte.ts';
  import { ServiceRequestsState } from './serviceRequestsState.svelte.ts';

  import '#lib/components/styles/service-requests.css';

  /** A collective service's Request settings, a change the members vote on (ADR 0089). It sits
   * on the project page itself, so it opens at once from any tab and any phase. */
  let { detail }: { detail: DetailState } = $props();

  // Only its settings form is used here, so it reads no requests (no viewer to read them for).
  // svelte-ignore state_referenced_locally
  const state = new ServiceRequestsState(
    detail.id,
    () => '',
    () => false,
  );
  const mine = $derived(
    !!detail.project?.amMember && detail.project.charter?.mode === 'collective-service',
  );
  const current = $derived(requestSettingsOf(detail.project));

  $effect(() => {
    if (!serviceMenu.open) return;
    serviceMenu.open = false;
    state.openSettings(current);
  });

  async function save(): Promise<void> {
    if (await state.saveSettings()) await detail.load();
  }
</script>

{#if mine}
  <RequestSettingsSheet {state} {current} vote onSave={() => void save()} />
{/if}
