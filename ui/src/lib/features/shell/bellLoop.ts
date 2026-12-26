import { startVisibilityPoll } from '#lib/components/actions/visibilityPoll.ts';
import { isCallNotice } from '#lib/domain/callNotices.ts';
import { missedCall } from '#lib/services/callNotices.ts';
import { sweepDeletedChats } from '#lib/services/deletedChats.ts';
import { enableNotices, onNotice } from '#lib/services/notices.ts';
import { myNotifications } from '#lib/services/notifications.ts';
import { phonePush } from '#lib/services/phonePush.ts';
import { unreadMessageCount } from '#lib/services/unread.ts';
import { messageBadge } from '#lib/stores/messageBadge.svelte.ts';
import * as bell from '#lib/stores/notifications.svelte.ts';
import { showOnDesktop } from '#lib/stores/push.svelte.ts';

/**
 * The bell's and the send icon's counts stay fresh while someone is signed in (every minute
 * while visible). The Messages page keeps the send icon's count itself, as on web.
 */
export function startBell(onMessages: () => boolean): () => void {
  const refresh = async (): Promise<void> => {
    const [items, unread] = await Promise.allSettled([
      myNotifications(bell.notificationsOff.categories),
      onMessages() ? null : unreadMessageCount(),
    ]);
    // A failed round keeps the old count; the next round tries again.
    if (items.status === 'fulfilled') bell.showNotifications(items.value.items);
    if (unread.status === 'fulfilled' && unread.value !== null) messageBadge.unread = unread.value;
  };
  // Chats deleted on another device go from this one too (ADR 0197).
  const sweep = () => void sweepDeletedChats().catch((e) => console.warn('deleted chats:', e));
  sweep();
  const sweeping = setInterval(sweep, 5 * 60_000);
  void refresh();
  const stop = startVisibilityPoll(refresh, { activeMs: 60_000 });
  // Other people's apps may now tell this one about new cards (ADR 0108); one arriving
  // refreshes the bell at once instead of at the next round, and the desktop app shows it.
  void enableNotices().catch(() => undefined);
  const quiet = onNotice((notice) => {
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
    void refresh();
    showOnDesktop(notice);
  });
  return () => {
    quiet();
    stop();
    clearInterval(sweeping);
    bell.showNotifications([]);
    messageBadge.unread = 0;
  };
}
