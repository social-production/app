import { inNativeApp, rememberedAccount } from '#lib/holo/index.ts';

import { connection } from './connection.svelte.ts';
import { forgetPlace, keepPlace } from './signInPlace.ts';

/** `message`: why an account was signed out, over the page. `asking`: someone signed out pressed
 * something that needs an account, so "Sign in to take part" is open. */
export const authNotice = $state<{ message: string | null; asking: boolean }>({
  message: null,
  asking: false,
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

/** Where they are is kept now, before the page closes anything. `to`: the page they were on
 * their way to, if it was one. */
export function askToSignIn(to?: string): void {
  keepPlace(to);
  authNotice.asking = true;
}

export function stopAsking(): void {
  if (authNotice.asking) forgetPlace();
  authNotice.asking = false;
}

export function dismissAuthNotice(): void {
  authNotice.message = null;
}
