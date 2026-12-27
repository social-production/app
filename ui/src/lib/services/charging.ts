import {
  chooseCharging,
  phoneCharging,
  removeNetworkCopy,
  storedCopy,
  type PhoneCharging,
  type StoredCopy,
} from '#lib/holo/index.ts';

export { canHelpWhileCharging, chooseCharging } from '#lib/holo/index.ts';

/** How helping while charging goes on this phone (ADR 0183); null anywhere else. */
export async function chargingHelp(): Promise<(PhoneCharging & StoredCopy) | null> {
  const phone = phoneCharging();
  if (!phone) return null;
  return { ...phone, ...(await storedCopy(phone.limitGb, phone.freeBytes)) };
}

/** Stop helping and remove the copy: left on, the phone would only fetch it again. */
export async function removeCopy(limitGb: number): Promise<void> {
  chooseCharging(false, limitGb);
  await removeNetworkCopy();
}
