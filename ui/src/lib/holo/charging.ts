/**
 * "Help the network while charging" on Android (ADR 0183). What the person chose, and whether the
 * phone charges on Wi-Fi, comes from Android's side of the app (`window.SpHelp`, HelpBridge.kt),
 * which schedules the work. How much is stored comes from the node's side (native/src/charging.rs).
 * Nothing else has this bridge: iPhones, computers and browsers don't show it.
 */
import { invoke } from './servers.ts';

interface HelpBridge {
  state: () => string;
  choose: (on: boolean, limitGb: number) => void;
}

/** What Android knows. */
export interface PhoneCharging {
  on: boolean;
  limitGb: number;
  /** On the charger and on a connection that isn't counted. */
  mayHelp: boolean;
  freeBytes: number;
}

/** What the node knows, measured on this phone. */
export interface StoredCopy {
  state: 'helping' | 'full' | 'low' | 'waiting';
  copyBytes: number;
  ownBytes: number;
}

const bridge = (): HelpBridge | undefined => (window as { SpHelp?: HelpBridge }).SpHelp;

/** Whether this is a phone that can help while it charges. */
export const canHelpWhileCharging = (): boolean => !!bridge();

export function phoneCharging(): PhoneCharging | null {
  const phone = bridge();
  return phone ? (JSON.parse(phone.state()) as PhoneCharging) : null;
}

export const storedCopy = (limitGb: number, freeBytes: number): Promise<StoredCopy> =>
  invoke<StoredCopy>('charging_help', { limitGb, freeBytes });

export function chooseCharging(on: boolean, limitGb: number): void {
  bridge()?.choose(on, limitGb);
}

/** Remove what was only kept for others. */
export async function removeNetworkCopy(): Promise<void> {
  await invoke<null>('remove_network_copy');
}
