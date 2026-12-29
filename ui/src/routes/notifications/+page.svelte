<script lang="ts">
  import AccountGate from '#lib/features/account/AccountGate.svelte';
  import NotificationsPage from '#lib/features/notifications/NotificationsPage.svelte';
  import { hasKeptNotifications } from '#lib/features/notifications/keptList.ts';
</script>

<AccountGate early={hasKeptNotifications}>
  <NotificationsPage />
</AccountGate>
