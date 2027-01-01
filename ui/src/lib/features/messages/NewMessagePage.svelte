<script lang="ts">
  import Loading from '#lib/components/loading/Loading.svelte';
  import { t } from '#lib/i18n/index.ts';
  import AvatarBadge from '#lib/components/icons/AvatarBadge.svelte';
  import GroupsIcon from '#lib/components/icons/GroupsIcon.svelte';
  import StepButtons from '#lib/components/overlay/StepButtons.svelte';
  import type { Contact } from '#lib/domain/messages.ts';
  import PlaceStanding from '#lib/components/people/PlaceStanding.svelte';
  import { clashingNames, pickerName } from '#lib/domain/personLine.ts';
  import { cachedPerson } from '#lib/services/people.ts';

  import NewGroupName from './NewGroupName.svelte';

  /**
   * New message as Telegram does it (owner, 2026-11-14): a full page, not a form. A "New
   * group" row, then everyone as rows; tapping a person opens the chat with them. New group
   * uses the same list: tapping ticks a person and adds a chip, Next goes on to name the group
   * and create it (ADR 0192).
   */
  interface Props {
    group: boolean;
    people: () => Promise<Contact[]>;
    onBack: () => void;
    onPerson: (person: Contact) => void;
    onGroup: () => void;
    /** Creates the group; a thrown error is shown and keeps the choices. */
    onCreate: (members: Contact[], title: string) => Promise<void>;
  }

  const AGAIN_MS = 5_000;

  let { group, people, onBack, onPerson, onGroup, onCreate }: Props = $props();

  let everyone = $state<Contact[] | null>(null);
  let failed = $state(false);
  let query = $state('');
  let chosen = $state<Contact[]>([]);
  let naming = $state(false);

  const clashes = $derived(clashingNames(everyone ?? []));
  const shown = $derived.by(() => {
    const needle = query.trim().toLowerCase();
    return (everyone ?? [])
      .filter((c) => c.name.toLowerCase().includes(needle))
      .sort((a, b) => a.name.localeCompare(b.name));
  });
  const isChosen = (c: Contact): boolean => chosen.some((m) => m.agent === c.agent);

  function load(): void {
    failed = false;
    people().then(
      (list) => (everyone = list),
      () => (failed = true),
    );
  }
  $effect(load);
  // Nobody of that name: they may have joined just now, so keep looking.
  $effect(() => {
    if (!everyone || !query.trim() || shown.length > 0) return;
    const again = setTimeout(load, AGAIN_MS);
    return () => clearTimeout(again);
  });

  // Leaving New group forgets its choices.
  $effect(() => {
    if (!group) {
      chosen = [];
      naming = false;
    }
  });

  function tap(c: Contact): void {
    if (!group) return onPerson(c);
    chosen = isChosen(c) ? chosen.filter((m) => m.agent !== c.agent) : [...chosen, c];
    query = '';
  }
</script>

{#if group && naming}
  <NewGroupName members={chosen} onBack={() => (naming = false)} onClose={onBack} {onCreate} />
{:else}
  <div class="new-message">
    <header class="new-message-head">
      <!-- New group is a form, with a × to leave it; New message is a page, with an arrow. -->
      <button
        class="round-back"
        type="button"
        aria-label={group ? t('Close') : t('Back')}
        title={group ? t('Close') : t('Back')}
        onclick={onBack}
      >
        {#if group}<span aria-hidden="true">×</span>{:else}<svg
            class="flip"
            aria-hidden="true"
            viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" /></svg
          >{/if}
      </button>
      <div class="new-message-title">
        <h1>{group ? t('New group') : t('New message')}</h1>
        {#if group}<p>{t('{n} selected', { n: chosen.length })}</p>{/if}
      </div>
    </header>

    {#if group && chosen.length > 0}
      <div class="new-message-chips" aria-label={t('Selected people')}>
        {#each chosen as member (member.agent)}
          <button
            class="person-chip"
            type="button"
            aria-label={t('Remove {name}', { name: member.name })}
            onclick={() => tap(member)}
          >
            <AvatarBadge size="sm" name={member.name} />
            <span>{member.name}</span>
          </button>
        {/each}
      </div>
    {/if}

    <label class="new-message-search">
      <svg aria-hidden="true" viewBox="0 0 24 24">
        <circle cx="11" cy="11" r="6" /><path d="m20 20-4.5-4.5" />
      </svg>
      <input
        bind:value={query}
        type="search"
        aria-label={t('Search people')}
        placeholder={group ? t('Who would you like to add?') : t('Search')}
      />
    </label>

    <div class="new-message-list">
      {#if !group && !query.trim()}
        <button class="person-row group-row" type="button" onclick={onGroup}>
          <span class="group-glyph"><GroupsIcon /></span>
          <span class="person-copy"><strong>{t('New group')}</strong></span>
        </button>
      {/if}
      {#if failed}
        <p class="new-message-note">
          {t('People could not be loaded.')}
          <button type="button" onclick={load}>{t('Try again')}</button>
        </p>
      {:else if everyone === null}
        <Loading />
      {:else if shown.length === 0}
        <p class="new-message-note">
          {query.trim() ? t('No matches.') : t('Nobody else is here yet.')}
        </p>
      {:else}
        {#each shown as person (person.agent)}
          {@const ticked = group && isChosen(person)}
          <button
            class="person-row"
            type="button"
            aria-pressed={group ? ticked : undefined}
            onclick={() => tap(person)}
          >
            <span class="person-face">
              <AvatarBadge size="md" name={person.name} />
              {#if ticked}
                <span class="person-tick" aria-hidden="true">
                  <svg viewBox="0 0 24 24"><path d="m6 12.5 4 4 8-9" /></svg>
                </span>
              {/if}
            </span>
            <span class="person-copy">
              <strong>{pickerName(person, clashes)}</strong>
              <small><PlaceStanding agent={person.agent} load={cachedPerson} /></small>
            </span>
          </button>
        {/each}
      {/if}
    </div>

    {#if group}
      <div class="new-message-steps">
        <StepButtons
          next={t('Next')}
          disabled={chosen.length === 0}
          onNext={() => (naming = true)}
        />
      </div>
    {/if}
  </div>
{/if}
