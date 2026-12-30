/**
 * The bootstrap/relay servers of this device's own node, in the native app (ADR 0091). The
 * app tries the saved server, then the shipped list, and boots with the first that answers;
 * these read that choice and save or forget a server (both restart the app).
 */

import type { AppWebsocket } from '@holochain/client';

import { homeGateway } from './nodes.ts';

export interface NetworkServer {
  bootstrap: string;
  relay: string;
}

export interface NetworkServers {
  current: NetworkServer;
  saved: NetworkServer | null;
  shipped: NetworkServer[];
  /** Set by `SP_BOOTSTRAP_URL` (local dev, CI): Settings can't change it. */
  fixed: boolean;
  /** The one in use answered when the app started. */
  answered: boolean;
}

interface TauriWindow {
  __TAURI_INTERNALS__?: {
    invoke<T>(command: string, args?: Record<string, unknown>): Promise<T>;
  };
}

export function invoke<T>(command: string, args?: Record<string, unknown>): Promise<T> {
  const internals = (window as TauriWindow).__TAURI_INTERNALS__;
  if (!internals) return Promise.reject(new Error('Not running in the app.'));
  return internals.invoke<T>(command, args);
}

/** The servers this device knows, or null outside the app. */
export function networkServers(): Promise<NetworkServers | null> {
  return invoke<NetworkServers | null>('network_servers').catch(() => null);
}

/** Save `url` (bootstrap and relay at one address, as on our servers) and restart the app. */
export async function saveNetworkServer(url: string): Promise<void> {
  const address = new URL(url.trim());
  if (address.protocol !== 'https:') throw new Error('The address must start with https://');
  const clean = address.origin;
  await invoke<null>('plugin:hc|set_user_network_config', {
    bootstrapUrl: clean,
    relayUrl: clean,
  });
}

/** Forget the saved server and restart on the shipped list. */
export async function resetNetworkServer(): Promise<void> {
  await invoke<null>('reset_network_servers');
}

/** "Help the network" (ADR 0094): this desktop runs a bootstrap server others can reach. */
export interface HelpSettings {
  enabled: boolean;
  port: number;
  /** How other people reach it: `http(s)://host[:port]`. */
  publicUrl: string;
}

export interface HelpState {
  settings: HelpSettings;
  running: boolean;
  error: string | null;
  /** What this desktop announces in the directory while its server runs. */
  announce: NetworkServer | null;
}

/** Whether this desktop helps, or null outside the app. */
export function helpNetworkState(): Promise<HelpState | null> {
  return invoke<HelpState | null>('help_network_state').catch(() => null);
}

/** Save the choice and restart the app to apply it. */
export async function setHelpNetwork(settings: HelpSettings): Promise<void> {
  await invoke<null>('set_help_network', { settings });
}

/** What a test from outside found: reached, not reached, the port is taken here, or nobody
 * outside could test. */
export type Reach = 'yes' | 'no' | 'port_busy' | 'no_tester';

/** Ask a gateway to reach this computer at `address` (ADR 0168), before it's announced. */
export function testReach(port: number, address: string): Promise<Reach> {
  const gateway = homeGateway();
  if (!gateway) return Promise.resolve('no_tester');
  return invoke<Reach>('test_reach', { gateway, port, address });
}

/** Whether the app opens with the computer; null where it can't (phones, browsers). */
export function startsWithComputer(): Promise<boolean | null> {
  return invoke<boolean | null>('start_with_computer').catch(() => null);
}

export async function setStartsWithComputer(on: boolean): Promise<void> {
  await invoke<null>('set_start_with_computer', { on });
}

interface Announced {
  note: string;
}

/**
 * Once the device's node is connected: announce this desktop's server if it helps, and save
 * the servers other desktops announced, which the next start tries after Railway's. Best
 * effort; an older app's directory coordinator has no `list_servers`.
 */
