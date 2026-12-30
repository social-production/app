import { t } from '#lib/i18n/index.ts';
import {
  AppWebsocket,
  decodeHashFromBase64,
  encodeHashToBase64,
  type CellId,
} from '@holochain/client';

import { noteCall } from './active.ts';
import { askAgain } from './askAgain.ts';
import { keepAwake } from './awake.ts';
import { forgetThisBrowser, useCells, withGrant } from './browserSession.ts';
import { withHeadRetry } from './headRetry.ts';
import { relaySignals } from './incoming.ts';
import { forgetEveryAnswer, loadAnswers } from './keptAnswers.ts';
import { inTurn } from './priority.ts';
import { changesNothing, forgetSharedReads, isRead, sharedRead } from './sharedReads.ts';
import { mark, traced } from './trace.ts';
import { accountShown, deviceHasAccount, signOutOnDevice } from './device.ts';
import { gatewayApi, GatewayError } from './gateway.ts';
import { guestRead, guestSeedOf } from './guest.ts';
import {
  rememberAccount,
  rememberedAccount,
  rememberResume,
  takeEarlyResume,
} from './earlySocket.ts';
import { forgetSession, loadSession, type DeviceSession } from './keys.ts';
import { describeGateway, homeGateway, inNativeApp } from './nodes.ts';
import { leavePhonePush } from './phonePush.ts';
import { turnPushOff } from './push.ts';
import { shareServers } from './servers.ts';
import { seedOf, spaceOf } from './spaces.ts';

export type Role = 'directory' | 'project' | 'conversation';

export type ConnectionState =
  | { status: 'connecting' }
  | { status: 'signed-out' }
  | { status: 'connected'; node: string; agent: string }
  | { status: 'offline'; reason: string };

let client: AppWebsocket | undefined;
/** The browser's gateway session (absent in the native app, which signs for itself). */
let deviceSession: DeviceSession | undefined;
let pending: Promise<AppWebsocket | undefined> | undefined;
let state: ConnectionState = { status: 'connecting' };
const listeners = new Set<(state: ConnectionState) => void>();
// What this device kept for whoever was signed in here last: a page can show it at once.
const last = rememberedAccount();
if (last) void loadAnswers(last);

export function onConnectionChange(listener: (state: ConnectionState) => void): () => void {
  listeners.add(listener);
  listener(state);
  return () => listeners.delete(listener);
}

function emit(next: ConnectionState): void {
  mark(next.status);
  state = next;
  for (const listener of listeners) listener(state);
}

/** Connect using the device's own node (app) or its stored gateway session (browser). */
export function connect(): Promise<AppWebsocket | undefined> {
  if (client) return Promise.resolve(client);
  // Signed out stays signed out until a sign-in attaches (a guest's every read comes here).
  if (state.status === 'signed-out') return Promise.resolve(undefined);
  pending ??= open().finally(() => (pending = undefined));
  return pending;
}

/** A blip (a phone waking, a seed restarting) never shows an error: the app quietly tries
 * again, waiting 1, 2 and 4 s, before it says it can't connect (owner, 2026-12-02). */
const RETRY_WAITS_MS = [1000, 2000, 4000];

async function open(): Promise<AppWebsocket | undefined> {
  emit({ status: 'connecting' });
  for (let attempt = 0; ; attempt++) {
    try {
      return await openOnce();
    } catch (error) {
      if (error instanceof GatewayError && error.status === 401) return signedOut();
      const wait = RETRY_WAITS_MS[attempt];
      if (wait == null) {
        emit({ status: 'offline', reason: error instanceof Error ? error.message : String(error) });
        return undefined;
      }
      await new Promise((resolve) => setTimeout(resolve, wait));
    }
  }
}

