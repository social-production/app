<script lang="ts">
  import AccountGate from '#lib/features/account/AccountGate.svelte';
  import HoldingGuidePage from '#lib/features/assets/HoldingGuidePage.svelte';
</script>

<AccountGate guests>
  <HoldingGuidePage />
</AccountGate>
