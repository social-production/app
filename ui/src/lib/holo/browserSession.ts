import { encodeHashToBase64, type CellId } from '@holochain/client';

import { gatewayApi } from './gateway.ts';
import type { DeviceSession } from './keys.ts';

/** What a browser asks its server for with its own session: cells to use, and to be forgotten. */

/**
 * A chat or private event may be on the server without this browser being let into it: another of
 * the person's browsers opened it, or this page closed between making the copy and asking. Then
 * ask, and try once more.
 */
export async function withGrant<T>(
  session: DeviceSession | undefined,
  cellId: CellId,
  call: () => Promise<T>,
): Promise<T> {
  try {
    return await call();
  } catch (error) {
    if (!session || !/unauthori[sz]ed|BadCapGrant/i.test(String(error))) throw error;
    await grantCell(session, cellId);
    return call();
  }
}

/** Being asked for now, by network: a page's reads of one chat all find it closed at once. */
const granting = new Map<string, Promise<void>>();

/** Let this browser use a cell made since it signed in. */
export function grantCell(session: DeviceSession, cellId: CellId): Promise<void> {
  const dna = encodeHashToBase64(cellId[0]);
  const asked = granting.get(dna);
  if (asked) return asked;
  const asking = gatewayApi
    .cells(session.gateway, {
      signingKey: Array.from(session.signingKey),
      deviceSecret: Array.from(session.deviceSecret),
      capSecret: Array.from(session.capSecret),
      dnaHashes: [Array.from(cellId[0])],
    })
    .then(() => undefined)
    .finally(() => granting.delete(dna));
  granting.set(dna, asking);
  return asking;
}

/** Leaving: this browser goes from the list of devices too. */
export async function forgetThisBrowser(session: DeviceSession): Promise<void> {
  await gatewayApi.forgetBrowser(session.gateway, {
    signingKey: Array.from(session.signingKey),
    deviceSecret: Array.from(session.deviceSecret),
    browser: encodeHashToBase64(session.signingKey),
  });
}