async function openOnce(): Promise<AppWebsocket | undefined> {
  if (inNativeApp()) return await openNative();
  const gateway = homeGateway();
  if (!gateway) throw new Error('No node configured (VITE_SP_GATEWAYS).');
  const stored = await loadSession(gateway);
  if (!stored) return signedOut();
  const early = await takeEarlyResume();
  const resumed = await gatewayApi.resume(gateway, Array.from(stored.signingKey), early);
  return await attach(stored, resumed.appWsUrl, resumed.token);
}

// Back online: try again at once instead of waiting for a tap.
if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    if (state.status === 'offline') void connect();
  });
}

async function openNative(): Promise<AppWebsocket | undefined> {
  if (!(await deviceHasAccount())) return signedOut();
  return attachNative();
}

/** The device's own node, once the window is bound to the person's app (holo/device.ts).
 * Holochain's Tauri runtime injected the connection and signs our zome calls. */
export async function attachNative(beforeShow?: () => Promise<void>): Promise<AppWebsocket> {
  forgetSharedReads();
  client = await AppWebsocket.connect();
  relaySignals(client);
  // The person, not this device's own key (ADR 0175).
  const agent = encodeHashToBase64(
    await client.callZome<Uint8Array>({
      role_name: 'directory',
      zome_name: 'identity',
      fn_name: 'my_agent',
      payload: null,
    }),
  );
  await beforeShow?.();
  // As a browser does: what this device kept can then show before the connection next time.
  rememberAccount(agent);
  void loadAnswers(agent);
  await accountShown().catch((e: unknown) => console.warn('account not noted as shown:', e));
  emit({ status: 'connected', node: 'this device', agent });
  void shareServers(client).catch((e) => console.warn('bootstrap servers not shared:', e));
  return client;
}

/**
 * Use a session from sign-in (holo/account.ts) or from storage. `beforeShow` runs once
 * the socket is open but before the app is shown (e.g. writing a new person's profile).
 */
export async function attach(
  session: DeviceSession,
  appWsUrl: string,
  token: number[],
  beforeShow?: () => Promise<void>,
): Promise<AppWebsocket> {
  forgetSharedReads();
  const opened = await AppWebsocket.connect({ url: new URL(appWsUrl), token });
  await useCells(session, opened.cachedAppInfo ?? (await opened.appInfo()));
  client = opened;
  relaySignals(client);
  deviceSession = session;
  keepAwake(session.gateway, session.signingKey);
  await beforeShow?.();
  rememberAccount(session.agent);
  void loadAnswers(session.agent);
  rememberResume(session.gateway, session.signingKey);
  emit({ status: 'connected', node: describeGateway(session.gateway), agent: session.agent });
  return client;
}

/** Forget this device's session and reload. In the app, answers `false` and stays signed in while
 * other computers don't hold all of the account, unless `anyway` (ADR 0092). */
export async function signOut(anyway = false): Promise<boolean> {
  const gateway = homeGateway();
  if (inNativeApp()) {
    // Usually done before this (stores/leaving.svelte.ts); a removed device comes straight here.
    await leavePhonePush();
    if (!(await signOutOnDevice(anyway))) return false;
  } else if (gateway) {
    // No pushes for this account in this browser once signed out (ADR 0108).
    await turnPushOff().catch(() => undefined);
    // It leaves the person's list of devices too.
    if (deviceSession) await forgetThisBrowser(deviceSession).catch(() => undefined);
    await forgetSession(gateway);
    rememberAccount(null);
  }
  await forgetEveryAnswer();
  client = undefined;
  deviceSession = undefined;
  window.location.reload();
  return true;
}

/** A directory call on the open socket, before the app is shown too (`connect` would wait). */
export async function callWhileOpening<T>(zome: string, fn: string, payload: unknown): Promise<T> {
  const ws = client;
  if (!ws) throw new Error('Not signed in.');
  return withHeadRetry(() =>
    ws.callZome<T>({ role_name: 'directory', zome_name: zome, fn_name: fn, payload }),
  );
}

