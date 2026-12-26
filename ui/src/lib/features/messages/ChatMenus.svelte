<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { resolve } from '$app/paths';
  import ChatMenu, { type ChatMenuItem } from '#lib/components/messages/ChatMenu.svelte';
  import ConfirmDialog from '#lib/components/overlay/ConfirmDialog.svelte';
  import DeleteChatDialog from '#lib/components/messages/DeleteChatDialog.svelte';
  import LeaveGroupDialog from '#lib/components/messages/LeaveGroupDialog.svelte';
  import SaveCopySheet from '#lib/components/messages/SaveCopySheet.svelte';
  import type { ChatSummary, ListPrefs } from '#lib/domain/messages.ts';
  import { keepOnDevice, makeCopy, readForCopy } from '#lib/services/chatCopy.ts';
  import { checkBeforeDeleting } from '#lib/services/deletedChats.ts';
  import { explain } from '#lib/services/errors.ts';

  import '#lib/components/styles/ux/chatdeleted.css';

  import type { InboxState } from './inboxState.svelte.ts';
  import type { PublicState } from './publicState.svelte.ts';

  /** Where web's chat menu was opened: a row of either list, or an open chat's header. */
  export interface MenuAt {
    list: 'personal' | 'public';
    id: string;
    x: number;
    y: number;
    header: boolean;
  }

  /**
   * web's chat menu (MessagesPage `chatMenu`): View profile (direct), Pin, Mute, Chat info
   * (groups), Save a copy (ADR 0169), then Hide chat, or for a group Leave group after a
   * divider. A project chat's face opens its page instead (owner, 2026-11-24), where Mute
   * and Pin are. Hide chat takes it off your list until someone writes. Delete chat, with one
   * person, deletes your copy for good (ADR 0197). All of them ask first.
   */
  interface Props {
    menu: MenuAt | null;
    inbox: InboxState;
    publicChats: PublicState;
    onClose: () => void;
    onInfo: (id: string) => void;
    /** A chat that was open was deleted or left. */
    onGone: (id: string) => void;
    onError: (message: string) => void;
  }

  let { menu, inbox, publicChats, onClose, onInfo, onGone, onError }: Props = $props();

  let copying = $state<ChatSummary | null>(null);
  let leaving = $state<{ id: string; started: boolean } | null>(null);
  let hiding = $state<MenuAt | null>(null);
  /** "Chat deleted", for a moment. */
  let gone = $state(false);
  let erasing = $state.raw<ChatSummary | null>(null);

  function apply(at: MenuAt, prefs: ListPrefs): void {
    const write =
      at.list === 'personal' ? inbox.setPrefs(at.id, prefs) : publicChats.setPrefs(at.id, prefs);
    void write.then(
      () => prefs.hidden && onGone(at.id),
      (e: unknown) => onError(e instanceof Error ? e.message : t('Could not update the chat')),
    );
  }

  const hide = (at: MenuAt): ChatMenuItem => ({
    label: t('Hide chat'),
    hint: t('Until someone writes'),
    icon: 'eye-off',
    onSelect: () => (hiding = at),
  });

  const remove = (chat: ChatSummary): ChatMenuItem => ({
    label: t('Delete chat'),
    hint: t('From all your devices'),
    icon: 'trash',
    danger: true,
    onSelect: () => (erasing = chat),
  });

  function items(at: MenuAt): ChatMenuItem[] {
    if (at.list === 'public') {
      const chat = publicChats.chats.find((c) => c.id === at.id);
      const mute = {
        label: chat?.muted ? t('Unmute') : t('Mute'),
        icon: chat?.muted ? 'bell' : 'mute',
        onSelect: () => apply(at, { muted: !chat?.muted }),
      };
      return [
        {
          label: chat?.pinned ? t('Unpin') : t('Pin'),
          icon: 'pin',
          onSelect: () => apply(at, { pinned: !chat?.pinned }),
        },
        mute,
        hide(at),
      ];
    }
    const chat = inbox.all.find((c) => c.id === at.id);
    if (!chat) return [];
    const partner = chat.kind === 'direct' ? chat.members.find((m) => m !== inbox.me) : undefined;
    const group = chat.kind === 'group';
    const list: ChatMenuItem[] = [];
    if (partner)
      list.push({
        label: t('View profile'),
        icon: 'user',
        href: resolve('/profile/[agent]', { agent: partner }),
      });
    list.push(
      {
        label: chat.pinned ? t('Unpin') : t('Pin'),
        icon: 'pin',
        onSelect: () => apply(at, { pinned: !chat.pinned }),
      },
      {
        label: chat.muted ? t('Unmute') : t('Mute'),
        icon: chat.muted ? 'bell' : 'mute',
        onSelect: () => apply(at, { muted: !chat.muted }),
      },
    );
    list.push({ label: t('Save a copy'), icon: 'save', onSelect: () => (copying = chat) });
    if (group) list.push({ label: t('Chat info'), icon: 'info', onSelect: () => onInfo(at.id) });
    if (!group) return [...list, hide(at), ...(partner ? [remove(chat)] : [])];
    list.push({
      label: t('Leave group'),
      icon: 'leave',
      danger: true,
      onSelect: () => (leaving = { id: at.id, started: chat.manager === inbox.me }),
    });
    return list;
  }

  async function leave(id: string, erase: boolean): Promise<void> {
    try {
      await inbox.leave(id, erase);
      onGone(id);
    } catch (e) {
      onError(e instanceof Error ? e.message : t('Could not leave the group.'));
    }
  }

  async function erase(chat: ChatSummary): Promise<void> {
    onGone(chat.id);
    try {
      await inbox.erase(chat);
      gone = true;
      setTimeout(() => (gone = false), 4_000);
    } catch (e) {
      onError(e instanceof Error ? e.message : t('Could not delete the chat.'));
    }
  }

  function settleErasing(ok: boolean): void {
    const chat = erasing;
    erasing = null;
    if (ok && chat) void erase(chat);
  }

  function settle(ok: boolean, gone: boolean): void {
    const target = leaving;
    leaving = null;
    if (ok && target) void leave(target.id, gone);
  }

  function settleHiding(ok: boolean): void {
    const target = hiding;
    hiding = null;
    if (ok && target) apply(target, { hidden: true });
  }
</script>

{#if menu}
  <ChatMenu x={menu.x} y={menu.y} items={items(menu)} {onClose} />
{/if}

{#if copying}
  {@const chat = copying}
  <SaveCopySheet
    title={t('Save a copy of this chat')}
    read={() => readForCopy(chat)}
    make={makeCopy}
    keep={keepOnDevice}
    {explain}
    onClose={() => (copying = null)}
  />
{/if}

<ConfirmDialog
  open={hiding !== null}
  title={t('Hide this chat?')}
  body={t(
    'It leaves your list until someone writes in it again. Nothing is deleted, and everyone else keeps it.',
  )}
  confirmLabel={t('Hide')}
  onSettle={settleHiding}
/>

{#if gone}<p class="chat-deleted" role="status">{t('Chat deleted')}</p>{/if}

{#if erasing}
  {@const chat = erasing}
  <DeleteChatDialog
    name={inbox.title(chat)}
    check={() => checkBeforeDeleting(chat)}
    {explain}
    onSettle={settleErasing}
  />
{/if}

<LeaveGroupDialog open={leaving !== null} started={leaving?.started ?? false} onSettle={settle} />
