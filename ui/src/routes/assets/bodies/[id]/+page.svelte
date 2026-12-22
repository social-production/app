<script lang="ts">
  import AccountGate from '#lib/features/account/AccountGate.svelte';
  import HoldingBodyPage from '#lib/features/assets/HoldingBodyPage.svelte';
  import ScopeTagsStep from '#lib/features/projects/scopes/ScopeTagsStep.svelte';

  import { page } from '$app/state';
</script>

<!-- A commons management project is tagged like any project: the route lends the body page
     the create flow's channel step (features don't import each other). -->
<AccountGate guests>
  {#key page.params.id}
    <HoldingBodyPage id={page.params.id ?? ''}>
      {#snippet pickTags(tags, onChange)}
        <ScopeTagsStep {tags} {onChange} />
      {/snippet}
    </HoldingBodyPage>
  {/key}
</AccountGate>
