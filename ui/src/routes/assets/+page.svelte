<script lang="ts">
  import AccountGate from '#lib/features/account/AccountGate.svelte';
  import AssetsPage from '#lib/features/assets/AssetsPage.svelte';
</script>

<AccountGate guests>
  <AssetsPage />
</AccountGate>
