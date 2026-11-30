<script lang="ts">
  import AccountGate from '#lib/features/account/AccountGate.svelte';
  import MessagesPage from '#lib/features/messages/MessagesPage.svelte';
  import ProjectMembers from '#lib/features/projects/members/ProjectMembers.svelte';
</script>

<!-- A project chat's member count opens the project's own member page. -->
<AccountGate>
  <MessagesPage>
    {#snippet membersPage(id: string, close: () => void)}
      <ProjectMembers {id} onClose={close} />
    {/snippet}
  </MessagesPage>
</AccountGate>
