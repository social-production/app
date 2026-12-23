/**
 * The account on this device's own node, in the native app (ADR 0090). The window opens
 * unbound; these call the app's commands (native/src/account.rs), which install the hApp
 * for the phrase's agent and bind the window to it. The agent is the phrase's seed, as on
 * a gateway, so the same words are the same person everywhere (docs/IDENTITY.md).
 */

import { GatewayError } from './gateway.ts';

interface TauriWindow {
  __TAURI_INTERNALS__?: {
    invoke<T>(
      command: string,
      args?: Record<string, unknown> | Uint8Array,
      options?: { headers: Record<string, string> },
    ): Promise<T>;
  };
  __HC_TAURI_HOLOCHAIN__?: { INSTALLED_APP_ID?: string };
}

function invoke<T>(command: string, args?: Record<string, unknown>): Promise<T> {
  const internals = (window as TauriWindow).__TAURI_INTERNALS__;
  if (!internals) return Promise.reject(new Error('Not running in the app.'));
  return internals.invoke<T>(command, args);
}

/** Whether this device has an account (and, if so, the window is now bound to it). */
export async function deviceHasAccount(): Promise<boolean> {
  const has = await invoke<boolean>('account_state');
  if (has) await bound();
  return has;
}

/** Signed by the phrase's key on the device: retires a gateway's hosted copy (ADR 0092). */
export interface Retirement {
  agent: string;
  at: number;
  signature: number[];
}

interface Opened {
  agent: string;
}

/** The statement retiring hosted copies of the account of `seed`, signed on the device; it
 * also names the agent. A log-in sends it before restoring (ADR 0128). */
export function retirementOnDevice(seed: Uint8Array): Promise<Retirement> {
  return invoke<Retirement>('account_retirement', { seed: Array.from(seed) });
}

/** Create (`restore` false) or log in to (`restore` true) the account of `seed`. A log-in
 * waits for as long as the person's history takes to arrive and never starts a second chain
 * in its place (ADR 0128); `signOutOnDevice` cancels it. */
export async function openOnDevice(seed: Uint8Array, restore: boolean): Promise<Opened> {
  const opened = await invoke<Opened>('open_account', { seed: Array.from(seed), restore });
  await bound();
  return opened;
}

/** How many of the person's chains only this device is known to hold in full: the account's own,
 * and private chats and events (native/src/leaving.rs, ADR 0092). */
export interface Unsaved {
  account: number;
  private: number;
}

export const unsavedOnDevice = (): Promise<Unsaved> => invoke<Unsaved>('account_unsaved');

/** Remove the account from this device. Unless `anyway`, it stays and answers `false` while
 * other computers don't hold all of it, since the words couldn't bring that part back. */
export const signOutOnDevice = (anyway: boolean): Promise<boolean> =>
  invoke<boolean>('sign_out', { anyway });

const BIND_WAIT_MS = 10_000;

/** The plugin tells the page about a rebind with an event that can arrive after the
 * command's reply, so wait for the injected app id before opening the client. */
function bound(): Promise<void> {
  const env = (window as TauriWindow).__HC_TAURI_HOLOCHAIN__;
  if (env?.INSTALLED_APP_ID) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const done = (): void => {
      clearTimeout(timer);
      window.removeEventListener('holochain-rebound', done);
      if (env?.INSTALLED_APP_ID) resolve();
      else reject(new Error('The app did not open the account.'));
    };
    const timer = setTimeout(done, BIND_WAIT_MS);
    window.addEventListener('holochain-rebound', done);
  });
}

interface Refusal {
  status?: number;
  error?: string;
}

function refusalOf(e: unknown): GatewayError {
  const refusal = (typeof e === 'object' && e !== null ? e : {}) as Refusal;
  return new GatewayError(refusal.error ?? String(e), refusal.status ?? 503);
}

/** The gateway's `/index/<route>` answered by this desktop's own feed index
 * (native/src/feed.rs, ADR 0123). It refuses with 503 while the device runs no index or it
 * is still filling, so the caller asks a gateway instead. */
export async function deviceIndex<T>(route: string, query: Record<string, string>): Promise<T> {
  try {
    return await invoke<T>('feed_index', { route, query });
  } catch (e) {
    throw refusalOf(e);
  }
}

/** web's place lookups run by the device itself (native/src/places.rs, ADR 0093), with the
 * gateway route's parameters and answers; a refusal becomes the gateway's `GatewayError`. */
export async function deviceLocations<T>(
  route: 'search' | 'reverse' | 'ip-hint',
  query: Record<string, string>,
): Promise<T> {
  try {
    return await invoke<T>('locations', { route, query });
  } catch (e) {
    throw refusalOf(e);
  }
}

/** Put a file in this device's Downloads folder; returns where it went. The name travels in a
 * header, because the file itself is the whole message. */
export function saveToDownloads(name: string, bytes: Uint8Array): Promise<string> {
  const internals = (window as TauriWindow).__TAURI_INTERNALS__;
  if (!internals) return Promise.reject(new Error('Not running in the app.'));
  const headers = { name: encodeURIComponent(name) };
  return internals.invoke<string>('save_to_downloads', bytes, { headers });
}
