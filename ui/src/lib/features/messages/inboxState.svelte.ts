import { setGroupManager, setGroupPicture } from '#lib/services/groupAdmin.ts';
import { t } from '#lib/i18n/index.ts';
import { HOLDER_PREFIX } from '#lib/domain/serviceRequests.ts';
import { startVisibilityPoll } from '#lib/components/actions/visibilityPoll.ts';
import type { ChatSummary, Contact, ListPrefs, NewChat } from '#lib/domain/messages.ts';
import {
  addGroupMember,
  chatSummary,
  contacts,
  leaveGroup,
  listChatMessages,
  myChats,
  removeGroupMember,
  renameGroup,
  setChatPrefs,
} from '#lib/services/messages.ts';
import { isChatNotice } from '#lib/domain/chatNotices.ts';
import { noteChats } from '#lib/services/chatList.ts';
import { onNotice } from '#lib/services/notices.ts';
import { sendNewChat } from '#lib/services/newChat.ts';
import { deleteChat, deleteLeftGroup } from '#lib/services/deletedChats.ts';
import { moveLateMessages } from '#lib/services/lateMessages.ts';
import { chatWith, joinChats, seedsOf } from '#lib/domain/oneChat.ts';
import { blockedSince } from '#lib/services/blocks.ts';
import { chatTurnedAway } from '#lib/domain/blocks.ts';
import { nameIn } from '#lib/domain/people.ts';
import { explain } from '#lib/services/errors.ts';
import { namesFor } from '#lib/services/names.ts';
import { myAgent, namesOf } from '#lib/services/people.ts';
import { pageLists } from '#lib/services/priority.ts';

import { pageGate } from '#lib/stores/pageGate.svelte.ts';

import { inTurn } from './writes.ts';

/** web's INBOX_REFRESH_MS. */
const INBOX_REFRESH_MS = 8_000;
/** A notice can be here before the message it is about. */
const NOTICE_AGAIN_MS = 2_500;
/** New message's list of people is read again after this long: somebody may have joined. */
const PEOPLE_MS = 4_000;

type ReadInbox = Pick<InboxState, 'all' | 'names' | 'me'> & { read: ChatSummary[] };

/** The list as last read, until the app closes: signing out reloads the page. Messages are
 * private, so nothing of it is written to the device. */
let last: ReadInbox | undefined;

const lastActivity = (c: ChatSummary): number => c.last?.createdAt ?? c.invitedAt;

/**
 * web's Personal chat list: every chat in your inbox with its last message and unread count,
 * pinned first, then newest, refreshed every 8 s while the page is visible. Chats you left,
 * were removed from or deleted (until something new arrives) are left out, as on web.
 */
export class InboxState {
  /** Every chat in your inbox, shown or not (an open chat stays open while you leave it). */
  all = $state<ChatSummary[]>([]);
  chats = $derived(
    this.all.filter((c) => c.member && !c.hidden && !c.blank && c.id !== this.going),
  );
  /** The chat being deleted: off the list at once. */
  private going = $state('');
  names = $state<Record<string, string>>({});
  me = $state('');
  loaded = $state(false);
  error = $state('');
  /** Each chat as it was last read, by its own address (several may show as one). */
  private read: ChatSummary[] = [];
  // eslint-disable-next-line svelte/prefer-svelte-reactivity -- bookkeeping, never rendered
  private asked = new Set<string>();
  private people: Promise<Contact[]> | undefined;
  private peopleAt = 0;
  private stop: (() => void) | undefined;

  /** Opened again: the list as it was last read shows at once, and the fresh one replaces it. */
  constructor() {
    if (!last) return;
    const { read, all, names, me } = last;
    Object.assign(this, { read, all, names: { ...names }, me, loaded: true });
  }

