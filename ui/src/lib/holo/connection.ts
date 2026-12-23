import { t } from '#lib/i18n/index.ts';
import {
  AppWebsocket,
  CellType,
  decodeHashFromBase64,
  encodeHashToBase64,
  setSigningCredentials,
  SignalType,
  type CellId,
  type Signal,
} from '@holochain/client';

import { noteCall } from './active.ts';
import { keepAwake } from './awake.ts';
import { withHeadRetry } from './headRetry.ts';
import { inTurn } from './priority.ts';
import { forgetSharedReads, isRead, sharedRead } from './sharedReads.ts';
import { traced } from './trace.ts';
import { deviceHasAccount, signOutOnDevice } from './device.ts';
import { gatewayApi, GatewayError } from './gateway.ts';
import { guestRead, guestSeedOf } from './guest.ts';
import { rememberAccount } from './earlySocket.ts';
import { forgetSession, loadSession, type DeviceSession } from './keys.ts';
import { describeGateway, homeGateway, inNativeApp } from './nodes.ts';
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
const directListeners = new Set<(signal: DirectSignalIn) => void>();
const noticeListeners = new Set<(notice: unknown) => void>();

/** A direct signal another person's node sent to one of this person's cells (holo/signals.ts). */
export interface DirectSignalIn {
  dna: string;
  from: string;
  data: Uint8Array;
}

/** Listen for direct signals on every socket this page opens (a reconnect gets a new one). */
export function onDirectSignal(listener: (signal: DirectSignalIn) => void): () => void {
  directListeners.add(listener);
  return () => directListeners.delete(listener);
}

/** Listen for the notices other people's apps send this person (ADR 0108, holo/notices.ts). */
export function onNoticeSignal(listener: (notice: unknown) => void): () => void {
  noticeListeners.add(listener);
  return () => noticeListeners.delete(listener);
}

function relaySignals(ws: AppWebsocket): void {
  ws.on('signal', (signal: Signal) => {
    if (signal.type === SignalType.App && signal.value.zome_name === 'notices') {
      const { payload } = signal.value;
      for (const listener of noticeListeners) listener(payload);
      return;
    }
    if (signal.type !== SignalType.AppDirect) return;
    const { cell_id, from_agent, signal: data } = signal.value;
    const message = {
      dna: encodeHashToBase64(cell_id[0]),
      from: encodeHashToBase64(from_agent),
      data,
    };
    for (const listener of directListeners) listener(message);
  });
}

export function onConnectionChange(listener: (state: ConnectionState) => void): () => void {
  listeners.add(listener);
  listener(state);
  return () => listeners.delete(listener);
}

function emit(next: ConnectionState): void {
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
  const resumed = await gatewayApi.resume(gateway, Array.from(stored.signingKey));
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
  for (const cell of session.cells) {
    const cellId: CellId = [decodeHashFromBase64(cell.dna), decodeHashFromBase64(cell.agent)];
    setSigningCredentials(cellId, session);
  }
  forgetSharedReads();
  client = await AppWebsocket.connect({ url: new URL(appWsUrl), token });
  relaySignals(client);
  deviceSession = session;
  keepAwake(session.gateway, session.signingKey);
  // Project cells joined since sign-in were granted to this key too (/session/cells).
  for (const cells of Object.values(client.cachedAppInfo?.cell_info ?? {})) {
    for (const cell of cells) {
      if (cell.type === CellType.Cloned) setSigningCredentials(cell.value.cell_id, session);
    }
  }
  await beforeShow?.();
  rememberAccount(session.agent);
  emit({ status: 'connected', node: describeGateway(session.gateway), agent: session.agent });
  return client;
}

async function forgetThisBrowser(session: DeviceSession): Promise<void> {
  await gatewayApi.forgetBrowser(session.gateway, {
    signingKey: Array.from(session.signingKey),
    deviceSecret: Array.from(session.deviceSecret),
    browser: encodeHashToBase64(session.signingKey),
  });
}

/** Forget this device's session and reload. In the app, answers `false` and stays signed in while
 * other computers don't hold all of the account, unless `anyway` (ADR 0092). */
export async function signOut(anyway = false): Promise<boolean> {
  const gateway = homeGateway();
  if (inNativeApp()) {
    if (!(await signOutOnDevice(anyway))) return false;
  } else if (gateway) {
    // No pushes for this account in this browser once signed out (ADR 0108).
    await turnPushOff().catch(() => undefined);
    // It leaves the person's list of devices too.
    if (deviceSession) await forgetThisBrowser(deviceSession).catch(() => undefined);
    await forgetSession(gateway);
    rememberAccount(null);
  }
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

/** Signed out: reads go to the gateway as a guest (guest.ts). */
export const isGuest = (): boolean => state.status === 'signed-out';

function signedOut(): undefined {
  forgetSharedReads();
  rememberAccount(null);
  emit({ status: 'signed-out' });
  return undefined;
}

/** The single entry point for zome calls. Services wrap this; nothing else calls it. */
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
    const out = await call();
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
  const call = () => traced(fn, () => withHeadRetry(() => withGrant(cellId, ask)));
  // Reads for the bell, chats and rail take turns behind the open page; a write never waits.
  const out = await sharedRead(cellKey, `${zome}.${fn}`, input, () =>
    isRead(fn) ? inTurn(seedOf(cellId), call) : call(),
  );
  noteCall(fn, recordActive);
  return out;
}

/**
 * A chat or private event may be on the server without this browser being let into it: another of
 * the person's browsers opened it, or this page closed between making the copy and asking. Then
 * ask, and try once more.
 */
async function withGrant<T>(cellId: CellId, call: () => Promise<T>): Promise<T> {
  try {
    return await call();
  } catch (error) {
    if (!deviceSession || !/unauthori[sz]ed|BadCapGrant/i.test(String(error))) throw error;
    await grantCell(deviceSession, cellId);
    return call();
  }
}

/** Let this browser use a cell made since it signed in. */
export async function grantCell(session: DeviceSession, cellId: CellId): Promise<void> {
  await gatewayApi.cells(session.gateway, {
    signingKey: Array.from(session.signingKey),
    deviceSecret: Array.from(session.deviceSecret),
    capSecret: Array.from(session.capSecret),
    dnaHashes: [Array.from(cellId[0])],
  });
}

/** This week's `Active` link in the directory (ADR 0095). */
const recordActive = () => callZome<boolean>('directory', 'identity', 'record_active');
