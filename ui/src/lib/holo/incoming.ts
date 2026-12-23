import { encodeHashToBase64, SignalType, type AppWebsocket, type Signal } from '@holochain/client';

/** Signals arriving on whatever socket this page has open (a reconnect gets a new one). */

const directListeners = new Set<(signal: DirectSignalIn) => void>();
const noticeListeners = new Set<(notice: unknown) => void>();

/** A direct signal another person's node sent to one of this person's cells (holo/signals.ts). */
export interface DirectSignalIn {
  dna: string;
  from: string;
  data: Uint8Array;
}

/** Listen for direct signals on every socket this page opens (a reconnect gets a new one). */
export function onDirectSignal(listener: (signal: DirectSignalIn) => void): () => void {
  directListeners.add(listener);
  return () => directListeners.delete(listener);
}

/** Listen for the notices other people's apps send this person (ADR 0108, holo/notices.ts). */
export function onNoticeSignal(listener: (notice: unknown) => void): () => void {
  noticeListeners.add(listener);
  return () => noticeListeners.delete(listener);
}

export function relaySignals(ws: AppWebsocket): void {
  ws.on('signal', (signal: Signal) => {
    if (signal.type === SignalType.App && signal.value.zome_name === 'notices') {
      const { payload } = signal.value;
      for (const listener of noticeListeners) listener(payload);
      return;
    }
    if (signal.type !== SignalType.AppDirect) return;
    const { cell_id, from_agent, signal: data } = signal.value;
    const message = {
      dna: encodeHashToBase64(cell_id[0]),
      from: encodeHashToBase64(from_agent),
      data,
    };
    for (const listener of directListeners) listener(message);
  });
}
