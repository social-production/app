import { goto } from '$app/navigation';
import { onBlocksChanged } from '#lib/services/blocks.ts';
import { keepChats } from '#lib/services/chatList.ts';
import { syncCallers } from '#lib/services/callers.ts';
import {
  askPhoneNotifications,
  onPhoneLink,
  phonePush,
  registerPhone,
  rejoinRelays,
  takePhoneLink,
} from '#lib/services/phonePush.ts';

const EVERY_MS = 30_000;
/** The list of callers waits until the first page has loaded, then follows new chats. */
const CALLERS_AFTER_MS = 10_000;
const CALLERS_EVERY_MS = 60_000;

const ASKED = 'sp_calls_asked';

/** Android 13 and later show nothing, calls included, until the person has said yes. Ask once,
 * when there is first someone who could call. */
function askOnce(): void {
  if (phonePush()?.allowed !== false) return;
  try {
    if (localStorage.getItem(ASKED)) return;
    localStorage.setItem(ASKED, '1');
  } catch {
    return; // It would ask at every start.
  }
  askPhoneNotifications();
}

/**
 * While signed in (ADR 0150): register this device's push token with the person's relays whenever
 * it's new or changed, keep its list of who may call (ADR 0181), and in the Android app open the
 * link of a tapped notification. Returns the stop function.
 */
export function startPhonePush(): () => void {
  const open = (): void => {
    const link = takePhoneLink();
    if (link?.startsWith('/')) void goto(link);
  };
  const tick = (): void => {
    void (phonePush() ? registerPhone() : rejoinRelays()).catch(() => undefined);
    open();
  };
  const callers = (): void => {
    keepChats();
    void syncCallers().then(
      (n) => n > 0 && askOnce(),
      () => undefined,
    );
  };
  tick();
  const timers = [setInterval(tick, EVERY_MS), setInterval(callers, CALLERS_EVERY_MS)];
  const first = setTimeout(callers, CALLERS_AFTER_MS);
  const stops = [onPhoneLink(open), onBlocksChanged(callers)];
  return () => {
    clearTimeout(first);
    for (const timer of timers) clearInterval(timer);
    for (const stop of stops) stop();
  };
}
