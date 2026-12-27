<script lang="ts">
  import AccountGate from '#lib/features/account/AccountGate.svelte';
  import UrgentPage from '#lib/features/urgent/UrgentPage.svelte';
</script>

<!-- Child abuse reports waiting for a moderator (ADR 0184). -->
<AccountGate>
  <UrgentPage />
</AccountGate>
