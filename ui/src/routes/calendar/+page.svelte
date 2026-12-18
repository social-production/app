<script lang="ts">
  import AccountGate from '#lib/features/account/AccountGate.svelte';
  import CalendarPage from '#lib/features/calendar/CalendarPage.svelte';
</script>

<AccountGate>
  <CalendarPage />
</AccountGate>
