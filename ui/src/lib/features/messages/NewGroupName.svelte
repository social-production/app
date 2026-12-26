<script lang="ts">
  import { t, plural } from '#lib/i18n/index.ts';
  import AvatarBadge from '#lib/components/icons/AvatarBadge.svelte';
  import GroupsIcon from '#lib/components/icons/GroupsIcon.svelte';
  import { LeaveGuard } from '#lib/components/actions/leaveGuard.svelte.ts';
  import LeaveDialog from '#lib/components/overlay/LeaveDialog.svelte';
  import StepButtons from '#lib/components/overlay/StepButtons.svelte';
  import type { Contact } from '#lib/domain/messages.ts';
  import PlaceStanding from '#lib/components/people/PlaceStanding.svelte';
  import { clashingNames, pickerName } from '#lib/domain/personLine.ts';
  import { cachedPerson } from '#lib/services/people.ts';

  /** New group's last step, as Telegram's: name the group, see who is in it, create it. */
  interface Props {
    members: Contact[];
    /** Back to choosing people. */
    onBack: () => void;
    /** The ×: out of making a group. */
    onClose: () => void;
    onCreate: (members: Contact[], title: string) => Promise<void>;
  }

  let { members, onBack, onClose, onCreate }: Props = $props();

  const guard = new LeaveGuard();
  let title = $state('');
  let creating = $state(false);
  let error = $state('');

  async function create(): Promise<void> {
    if (creating) return;
    if (!title.trim()) {
      error = t('Give the group a name.');
      return;
    }
    creating = true;
    error = '';
    try {
      await onCreate(members, title.trim());
    } catch (e) {
      error = e instanceof Error ? e.message : t('The group could not be created.');
    } finally {
      creating = false;
    }
  }
</script>

<div class="new-message" {@attach guard.watch}>
  <header class="new-message-head">
    <button
      class="round-back"
      type="button"
      aria-label={t('Close')}
      title={t('Close')}
      disabled={creating}
      onclick={() => guard.leave(onClose)}><span aria-hidden="true">×</span></button
    >
    <div class="new-message-title">
      <h1>{t('New group')}</h1>
      <p>{plural(members.length, '{n} member', '{n} members')}</p>
    </div>
  </header>

  <form
    class="group-name"
    onsubmit={(event) => {
      event.preventDefault();
      void create();
    }}
  >
    <span class="group-glyph"><GroupsIcon /></span>
    <!-- The edit page's name card (owner, 2026-11-25: "Edit is better"). -->
    <label class="group-name-card">
      <span>{t('Group name')}</span>
      <input bind:value={title} type="text" maxlength="200" {@attach (node) => node.focus()} />
    </label>
  </form>
  {#if error}<p class="new-message-note error" role="alert">{error}</p>{/if}
  {#if creating}<p class="new-message-note">{t('Creating the group…')}</p>{/if}

  <div class="new-message-list">
    {#each members as person (person.agent)}
      <div class="person-row">
        <span class="person-face"
          ><AvatarBadge size="md" name={person.name} agent={person.agent} /></span
        >
        <span class="person-copy">
          <strong>{pickerName(person, clashingNames(members))}</strong>
          <small><PlaceStanding agent={person.agent} load={cachedPerson} /></small>
        </span>
      </div>
    {/each}
  </div>

  <div class="new-message-steps">
    <StepButtons
      next={creating ? t('Creating...') : t('Create group')}
      disabled={creating}
      onNext={() => void create()}
      backDisabled={creating}
      {onBack}
    />
  </div>
</div>

<LeaveDialog {guard} />
