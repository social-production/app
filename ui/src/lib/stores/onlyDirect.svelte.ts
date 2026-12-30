/**
 * "Only call directly" (ADR 0201, its switch; owner 2026-12-29): calls never go through a relay, which
 * would learn this device's internet address. Off by default and kept on this device.
 */
const KEY = 'sp_only_direct';

function read(): boolean {
  try {
    return localStorage.getItem(KEY) === 'on';
  } catch {
    return false;
  }
}

export const onlyDirect = $state({ on: read() });

export function setOnlyDirect(on: boolean): void {
  onlyDirect.on = on;
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off');
  } catch {
    // Private windows: the choice holds until the page closes.
  }
}