/** This browser's session with its server; none in the app. */
export const sessionHere = (): DeviceSession | undefined => deviceSession;

/** The signed-in person's key, if any. */
export const personHere = (): string => (state.status === 'connected' ? state.agent : '');

export const isConnecting = (): boolean => state.status === 'connecting';

/** Signed out: reads go to the gateway as a guest (guest.ts). */
export const isGuest = (): boolean => state.status === 'signed-out';

function signedOut(): undefined {
  forgetSharedReads();
  void forgetEveryAnswer();
  rememberAccount(null);
  emit({ status: 'signed-out' });
  return undefined;
}

/** A zome call on one of the person's own apps. Services call it through calls.ts. */
export async function callZome<T>(
  role: Role,
  zome: string,
  fn: string,
  payload?: unknown,
): Promise<T> {
  const ws = await connect();
  if (fn === 'my_agent') {
    // Known here: asking cost a round trip before a page could start (ADR 0173).
    if (!ws && isGuest()) throw new GatewayError(t('Sign in to continue.'), 403);
    if (state.status === 'connected' && state.agent) return decodeHashFromBase64(state.agent) as T;
  }
  if (!ws && isGuest() && role === 'directory') return guestRead<T>(undefined, zome, fn, payload);
  if (!ws) throw new Error('Not signed in.');
  try {
    const call = () =>
      traced(fn, () =>
        withHeadRetry(() =>
          ws.callZome<T>({ role_name: role, zome_name: zome, fn_name: fn, payload }),
        ),
      );
    const out = await (changesNothing(fn) ? askAgain(call) : call());
    noteCall(fn, recordActive);
    return out;
  } catch (error) {
    if (String(error).toLowerCase().includes('closed')) client = undefined; // reconnect next call
    throw error;
  }
}

/** The open socket and, in a browser, the device session (for granting new cells). */
export async function connection(): Promise<{ ws: AppWebsocket; session?: DeviceSession }> {
  const ws = await connect();
  if (!ws) throw new Error('Not signed in.');
  return deviceSession ? { ws, session: deviceSession } : { ws };
}

/** Calls not about one space: founding one, file parts (found by their own hash), and loans
 * read by person or seed wherever they are (ADR 0138). */
const UNSCOPED = new Set([
  'create_charter',
  'upload_chunk',
  'get_chunk',
  'my_loans',
  'space_loans',
  'loan_flags',
]);

/** A zome call on a specific cell (a space in the commons, or a private or chat clone). A
 * call about a space in the commons names it: `{ space, input }` (ADR 0065). */
export async function callCell<T>(
  cellId: CellId,
  zome: string,
  fn: string,
  payload?: unknown,
): Promise<T> {
  const seed = guestSeedOf(cellId);
  if (seed !== undefined)
    return sharedRead(`guest ${seed}`, `${zome}.${fn}`, payload, () =>
      guestRead<T>(seed, zome, fn, payload),
    );
  const { ws } = await connection();
  const space = spaceOf(cellId);
  const input = space && !UNSCOPED.has(fn) ? { space, input: payload ?? null } : payload;
  const cellKey = `${cellId[0].join('.')}/${cellId[1].join('.')}`;
  const ask = () =>
    ws.callZome<T>({ cell_id: cellId, zome_name: zome, fn_name: fn, payload: input });
  const once = () => traced(fn, () => withHeadRetry(() => withGrant(deviceSession, cellId, ask)));
  const call = () => (changesNothing(fn) ? askAgain(once) : once());
  // Reads for the bell, chats and rail take turns behind the open page; a write never waits.
  const out = await sharedRead(cellKey, `${zome}.${fn}`, input, () =>
    isRead(fn) ? inTurn(seedOf(cellId), call) : call(),
  );
  noteCall(fn, recordActive);
  return out;
}

/** This week's `Active` link in the directory (ADR 0095). */
const recordActive = () => callZome<boolean>('directory', 'identity', 'record_active');
