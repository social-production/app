// Push relays (ADR 0150) for this browser. Approved always-on nodes wake people whose app is
// closed or whose browser account sleeps on the seed. Each device has its own notice key: a
// sender seals each notice to it, so a relay only ever forwards something it can't read. This
// file makes that key (kept in IndexedDB, where the service worker reads it), lists the relays
// and the key in the person's route, and registers this browser's push subscription with them.
import { encodeHashToBase64, HoloHashType, hashFrom32AndType } from '@holochain/client';
import sodium from 'libsodium-wrappers';

import { callZome, connection } from './connection.ts';
import { forgetJoin, isJoined, markLeft, rememberJoin, startLeaving } from './relayMarks.ts';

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

/** Keep something where the service worker can read it. */
export async function saveForWorker(value: unknown, name: string): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(value, name);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

/** Who may ring this browser while the app is closed (ADR 0181), and what to say, for the
 *  service worker (`static/sw-calls.js`). Null: nobody. */
export function saveCallers(list: object | null): Promise<void> {
  return saveForWorker(list, 'callers');
}

/** This device's notice key, made on first use. */
export async function deviceKey(): Promise<DeviceKey> {
  const saved = await stored();
  if (saved) return saved;
  await sodium.ready;
  const pair = sodium.crypto_sign_keypair();
  const id = `web-${sodium.to_hex(sodium.randombytes_buf(5))}`;
  const key = { id, publicKey: pair.publicKey, secret: pair.privateKey };
  await saveForWorker(key, 'me');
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

/** [`joinRelays`] once for each account and token on this device. True once a relay has it. */
export async function joinOnce(...args: Parameters<typeof joinRelays>): Promise<boolean> {
  const [platform, token] = args;
  const { ws } = await connection();
  const mark = `${encodeHashToBase64(ws.myPubKey)}:${platform}:${token}`;
  if (isJoined(mark)) return true;
  if ((await joinRelays(...args)) === 0) return false;
  rememberJoin(mark);
  return true;
}

/** The person's route now, read by the person's key (their devices share it, ADR 0175). */
async function myRoute(): Promise<Route | null> {
  const person = await callZome<Uint8Array>('directory', 'identity', 'my_agent', null);
  return callZome<Route | null>('directory', 'relays', 'route_of', person);
}

/** Take this device back (ADR 0186): its line in the person's route goes, and every relay that
 *  may have its token forgets it. False while some relay hasn't answered; call again then. */
export async function leaveRelays(device?: string): Promise<boolean> {
  if (!startLeaving()) return true;
  const id = device ?? (await stored())?.id;
  if (!id) return forgetJoin();
  const [route, all] = await Promise.all([
    myRoute(),
    callZome<RelayView[]>('directory', 'relays', 'list_relays', null),
  ]);
  const relays = relaysToLeave(route?.relays ?? [], pickRelays(all));
  if (route?.devices.some((d) => d.id === id)) {
    const devices = route.devices.filter((d) => d.id !== id);
    // An account that was just closed can't write any more; the relays still forget the token.
    await callZome('directory', 'relays', 'set_route', { relays: route.relays, devices }).catch(
      () => undefined,
    );
  }
  const left = await Promise.all(
    relays.map((relay) =>
      callZome('directory', 'relays', 'unregister_with', { relay, device: id }).then(
        () => true,
        () => false,
      ),
    ),
  );
  if (!left.every(Boolean)) return false;
  markLeft();
  return true;
}

/** The relays that may hold a device's token: those in the route, and today's pick. */
export function relaysToLeave(listed: Uint8Array[], picked: Uint8Array[]): Uint8Array[] {
  const seen = new Set<string>();
  return [...listed, ...picked].filter((agent) => {
    const key = encodeHashToBase64(agent);
    return !seen.has(key) && seen.add(key);
  });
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
  // Reading the route by this device's own key found nothing, so each device that joined
  // replaced the others.
  const current = await myRoute();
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
