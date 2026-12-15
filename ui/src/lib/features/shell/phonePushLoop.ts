import { goto } from '$app/navigation';
import { phonePush, registerPhone, takePhoneLink } from '#lib/services/phonePush.ts';

const EVERY_MS = 30_000;

/**
 * In the Android app while signed in (ADR 0150): register the phone's push token with the
 * person's relays whenever it's new or changed, and open the link of a tapped notification.
 * Returns the stop function.
 */
export function startPhonePush(): () => void {
  if (!phonePush()) return () => undefined;
  const tick = (): void => {
    void registerPhone().catch(() => false);
    const link = takePhoneLink();
    // eslint-disable-next-line svelte/no-navigation-without-resolve -- links come from our own notices
    if (link?.startsWith('/')) void goto(link);
  };
  tick();
  const timer = setInterval(tick, EVERY_MS);
  return () => clearInterval(timer);
}
