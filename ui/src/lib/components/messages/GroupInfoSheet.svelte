<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { LeaveGuard } from '#lib/components/actions/leaveGuard.svelte.ts';
  import ConfirmDialog from '#lib/components/overlay/ConfirmDialog.svelte';
  import LeaveDialog from '#lib/components/overlay/LeaveDialog.svelte';
  import StepButtons from '#lib/components/overlay/StepButtons.svelte';
  import { resolve } from '$app/paths';
  import { GROUP_TITLE_MAX, type Contact } from '#lib/domain/messages.ts';
  import GroupAddPeople from './GroupAddPeople.svelte';
  import GroupFace from './GroupFace.svelte';
  import LeaveGroupDialog from './LeaveGroupDialog.svelte';
  import GroupMemberRow from './GroupMemberRow.svelte';
  import '#lib/components/styles/ux/groupedit.css';

  /**
   * A group's page, as the Rail and Group Chat mockup §3 draws it (owner 2026-11-25): a top bar
   * with the × (ADR 0192), the group's photo (Change photo for managers), its name, then its
   * members with their role and a ⋮ menu for managers (make or stop a manager, remove; ADR
   * 0122), and Leave group. Everyone else sees Group info without the controls.
   */
  interface Props {
    open: boolean;
    title: string;
    me: string;
    manager: string | null;
    managers: string[];
    picture: string | null;
    members: Contact[];
    search: (query: string) => Promise<Contact[]>;
    onRename: (title: string) => Promise<void>;
    onAdd: (contact: Contact) => Promise<void>;
    onRemove: (contact: Contact) => Promise<void>;
    onManager: (contact: Contact, on: boolean) => Promise<void>;
    onPicture: (photo: Blob) => Promise<void>;
    /** The shared crop screen: the placed photo, or `null` when closed. */
    crop: (file: File) => Promise<Blob | null>;
    onLeave?: (erase: boolean) => Promise<void>;
    onClose: () => void;
  }

  let p: Props = $props();

  const isManager = (agent: string) =>
    p.managers.length > 0 ? p.managers.includes(agent) : agent === p.manager;
  const managing = $derived(isManager(p.me));
  const managerNames = $derived(
    p.members
      .filter((m) => isManager(m.agent))
      .map((m) => m.name)
      .join(` ${t('and')} `),
  );
  const managerCount = $derived(p.members.filter((m) => isManager(m.agent)).length);
  let draft = $state('');
  let openMenu = $state<string | null>(null);
  let leaving = $state(false);
  let feedback = $state<{ text: string; ok: boolean } | null>(null);

  $effect(() => {
    if (!p.open) {
      draft = p.title;
      preview = null;
      openMenu = null;
      leaving = false;
      feedback = null;
    }
  });

  const renamed = $derived(draft.trim() !== '' && draft.trim() !== p.title);
  const ordered = $derived(
    [...p.members].sort(
      (a, b) =>
        Number(isManager(b.agent)) - Number(isManager(a.agent)) ||
        Number(b.agent === p.me) - Number(a.agent === p.me),
    ),
  );

  async function run(action: () => Promise<void>, done: string, failed: string): Promise<void> {
    try {
      await action();
      feedback = { text: done, ok: true };
    } catch (e) {
      feedback = { text: e instanceof Error && e.message ? e.message : failed, ok: false };
    }
  }

  async function add(contact: Contact): Promise<boolean> {
    await run(
      () => p.onAdd(contact),
      t('{name} joined the group.', { name: contact.name }),
      t('Could not add them.'),
    );
    return feedback?.ok ?? false;
  }

  let preview = $state<string | null>(null);
  const face = $derived(preview ?? p.picture);
  async function choose(file: File | undefined): Promise<void> {
    if (!file) return;
    const placed = await p.crop(file);
    if (!placed) return;
    // The placed photo shows at once while it saves.
    const url = URL.createObjectURL(placed);
    preview = url;
    feedback = { text: t('Saving photo…'), ok: true };
    await run(() => p.onPicture(placed), t('Group photo updated.'), t('Could not save it.'));
    if (!feedback?.ok) preview = null;
  }

  async function grant(member: Contact, on: boolean): Promise<void> {
    openMenu = null;
    await run(
      () => p.onManager(member, on),
      on
        ? t('{name} manages the group too.', { name: member.name })
        : t('{name} no longer manages it.', { name: member.name }),
      t('Could not change that.'),
    );
  }

  // Save keeps a new name, then closes; a photo or manager change is already saved.
  let saving = $state(false);
  async function save(): Promise<void> {
    if (!renamed) return p.onClose();
    saving = true;
    await run(() => p.onRename(draft.trim()), t('Group name updated.'), t('Could not rename it.'));
    saving = false;
    if (feedback?.ok) p.onClose();
  }

  let removing = $state<Contact | null>(null);
  async function remove(member: Contact): Promise<void> {
    await run(
      () => p.onRemove(member),
      t('{name} was removed from the group.', { name: member.name }),
      t('Could not remove them.'),
    );
  }

  async function leave(erase: boolean): Promise<void> {
    leaving = false;
    await run(
      () => p.onLeave?.(erase) ?? Promise.resolve(),
      t('You left the group.'),
      t('Could not leave.'),
    );
    if (feedback?.ok) p.onClose();
  }

  const guard = new LeaveGuard();
  const close = (): void => guard.leave(p.onClose, managing && renamed);

  function keys(e: KeyboardEvent): void {
    if (e.key !== 'Escape') return;
    if (e.defaultPrevented) return;
    e.preventDefault();
    if (openMenu) openMenu = null;
    else close();
  }
