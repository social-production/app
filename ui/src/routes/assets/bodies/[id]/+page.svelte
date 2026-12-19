<script lang="ts">
  import AccountGate from '#lib/features/account/AccountGate.svelte';
  import HoldingBodyPage from '#lib/features/assets/HoldingBodyPage.svelte';

  import { page } from '$app/state';
</script>

<AccountGate guests>
  {#key page.params.id}
    <HoldingBodyPage id={page.params.id ?? ''} />
  {/key}
</AccountGate>
