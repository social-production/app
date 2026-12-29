import { inNativeApp, rememberedAccount } from '#lib/holo/index.ts';

import { connection } from './connection.svelte.ts';
import { forgetPress } from './signInPlace.ts';

/** `message`: why an account was signed out, over the page. `asking`: someone signed out pressed
 * something that needs an account, so "Sign in to take part" is open; `to` is the page they were
 * on their way to, if it was one. */
export const authNotice = $state<{ message: string | null; asking: boolean; to: string | null }>({
  message: null,
  asking: false,
  to: null,
});

/** Nobody is signed in here: known to be, or not connected in a browser with no account (the app
 * knows whether it has one before it connects). */
export const isGuest = (): boolean =>
  connection.current.status === 'signed-out' ||
  (connection.current.status !== 'connected' && !inNativeApp() && !rememberedAccount());

/** True when signed in, also while still connecting (what they did then waits). Someone signed out is asked to log in or sign up (ADR 0204), and comes
 * back to the same place. Every action that needs an account goes through here. */
export function requireViewer(message?: string): boolean {
  void message;
  if (!isGuest()) return true;
  askToSignIn();
  return false;
}

export function askToSignIn(to: string | null = null): void {
  forgetPress();
  authNotice.to = to;
  authNotice.asking = true;
}

export function dismissAuthNotice(): void {
  authNotice.message = null;
}
