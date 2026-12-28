/**
 * Doors for a call's sound on the phone's own hotspot (ADR 0200, native/src/call_doors.rs). Only the
 * Android app has them: a page can't listen on another of the device's networks by itself.
 */

interface AppWindow {
  /** Android 17's permission to reach guests of the hotspot (NearbyBridge.kt). */
  SpNearby?: { state(): string; ask(): void };
  __TAURI_INTERNALS__?: { invoke<T>(command: string, args?: Record<string, unknown>): Promise<T> };
}

const app = (): AppWindow['__TAURI_INTERNALS__'] =>
  /Android/.test(navigator.userAgent) ? (window as AppWindow).__TAURI_INTERNALS__ : undefined;

/** Doors that lead to the call's socket (`address:port`); none in a browser, or without a hotspot. */
export async function openCallDoors(call: string): Promise<string[]> {
  const doors = (await app()?.invoke<string[]>('open_call_doors', { call })) ?? [];
  if (doors.length > 0) (window as AppWindow).SpNearby?.ask();
  return doors;
}

/** Whether Android lets the app reach devices near it; empty in a browser. */
export const nearbyAllowed = (): string => (window as AppWindow).SpNearby?.state() ?? '';

export function closeCallDoors(): void {
  void app()
    ?.invoke('close_call_doors')
    .catch(() => undefined);
}
