// Push on the phone apps (ADR 0150). Android's native side (`native/gen/android/.../push`)
// keeps the notice key and the token Google or a UnifiedPush distributor gave it, and shows it
// here as `window.SpPush`; this registers them with the person's relays, once per token.
import { joinRelays } from './relays.ts';

interface Bridge {
  state(): string;
  use(mode: string): void;
  ask(): void;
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
}

const REGISTERED = 'sp_phone_push_registered';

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

function fromB64Url(text: string): Uint8Array {
  const base64 = text.replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64 + '='.repeat((4 - (base64.length % 4)) % 4));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

/** Register this phone's token with the relays if it changed since the last time. */
export async function registerPhone(): Promise<boolean> {
  const state = phonePush();
  if (!state?.token || !state.platform) return false;
  const mark = `${state.platform}:${state.token}`;
  let last: string | null = null;
  try {
    last = localStorage.getItem(REGISTERED);
  } catch {
    // Storage refused: register again; the relays keep the newest.
  }
  if (last === mark) return true;
  const took = await joinRelays(state.platform, state.token, {
    id: state.device,
    publicKey: fromB64Url(state.publicKey),
  });
  if (took > 0) {
    try {
      localStorage.setItem(REGISTERED, mark);
    } catch {
      // As above.
    }
  }
  return took > 0;
}

export function usePhonePush(mode: 'fcm' | 'unifiedpush'): void {
  bridge()?.use(mode);
}

export function askPhoneNotifications(): void {
  bridge()?.ask();
}

/** The link a tapped notification asked for, once. */
export function takePhoneLink(): string | null {
  return bridge()?.takeLink() ?? null;
}