export async function shareServers(ws: AppWebsocket): Promise<void> {
  const call = <T>(fn_name: string, payload: unknown = null): Promise<T> =>
    ws.callZome<T>({ role_name: 'directory', zome_name: 'health', fn_name, payload });
  const help = await helpNetworkState();
  if (help?.announce) await call('announce_server', JSON.stringify(help.announce));
  const heard = await call<Announced[]>('list_servers');
  await invoke<number>('remember_servers', { notes: heard.map((a) => a.note) });
}

/** What this desktop holds and how it's set (the Network page's This device tab, ADR 0132). */
export interface DeviceStorage {
  mode: 'light' | 'slice' | 'everything';
  heldBytes: number;
  limitGb: number | null;
  /** Set by `SP_STORAGE` when the app started; the page can't change it. */
  fixed: boolean;
  version: string;
}

/** This desktop's storage, or null outside the app. */
export function deviceStorage(): Promise<DeviceStorage | null> {
  return invoke<DeviceStorage>('device_storage').catch(() => null);
}

/** Save the Storage choice and limit, then restart the app to apply it. */
export async function setDeviceStorage(
  mode: DeviceStorage['mode'],
  limitGb: number | null,
): Promise<void> {
  await invoke<null>('set_device_storage', { mode, limitGb });
}

/** Whether this desktop has a newer version to install (LAUNCH.md §4). */
export interface UpdateState {
  current: string;
  available: string | null;
  /** False for builds without the update key, which never update themselves. */
  enabled: boolean;
}

/** This desktop's update state, or null outside the app (or if the check failed). */
export function checkUpdate(): Promise<UpdateState | null> {
  return invoke<UpdateState>('check_update').catch(() => null);
}

/** Android's own way to the newer app (UpdateBridge.kt): the phone downloads it and asks. */
interface UpdateBridge {
  download: () => void;
}
const phoneUpdate = (): UpdateBridge | undefined =>
  (window as { SpUpdate?: UpdateBridge }).SpUpdate;

/** Whether updating means downloading the app again, as on Android, and not a restart. */
export const updatesByDownload = (): boolean => !!phoneUpdate();

/** Desktop: download the newer version, verify its signature, install it and restart. Android:
 * start its download. */
export async function installUpdate(): Promise<void> {
  const phone = phoneUpdate();
  if (phone) return phone.download();
  await invoke<null>('install_update');
}

/** This desktop as a push relay (ADR 0150): whether it holds the relay keys. */
export interface PushRelayState {
  keys: boolean;
  possible: boolean;
  /** Where members stand on it; null before it applied. */
  standing: 'pending' | 'approved' | 'grace' | 'frozen' | null;
}

/** Null outside the desktop app. */
export function pushRelayState(): Promise<PushRelayState | null> {
  return invoke<PushRelayState>('push_relay_state').catch(() => null);
}

/** Put this desktop to the network's vote as a push relay. */
export function applyPushRelay(name: string, area: string): Promise<void> {
  return invoke<null>('apply_push_relay', { name, area }).then(() => undefined);
}

/** Save the keys the operator was given (`{ fcm, apns }`); used from the next start. */
export function setPushRelayKeys(keys: unknown): Promise<void> {
  return invoke<null>('set_push_relay_keys', { keys }).then(() => undefined);
}

/** This desktop passing calls on between phones that can't reach each other (ADR 0209). */
export interface CallRelayState {
  /** The person has it on; it runs only while members approve this computer. */
  enabled: boolean;
  running: boolean;
  error: string | null;
  port: number;
  publicUrl: string;
}

/** Null outside the desktop app. */
export function callRelayState(): Promise<CallRelayState | null> {
  return invoke<CallRelayState | null>('call_relay_state').catch(() => null);
}

/** Turn it on at `publicUrl`, or off. No restart: it runs, or not, once this resolves. */
export function setCallRelay(enabled: boolean, port: number, publicUrl: string): Promise<void> {
  return invoke<null>('set_call_relay', { enabled, port, publicUrl }).then(() => undefined);
}
