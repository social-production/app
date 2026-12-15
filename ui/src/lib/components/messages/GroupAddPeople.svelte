<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import AvatarBadge from '#lib/components/icons/AvatarBadge.svelte';
  import type { Contact } from '#lib/domain/messages.ts';

  /** Add people, on a group's page for its managers: a username search and an Add per person. */
  interface Props {
    members: Contact[];
    search: (query: string) => Promise<Contact[]>;
    /** Resolves `true` once they're in, which clears the search. */
    onAdd: (contact: Contact) => Promise<boolean>;
  }

  let { members, search, onAdd }: Props = $props();
  let adding = $state(false);
  let query = $state('');
  let found = $state<Contact[]>([]);

  $effect(() => {
    const q = query.trim();
    if (!q) {
      found = [];
      return;
    }
    let live = true;
    void search(q).then(
      (list) => live && (found = list),
      () => live && (found = []),
    );
    return () => {
      live = false;
    };
  });

  const addable = $derived(found.filter((c) => !members.some((m) => m.agent === c.agent)));

  async function add(contact: Contact): Promise<void> {
    if (await onAdd(contact)) query = '';
  }
</script>

<button class="group-row group-add" type="button" onclick={() => (adding = !adding)}>
  <span class="group-plus" aria-hidden="true">+</span><span>{t('Add people')}</span>
</button>
{#if adding}
  <div class="group-search">
    <input bind:value={query} placeholder={t('Type a username')} type="text" />
    {#each addable as contact (contact.agent)}
      <div class="group-row">
        <AvatarBadge size="sm" name={contact.name} agent={contact.agent} />
        <b>{contact.name}</b>
        <button class="group-pill-button" type="button" onclick={() => void add(contact)}
          >{t('Add')}</button
        >
      </div>
    {/each}
  </div>
{/if}