  /** `only`: the chat this page opens on. It shows without waiting for the others, which aren't
   * on screen; they are read once it is whole. */
  start(only: string | null = null): void {
    if (this.stop) return;
    const poll = startVisibilityPoll(() => this.refresh(), { activeMs: INBOX_REFRESH_MS });
    // Told of a message: look now, not at the next turn.
    let again: ReturnType<typeof setTimeout> | undefined;
    const quiet = onNotice((notice) => {
      if (!isChatNotice(notice)) return;
      void this.refresh();
      clearTimeout(again);
      again = setTimeout(() => void this.refresh(), NOTICE_AGAIN_MS);
    });
    this.stop = () => (poll(), quiet(), clearTimeout(again));
    // The list as last read shows whole at once; the fresh one follows it (ADR 0205).
    if (this.loaded) pageGate.whenWhole(() => void this.refresh());
    else if (only)
      void this.refresh(only).then(() => pageGate.whenWhole(() => void this.refresh()));
    else void this.refresh();
  }

  dispose(): void {
    this.stop?.();
    this.stop = undefined;
  }

  async refresh(only: string | null = null): Promise<void> {
    try {
      const [me, every, blocked] = await Promise.all([myAgent(), myChats(), blockedSince()]);
      const one = only ? every.filter((i) => i.seed === only) : [];
      const invites = one.length > 0 ? one : every;
      // Its messages come beside what it is, not after it: the view finds them here (ADR 0205).
      for (const { seed } of one) void listChatMessages(seed).catch(() => undefined);
      this.me = me;
      pageLists(invites.map((i) => i.seed));
      const settled = await Promise.allSettled(invites.map((i) => chatSummary(i.seed, i.at)));
      // A chat that didn't answer this time keeps its last row.
      const rows = settled.flatMap((r, i) => {
        if (r.status === 'fulfilled') return [r.value];
        const old = this.read.find((c) => c.id === invites[i]?.seed);
        return old ? [old] : [];
      });
      this.read = rows;
      if (invites === every)
        noteChats(
          settled.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : [])),
          invites.map((i) => i.seed),
        );
      const all = this.listed(rows, blocked);
      await this.loadNames(all);
      this.all = all;
      this.loaded = true;
      if (invites !== every) return;
      last = { read: this.read, all: this.all, names: this.names, me };
      this.error = '';
      void moveLateMessages(this.all, this.me, inTurn).catch(() => undefined);
    } catch (e) {
      this.error = explain(e);
      this.loaded = true;
    }
  }

  private listed(rows: ChatSummary[], blocked: Map<string, number>): ChatSummary[] {
    // A collective request's holder chat is reached from its service, not Messages (ADR 0113);
    // chats from people you blocked are turned away (ADR 0133).
    const shown = rows.filter(
      (c) =>
        !(c.kind === 'group' && c.title?.startsWith(HOLDER_PREFIX)) &&
        !chatTurnedAway(c, this.me, blocked),
    );
    // web's byPinnedThenRecent.
    return joinChats(shown, this.me).sort(
      (a, b) => +b.pinned - +a.pinned || lastActivity(b) - lastActivity(a),
    );
  }

  private async loadNames(all: ChatSummary[]): Promise<void> {
    const agents = all.flatMap((c) => [...c.members, ...(c.last ? [c.last.author] : [])]);
    const missing = agents.filter((a, i) => agents.indexOf(a) === i && !this.asked.has(a));
    for (const agent of missing) this.asked.add(agent);
    await namesFor(missing, (agent, name) => (this.names[agent] = name));
  }

  /** web's conversationDisplayTitle. */
  title(chat: ChatSummary): string {
    if (chat.title?.trim()) return chat.title.trim();
    if (chat.kind === 'direct') {
      const partner = chat.members.find((m) => m !== this.me) ?? chat.members[0];
      return partner ? nameIn(this.names, partner) : t('Direct message');
    }
    return t('Group chat');
  }

  /** The other person in a direct chat (their face on the row); none for groups. */
  partner(chat: ChatSummary): string | null {
    if (chat.kind !== 'direct') return null;
    return chat.members.find((m) => m !== this.me) ?? null;
  }

  /** The list's preview line; a leave reads "<name> left the group." */
  preview(chat: ChatSummary): string {
    if (chat.last?.kind === 'system')
      return t('{name} left the group.', { name: nameIn(this.names, chat.last.author) });
    return chat.last?.preview ?? '';
  }

  /** Run a chat write in turn, then refresh; errors come back as plain text. */
  private async write(fn: () => Promise<void>): Promise<void> {
    try {
      await inTurn(fn);
    } catch (e) {
      throw new Error(explain(e), { cause: e });
    } finally {
      await this.refresh();
    }
  }

  /** web's chat menu: pin, mute, delete (hide) for you alone. */
  setPrefs(id: string, prefs: ListPrefs): Promise<void> {
    const chat = chatWith(this.all, id);
    return this.write(async () => {
      for (const seed of chat ? seedsOf(chat) : [id]) await setChatPrefs(seed, prefs);
    });
  }

  /** Leave a group; `erase`: its messages go from your devices too (ADR 0197). */
  leave(id: string, erase = false): Promise<void> {
    return this.write(async () => {
      await leaveGroup(id);
      if (erase) await deleteLeftGroup(id);
    });
  }

  /** Delete a chat with one person from all your devices (ADR 0197). */
  async erase(chat: ChatSummary): Promise<void> {
    this.going = chat.id;
    try {
      await this.write(() => deleteChat(chat));
    } finally {
      this.going = '';
    }
  }

  rename(id: string, title: string): Promise<void> {
    return this.write(() => renameGroup(id, title));
  }

  addMember(id: string, agent: string): Promise<void> {
    return this.write(() => addGroupMember(id, agent));
  }

  removeMember(id: string, agent: string): Promise<void> {
    return this.write(() => removeGroupMember(id, agent));
  }

  setManager(id: string, agent: string, on: boolean): Promise<void> {
    return this.write(() => setGroupManager(id, agent, on));
  }

  setPicture(id: string, photo: Blob): Promise<void> {
    return this.write(() => setGroupPicture(id, photo));
  }

  unreadTotal = $derived(this.chats.reduce((sum, c) => sum + c.unread, 0));

  /** Everyone with a profile but yourself, for New message's list and group members. */
  async everyone(): Promise<Contact[]> {
    if (!this.people || Date.now() - this.peopleAt > PEOPLE_MS) {
      this.people = contacts();
      this.peopleAt = Date.now();
    }
    try {
      this.me ||= await myAgent();
      return (await this.people).filter((c) => c.agent !== this.me);
    } catch (e) {
      this.people = undefined; // read the directory again next time
      throw e;
    }
  }

  /** One person, for a chat with them: reading everybody for one name took an app 4 to 9 s. */
  async person(agent: string): Promise<Contact | null> {
    const name = (await namesOf([agent]))[agent];
    return name ? { agent, name } : null;
  }

  /** People matching `query` by name, not yourself (web's getMessageContacts, 8 at most). */
  async search(query: string): Promise<Contact[]> {
    const needle = query.trim().toLowerCase();
    const everyone = await this.everyone().catch(() => []);
    return everyone.filter((c) => c.name.toLowerCase().includes(needle)).slice(0, 8);
  }

  /** Your direct chat with this person, if you have one. */
  directWith(agent: string): ChatSummary | null {
    return (
      this.all.find(
        (c) =>
          c.member &&
          !c.hidden &&
          c.kind === 'direct' &&
          c.members.length === 2 &&
          c.members.includes(agent),
      ) ?? null
    );
  }

  /** Start a chat (or reuse your direct chat with that person); returns its id. */
  async send(chat: NewChat, files: File[] = []): Promise<string> {
    try {
      const id = await inTurn(() => sendNewChat(chat, this.all, files));
      await this.refresh();
      return id;
    } catch (e) {
      throw new Error(explain(e), { cause: e });
    }
  }
}
