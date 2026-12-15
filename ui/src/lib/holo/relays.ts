// Push relays (ADR 0150) for this browser. Approved always-on nodes wake people whose app is
// closed or whose browser account sleeps on the seed. Each device has its own notice key: a
// sender seals each notice to it, so a relay only ever forwards something it can't read. This
// file makes that key (kept in IndexedDB, where the service worker reads it), lists the relays
// and the key in the person's route, and registers this browser's push subscription with them.
import { HoloHashType, hashFrom32AndType } from '@holochain/client';
import sodium from 'libsodium-wrappers';

import { callZome, connection } from './connection.ts';

/** A relay as the directory lists it. */
interface RelayView {
  agent: Uint8Array;
  standing: string;
  founding: boolean;
}

interface Route {
  relays: Uint8Array[];
  devices: { id: string; key: Uint8Array }[];
}

/** This device's notice key: the service worker opens sealed notices with `secret`. */
export interface DeviceKey {
  id: string;
  publicKey: Uint8Array;
  secret: Uint8Array;
}

const DB = 'sp-relay';
const STORE = 'device';
const MOST_RELAYS = 3;
const MOST_DEVICES = 6;

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function stored(): Promise<DeviceKey | undefined> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const get = db.transaction(STORE).objectStore(STORE).get('me');
    get.onsuccess = () => resolve(get.result as DeviceKey | undefined);
    get.onerror = () => reject(get.error);
  });
}

async function store(key: DeviceKey): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(key, 'me');
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

/** This device's notice key, made on first use. */
export async function deviceKey(): Promise<DeviceKey> {
  const saved = await stored();
  if (saved) return saved;
  await sodium.ready;
  const pair = sodium.crypto_sign_keypair();
  const id = `web-${sodium.to_hex(sodium.randombytes_buf(5))}`;
  const key = { id, publicKey: pair.publicKey, secret: pair.privateKey };
  await store(key);
  return key;
}

/** The relays a route lists: approved ones (and those in their grace period), the founding
 *  relay first, at most three. */
export function pickRelays(all: RelayView[]): Uint8Array[] {
  return all
    .filter((r) => r.founding || r.standing === 'approved' || r.standing === 'grace')
    .sort((a, b) => Number(b.founding) - Number(a.founding))
    .slice(0, MOST_RELAYS)
    .map((r) => r.agent);
}

/** This device in the route: replaces an older entry with its id, keeps the newest six. */
export function withDevice(route: Route | null, id: string, key: Uint8Array): Route['devices'] {
  const others = (route?.devices ?? []).filter((d) => d.id !== id);
  return [...others, { id, key }].slice(-MOST_DEVICES);
}

/** List the relays and this device in the person's route and register `token` (a Web Push
 *  subscription as JSON, or a UnifiedPush endpoint) with each relay. Returns how many took it. */
export async function joinRelays(
  platform: 'web' | 'unifiedpush' | 'android' | 'ios',
  token: string,
  device?: { id: string; publicKey: Uint8Array },
): Promise<number> {
  const key = device ?? (await deviceKey());
  const relays = pickRelays(
    await callZome<RelayView[]>('directory', 'relays', 'list_relays', null),
  );
  if (relays.length === 0) return 0;
  const { ws } = await connection();
  const current = await callZome<Route | null>('directory', 'relays', 'route_of', ws.myPubKey);
  const devices = withDevice(current, key.id, hashFrom32AndType(key.publicKey, HoloHashType.Agent));
  await callZome('directory', 'relays', 'set_route', { relays, devices });
  const registration = { device: key.id, platform, token };
  const took = await Promise.all(
    relays.map((relay) =>
      callZome('directory', 'relays', 'register_with', { relay, registration })
        .then(() => 1)
        .catch(() => 0),
    ),
  );
  return took.reduce((a: number, b: number) => a + b, 0);
}
