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
  myChats,
  removeGroupMember,
  renameGroup,
  setChatPrefs,
} from '#lib/services/messages.ts';
import { noteChats } from '#lib/services/chatList.ts';
import { sendNewChat } from '#lib/services/newChat.ts';
import { deleteChat, deleteLeftGroup } from '#lib/services/deletedChats.ts';
import { moveLateMessages } from '#lib/services/lateMessages.ts';
import { chatWith, joinChats, seedsOf } from '#lib/domain/oneChat.ts';
import { blockedSince } from '#lib/services/blocks.ts';
import { chatTurnedAway } from '#lib/domain/blocks.ts';
import { NAME_COMING } from '#lib/domain/people.ts';
import { explain } from '#lib/services/errors.ts';
import { namesAsTheyCome } from '#lib/services/names.ts';
import { myAgent } from '#lib/services/people.ts';

import { inTurn } from './writes.ts';

/** web's INBOX_REFRESH_MS. */
const INBOX_REFRESH_MS = 8_000;

/** While the first read runs, how often the chats read so far are shown. */
const SHOW_EVERY_MS = 400;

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
  private stop: (() => void) | undefined;

  /** Opened again: the list as it was last read shows at once, and the fresh one replaces it. */
  constructor() {
    if (!last) return;
    const { read, all, names, me } = last;
    Object.assign(this, { read, all, names: { ...names }, me, loaded: true });
  }

  start(): void {
    if (this.stop) return;
    this.stop = startVisibilityPoll(() => this.refresh(), { activeMs: INBOX_REFRESH_MS });
    void this.refresh();
  }

  dispose(): void {
    this.stop?.();
    this.stop = undefined;
  }

  async refresh(): Promise<void> {
    try {
      const [me, invites, blocked] = await Promise.all([myAgent(), myChats(), blockedSince()]);
      this.me = me;
      const settled = await this.readEach(invites, blocked);
      // A chat that didn't answer this time keeps its last row.
      const rows = settled.flatMap((r, i) => {
        if (r.status === 'fulfilled') return [r.value];
        const old = this.read.find((c) => c.id === invites[i]?.seed);
        return old ? [old] : [];
      });
      this.read = rows;
      noteChats(
        settled.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : [])),
        invites.map((i) => i.seed),
      );
      this.show(rows, blocked);
      this.loaded = true;
      last = { read: this.read, all: this.all, names: this.names, me };
      this.error = '';
      await this.loadNames();
      void moveLateMessages(this.all, this.me, inTurn).catch(() => undefined);
    } catch (e) {
      this.error = explain(e);
      this.loaded = true;
    }
  }

  /** Every chat read. The first time, those that have answered show while a slow one is awaited:
   * each chat is its own network, and one asleep for days can take many seconds. */
  private async readEach(
    invites: { seed: string; at: number }[],
    blocked: Map<string, number>,
  ): Promise<PromiseSettledResult<ChatSummary>[]> {
    const come: ChatSummary[] = [];
    let shown = 0;
    const timer = setInterval(() => {
      if (this.loaded || come.length === shown) return;
      shown = come.length;
      this.show(come, blocked);
      void this.loadNames();
    }, SHOW_EVERY_MS);
    const reads = invites.map(async (i) => {
      const chat = await chatSummary(i.seed, i.at);
      come.push(chat);
      return chat;
    });
    try {
      return await Promise.allSettled(reads);
    } finally {
      clearInterval(timer);
    }
  }

  private show(rows: ChatSummary[], blocked: Map<string, number>): void {
    // A collective request's holder chat is reached from its service, not Messages (ADR 0113);
    // chats from people you blocked are turned away (ADR 0133).
    const shown = rows.filter(
      (c) =>
        !(c.kind === 'group' && c.title?.startsWith(HOLDER_PREFIX)) &&
        !chatTurnedAway(c, this.me, blocked),
    );
    // web's byPinnedThenRecent.
    this.all = joinChats(shown, this.me).sort(
      (a, b) => +b.pinned - +a.pinned || lastActivity(b) - lastActivity(a),
    );
  }

  private async loadNames(): Promise<void> {
    const agents = this.all.flatMap((c) => [...c.members, ...(c.last ? [c.last.author] : [])]);
    const missing = agents.filter((a, i) => agents.indexOf(a) === i && !this.asked.has(a));
    for (const agent of missing) this.asked.add(agent);
    await namesAsTheyCome(missing, (agent, name) => (this.names[agent] = name));
  }

  /** web's conversationDisplayTitle. */
  title(chat: ChatSummary): string {
    if (chat.title?.trim()) return chat.title.trim();
    if (chat.kind === 'direct') {
      const partner = chat.members.find((m) => m !== this.me) ?? chat.members[0];
      return partner ? (this.names[partner] ?? NAME_COMING) : t('Direct message');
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
      return t('{name} left the group.', { name: this.names[chat.last.author] ?? NAME_COMING });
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
    this.people ??= contacts();
    try {
      this.me ||= await myAgent();
      return (await this.people).filter((c) => c.agent !== this.me);
    } catch (e) {
      this.people = undefined; // read the directory again next time
      throw e;
    }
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
