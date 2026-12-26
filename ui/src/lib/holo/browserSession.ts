import {
  CellType,
  encodeHashToBase64,
  setSigningCredentials,
  type AppInfo,
  type CellId,
} from '@holochain/client';

import { gatewayApi } from './gateway.ts';
import { saveSession, type DeviceSession } from './keys.ts';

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
  const asking = grantCells(session, [cellId]).finally(() => granting.delete(dna));
  granting.set(dna, asking);
  return asking;
}

async function grantCells(session: DeviceSession, cells: CellId[]): Promise<void> {
  await gatewayApi.cells(session.gateway, {
    signingKey: Array.from(session.signingKey),
    deviceSecret: Array.from(session.deviceSecret),
    capSecret: Array.from(session.capSecret),
    dnaHashes: cells.map(([dna]) => Array.from(dna)),
  });
}

/**
 * Sign this browser's calls to every cell of the account it opened. After a network reset those are
 * all new ones (ADR 0188) that never let this browser in: ask for them once, so that nobody has to
 * sign in again. Chats still on their way there are asked for when they are opened (`withGrant`).
 */
export async function useCells(session: DeviceSession, info: AppInfo | null): Promise<void> {
  const all = Object.values(info?.cell_info ?? {}).flat();
  const base = all.flatMap((c) => (c.type === CellType.Provisioned ? [c.value.cell_id] : []));
  const clones = all.flatMap((c) => (c.type === CellType.Cloned ? [c.value.cell_id] : []));
  const cells = [...base, ...clones];
  const asked = new Set(session.cells.map((c) => c.dna));
  if (base.some(([dna]) => !asked.has(encodeHashToBase64(dna)))) {
    await grantCells(session, cells);
    // The earlier ones stay noted: put back, the version before signs with nothing else (ADR 0198).
    const added = cells
      .map(([dna, agent]) => ({ dna: encodeHashToBase64(dna), agent: encodeHashToBase64(agent) }))
      .filter(({ dna }) => !asked.has(dna));
    session.cells = [...session.cells, ...added];
    await saveSession(session);
  }
  for (const cell of cells) setSigningCredentials(cell, session);
}

/** Leaving: this browser goes from the list of devices too. */
export async function forgetThisBrowser(session: DeviceSession): Promise<void> {
  await gatewayApi.forgetBrowser(session.gateway, {
    signingKey: Array.from(session.signingKey),
    deviceSecret: Array.from(session.deviceSecret),
    browser: encodeHashToBase64(session.signingKey),
  });
}
