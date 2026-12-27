<script lang="ts">
  import AccountGate from '#lib/features/account/AccountGate.svelte';
  import ScopePage from '#lib/features/projects/scopes/ScopePage.svelte';

  import { page } from '$app/state';

  const board = $derived(page.url.searchParams.get('board'));
</script>

<!-- web's /platform: the Platform channel's scope page; `?board=1` opens the moderators,
     `?board=activity` what they did. -->
<AccountGate guests>
  <ScopePage
    kind="channel"
    slug="platform"
    board={board === '1' || board === 'activity'}
    activity={board === 'activity'}
  />
</AccountGate>
