<script lang="ts">
  import AccountGate from '#lib/features/account/AccountGate.svelte';
  import { hasPageCopy } from '#lib/features/projects/detail/pageCopy.ts';
  import ProjectDetail from '#lib/features/projects/detail/ProjectDetail.svelte';

  import { page } from '$app/state';
</script>

<AccountGate guests early={() => hasPageCopy(page.params.id ?? '')}>
  {#key page.params.id}
    <ProjectDetail id={page.params.id ?? ''} />
  {/key}
</AccountGate>
