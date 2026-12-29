import { startVisibilityPoll } from '#lib/components/actions/visibilityPoll.ts';
import { isCallNotice } from '#lib/domain/callNotices.ts';
import { isChatNotice } from '#lib/domain/chatNotices.ts';
import { chatNoticeHere } from '#lib/services/chatNotices.ts';
import { missedCall } from '#lib/services/callNotices.ts';
import { sweepDeletedChats } from '#lib/services/deletedChats.ts';
import { enableNotices, onNotice } from '#lib/services/notices.ts';
import { myNotifications } from '#lib/services/notifications.ts';
import { phonePush } from '#lib/services/phonePush.ts';
import { unreadMessageCount } from '#lib/services/unread.ts';
import { messageBadge } from '#lib/stores/messageBadge.svelte.ts';
import * as bell from '#lib/stores/notifications.svelte.ts';
import { pageGate } from '#lib/stores/pageGate.svelte.ts';
import { keepChoices, showOnDesktop } from '#lib/stores/push.svelte.ts';

/** How long after the first page is whole the bell's rounds and the sweep start. */
const BELL_AFTER_MS = 1_500;
const SWEEP_AFTER_MS = 8_000;

/**
 * The bell's and the send icon's counts stay fresh while someone is signed in (every minute
 * while visible). The Messages page keeps the send icon's count itself, as on web.
 */
export function startBell(onMessages: () => boolean): () => void {
  const count = async (): Promise<void> => {
    if (!onMessages()) Object.assign(messageBadge, await unreadMessageCount());
  };
  const refresh = async (): Promise<void> => {
    const [items, unread] = await Promise.allSettled([
      myNotifications(bell.notificationsOff.categories),
      onMessages() ? null : unreadMessageCount(),
    ]);
    // A failed round keeps the old count; the next round tries again.
    if (items.status === 'fulfilled') bell.showNotifications(items.value.items);
    if (unread.status === 'fulfilled' && unread.value) Object.assign(messageBadge, unread.value);
  };
  // Chats deleted on another device go from this one too (ADR 0197).
  const sweep = () => void sweepDeletedChats().catch((e) => console.warn('deleted chats:', e));
  bell.showKeptNotifications();
  // The rounds start once the page is whole, a while apart; what follows, being told of calls and
  // messages, doesn't wait (ADR 0205).
  const rounds = pageGate.spread(BELL_AFTER_MS, () => {
    void refresh();
    return startVisibilityPoll(refresh, { activeMs: 60_000 });
  });
  const sweeps = pageGate.spread(SWEEP_AFTER_MS, () => {
    sweep();
    const sweeping = setInterval(sweep, 5 * 60_000);
    return () => clearInterval(sweeping);
  });
  // Other people's apps may now tell this one about new cards (ADR 0108); one arriving
  // refreshes the bell at once instead of at the next round, and the desktop app shows it.
  void enableNotices().catch(() => undefined);
  void keepChoices();
  const quiet = onNotice((notice, from) => {
    // An open app rings through the call screen; only a missed call leaves something behind, and
    // the Android app leaves its own (ADR 0181).
    if (isCallNotice(notice.kind)) {
      if (phonePush()) return;
      void missedCall(notice).then(
        (missed) => missed && (void refresh(), showOnDesktop(missed)),
        () => undefined,
      );
      return;
    }
    if (isChatNotice(notice)) {
      // Only a mention makes a card. The Android app shows the rest itself (ADR 0199).
      void (notice.kind === 'mention' ? refresh() : count().catch(() => undefined));
      if (!phonePush())
        void chatNoticeHere(notice, from, bell.notificationsOff.categories).then(
          (message) => message && showOnDesktop(message),
          () => undefined,
        );
      return;
    }
    void refresh();
    showOnDesktop(notice);
  });
  return () => {
    quiet();
    rounds();
    sweeps();
    bell.showNotifications([]);
    Object.assign(messageBadge, { unread: 0, projects: 0 });
  };
}
