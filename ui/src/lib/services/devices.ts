/** Your devices (ADR 0175): Settings › Devices, and what each does when it starts. */
import { detectPlatform } from '#lib/domain/platform.ts';
import { deviceRows, type DeviceKind, type DeviceRow } from '#lib/domain/devices.ts';
import {
  browsers,
  inNativeApp,
  networkDevices,
  removeBrowser,
  removeDevice,
  settleDevice as settle,
} from '#lib/holo/index.ts';

export { WrongWordsError } from '#lib/holo/index.ts';

export function thisKind(): DeviceKind {
  if (!inNativeApp()) return 'website';
  return detectPlatform(navigator.userAgent, navigator.maxTouchPoints) ?? 'app';
}

export async function myDevices(): Promise<DeviceRow[]> {
  const [devices, pages] = await Promise.all([networkDevices(), browsers()]);
  return deviceRows(devices, pages);
}

/** Take one away with the 24 words. `gone` are devices it let in that should go with it. */
export async function removeRow(row: DeviceRow, gone: string[], words: string[]): Promise<void> {
  if (row.kind === 'browser') return removeBrowser(row.id, words);
  const others = (await networkDevices()).map((d) => d.key);
  await removeDevice(
    row.id,
    others.filter((key) => key !== row.id && !gone.includes(key)),
    words,
  );
}

const REMOVED = 'sp-device-removed';

export const settleDevice = (): Promise<void> =>
  settle(thisKind(), () => {
    try {
      localStorage.setItem(REMOVED, '1');
    } catch {
      // It still signs out; only the reason isn't shown.
    }
  });

/** Whether this device was just signed out because someone took it away; asked once. */
export function wasRemoved(): boolean {
  try {
    const was = localStorage.getItem(REMOVED) === '1';
    localStorage.removeItem(REMOVED);
    return was;
  } catch {
    return false;
  }
}
