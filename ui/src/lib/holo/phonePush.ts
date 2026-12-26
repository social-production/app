// Push on the phone apps (ADR 0150). Android's native side (`native/gen/android/.../push`)
// keeps the notice key and the token Google or a UnifiedPush distributor gave it, and shows it
// here as `window.SpPush`; this registers them with the person's relays, once per token.
import { fromBase64Url } from './push.ts';
import { joinOnce, leaveRelays } from './relays.ts';

interface Bridge {
  state(): string;
  use(mode: string): void;
  ask(): void;
  /** Give the address back (ADR 0186). Older apps don't have it. */
  forget?(): void;
  takeLink(): string | null;
}

export interface PhonePush {
  device: string;
  publicKey: string;
  mode: 'fcm' | 'unifiedpush';
  platform: 'android' | 'unifiedpush' | null;
  token: string | null;
  /** The build has Google's push settings. */
  google: boolean;
  /** A UnifiedPush distributor (ntfy, for one) is installed. */
  unifiedPush: boolean;
  /** Notifications are allowed for the app. */
  allowed: boolean;
  /** Calls may cover the lock screen (Android 14 and later can refuse it). Older apps don't say. */
  fullScreen?: boolean;
}

function bridge(): Bridge | null {
  return (window as unknown as { SpPush?: Bridge }).SpPush ?? null;
}

/** Null outside the Android app. */
export function phonePush(): PhonePush | null {
  const b = bridge();
  if (!b) return null;
  try {
    return JSON.parse(b.state()) as PhonePush;
  } catch {
    return null;
  }
}

/** The account is leaving this phone: nothing registers it again meanwhile. */
let leaving = false;

/** Keep the relays in step with the phone: while notifications are allowed they have its token,
 *  if it changed since the last time; once they aren't, they forget it (ADR 0186). */
export async function registerPhone(): Promise<boolean> {
  if (leaving) return false;
  const state = phonePush();
  if (state && !state.allowed) {
    await leaveRelays(state.device);
    return false;
  }
  if (!state?.token || !state.platform) return false;
  return joinOnce(state.platform, state.token, {
    id: state.device,
    publicKey: fromBase64Url(state.publicKey),
  });
}

/** Before signing out or closing the account: the relays forget this phone, and Google (or the
 *  UnifiedPush app) stops taking notices for it. It never holds the person up for long. */
export async function leavePhonePush(): Promise<void> {
  const state = phonePush();
  if (!state) return;
  leaving = true;
  await inTime(leaveRelays(state.device));
  bridge()?.forget?.();
}

/** They stay after all: the next look registers the phone again. */
export function resumePhonePush(): void {
  leaving = false;
}

const LEAVE_MS = 8_000;

/** Wait for `work`, at most `LEAVE_MS`; a failure doesn't stop anyone from leaving. */
export async function inTime(work: Promise<unknown>): Promise<void> {
  const late = new Promise((resolve) => setTimeout(resolve, LEAVE_MS));
  await Promise.race([work.catch(() => undefined), late]);
}

export function usePhonePush(mode: 'fcm' | 'unifiedpush'): void {
  bridge()?.use(mode);
}

export function askPhoneNotifications(): void {
  bridge()?.ask();
}

/** Hear when a tapped notification asks for a link (`takePhoneLink`). */
export function onPhoneLink(listener: () => void): () => void {
  window.addEventListener('sp-link', listener);
  return () => window.removeEventListener('sp-link', listener);
}

/** The link a tapped notification asked for, once. */
export function takePhoneLink(): string | null {
  return bridge()?.takeLink() ?? null;
}
