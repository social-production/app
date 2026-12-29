<script lang="ts">
  import AccountGate from '#lib/features/account/AccountGate.svelte';
  import NotificationsPage from '#lib/features/notifications/NotificationsPage.svelte';
  import { hasKeptNotifications } from '#lib/stores/notifications.svelte.ts';
</script>

<AccountGate early={hasKeptNotifications}>
  <NotificationsPage />
</AccountGate>