</script>

<svelte:window onkeydown={p.open ? keys : undefined} />

{#if p.open}
  <div
    class="group-page"
    role="dialog"
    aria-modal="true"
    aria-label={managing ? t('Edit group') : t('Group info')}
  >
    <header class="group-top">
      <button class="group-x" type="button" aria-label={t('Close')} onclick={close}
        ><span aria-hidden="true">×</span></button
      >
      <b>{managing ? t('Edit group') : t('Group info')}</b>
      <span></span>
    </header>

    <div class="group-scroll">
      <GroupFace title={p.title} {face} {managing} onChoose={(f) => void choose(f)} />
      {#if managing}
        <label class="group-name-field">
          <span>{t('Group name')}</span>
          <input bind:value={draft} maxlength={GROUP_TITLE_MAX} type="text" />
        </label>
      {:else}
        <h2 class="group-title">{p.title}</h2>
        <p class="group-sub">
          {[
            t('{n} members', { n: p.members.length }),
            managerNames ? t('managed by {name}', { name: managerNames }) : '',
          ]
            .filter(Boolean)
            .join(' · ')}
        </p>
      {/if}

      <div class="group-section">
        <span>{t('Members')} · {p.members.length}</span>
        {#if managerCount > 1}<span>{managerCount} {t('managers')}</span>{/if}
      </div>
      <div class="group-list">
        {#if managing}
          {#key p.open}
            <GroupAddPeople members={p.members} search={p.search} onAdd={add} />
          {/key}
        {/if}
        {#each ordered as member (member.agent)}
          <GroupMemberRow
            {member}
            you={member.agent === p.me}
            manager={isManager(member.agent)}
            canManage={managing && member.agent !== p.me}
            keepSlot={managing}
            menuOpen={openMenu === member.agent}
            profile={resolve('/profile/[agent]', { agent: member.agent })}
            onMenu={(open) => (openMenu = open ? member.agent : null)}
            onManager={() => void grant(member, !isManager(member.agent))}
            onRemove={() => {
              openMenu = null;
              removing = member;
            }}
          />
        {/each}
      </div>

      {#if feedback}
        <p class="group-feedback" class:ok={feedback.ok}>{feedback.text}</p>
      {/if}
      {#if p.onLeave}
        <button class="group-leave" type="button" onclick={() => (leaving = true)}
          >{t('Leave group')}</button
        >
      {/if}
    </div>
    {#if managing}
      <footer class="group-foot">
        <StepButtons next={t('Save')} disabled={saving || !renamed} onNext={() => void save()} />
      </footer>
    {/if}
  </div>
{/if}

<LeaveDialog {guard} />
<LeaveGroupDialog
  open={p.open && leaving}
  started={p.manager === p.me}
  onSettle={(ok, erase) => (ok ? void leave(erase) : (leaving = false))}
/>
<ConfirmDialog
  open={p.open && removing !== null}
  title={t('Remove {name} from the group?', { name: removing?.name ?? '' })}
  body={t('They stop getting its messages. Someone in the group can add them back.')}
  confirmLabel={t('Remove')}
  danger
  onSettle={(ok) => {
    const member = removing;
    removing = null;
    if (ok && member) void remove(member);
  }}
/>
