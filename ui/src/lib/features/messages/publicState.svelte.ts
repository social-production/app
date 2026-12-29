import { startVisibilityPoll } from '#lib/components/actions/visibilityPoll.ts';
import type { ListPrefs, PublicChat } from '#lib/domain/messages.ts';
import { explain } from '#lib/services/errors.ts';
import { myProjectChats, setProjectChatPrefs } from '#lib/services/publicChats.ts';
import { pageGate } from '#lib/stores/pageGate.svelte.ts';

/** Each round reads every project you're in, so it runs less often than the Personal list's. */
const REFRESH_MS = 30_000;

/** The list as last read, until the app closes (as inboxState.svelte.ts keeps Personal's). */
let last: PublicChat[] | undefined;

/** web's Public chat list: your projects' chats, newest first, refreshed while visible. */
export class PublicState {
  chats = $state<PublicChat[]>(last ?? []);
  loaded = $state(!!last);
  error = $state('');
  private shown = false;
  private stop: (() => void) | undefined;

  /** `now`: the list, or a chat of it, is what the page shows. */
  start(now: boolean): void {
    this.shown ||= now;
    if (now && !this.loaded) void this.refresh();
    if (this.stop) return;
    this.stop = startVisibilityPoll(() => this.refresh(), { activeMs: REFRESH_MS });
    if (this.loaded || !now) pageGate.whenWhole(() => void this.refresh());
  }

  dispose(): void {
    this.stop?.();
    this.stop = undefined;
  }

  async refresh(): Promise<void> {
    try {
      const rows = await myProjectChats(this.shown && !this.loaded);
      // web's byPinnedThenRecent.
      this.chats = rows.sort((a, b) => +b.pinned - +a.pinned || b.activeAt - a.activeAt);
      last = this.chats;
      this.error = '';
    } catch (e) {
      this.error = explain(e);
    } finally {
      this.loaded = true;
    }
  }

  /** What the list shows until the next refresh, once a chat has been read. */
  cleared(id: string): void {
    this.chats = this.chats.map((c) => (c.id === id ? { ...c, unread: 0 } : c));
  }

  /** web's chat menu: pin, mute or delete (hide) on this device. */
  async setPrefs(id: string, prefs: ListPrefs): Promise<void> {
    const chat = this.chats.find((c) => c.id === id);
    await setProjectChatPrefs(id, prefs, chat?.last?.createdAt ?? 0);
    await this.refresh();
  }

  unreadTotal = $derived(this.chats.reduce((sum, c) => sum + c.unread, 0));
}
