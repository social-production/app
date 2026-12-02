import { AGREEMENT_VERSION } from '#lib/domain/agreement.ts';

/** Accepting is remembered on this device, not the network (ADR 0133), per wording version. */
const KEY = 'sp.agreement';

/** Whether this device has accepted the current community agreement. */
export function agreedOnThisDevice(): boolean {
  try {
    return Number(localStorage.getItem(KEY) ?? 0) >= AGREEMENT_VERSION;
  } catch {
    return false;
  }
}

export function rememberAgreement(): void {
  try {
    localStorage.setItem(KEY, String(AGREEMENT_VERSION));
  } catch {
    // private mode: nothing to remember
  }
}
