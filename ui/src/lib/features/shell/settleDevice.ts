import { settleDevice } from '#lib/services/devices.ts';
import { connection } from '#lib/stores/connection.svelte.ts';

/** Once the page has had its turn: nothing here is worth slowing the start for. */
const AFTER_MS = 6_000;

/** What a device does once per start (ADR 0175, holo/devices.ts). Call it inside an `$effect`. */
export function settleOnce(): (() => void) | undefined {
  if (connection.current.status !== 'connected') return;
  const timer = setTimeout(() => {
    void settleDevice().catch((e) => console.warn('device not settled:', e));
  }, AFTER_MS);
  return () => clearTimeout(timer);
}
