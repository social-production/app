/**
 * The account on this device's own node, in the native app (ADR 0090). The window opens
 * unbound; these call the app's commands (native/src/account.rs), which install the hApp
 * for the phrase's agent and bind the window to it. The agent is the phrase's seed, as on
 * a gateway, so the same words are the same person everywhere (docs/IDENTITY.md).
 */

import { GatewayError, type RemovalBody, type SignedRemoval } from './gateway.ts';
import { traced } from './trace.ts';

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
  const name = ['device', command, args?.route].join(' ').trim();
  return traced(name, () => internals.invoke<T>(command, args));
}

/** Whether this device has an account (and, if so, the window is now bound to it). */
export async function deviceHasAccount(): Promise<boolean> {
  const has = await invoke<boolean>('account_state');
  if (has) await bound();
  return has;
}

interface Opened {
  agent: string;
}

/** The person's key for `seed` (base64), to ask the network whether it knows the account. */
export const keyOnDevice = (seed: Uint8Array): Promise<string> =>
  invoke<string>('account_key', { seed: Array.from(seed) });

/** Open the account of `seed`, new or not, as one of the person's devices (ADR 0175). */
export async function openOnDevice(seed: Uint8Array): Promise<Opened> {
  const opened = await invoke<Opened>('open_account', { seed: Array.from(seed) });
  await bound();
  return opened;
}

/** The app shows the account. Until then a new sign-up may take its place (native/src/opening.rs). */
export const accountShown = (): Promise<void> => invoke('account_shown');

/** A key this device will write with, for its code (ADR 0175). */
export const newDeviceKey = (): Promise<string> => invoke<string>('new_device_key');

/** Open the account a signed-in device let this one (`device`) into. */
export async function openWithPass(device: string, joining: number[]): Promise<void> {
  await invoke<Opened>('open_with_pass', { device, joining });
  await bound();
}

/** Keep the letterbox key `seed` makes. */
export const importLetterboxHere = (seed: Uint8Array): Promise<void> =>
  invoke('import_letterbox', { seed: Array.from(seed) });

/** Sign with the words that a device no longer acts for the person. */
export const signRemovalHere = (body: RemovalBody): Promise<SignedRemoval> =>
  invoke<SignedRemoval>('sign_removal', { ...body });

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
  route: 'search' | 'reverse',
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
