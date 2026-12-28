import { allGateways } from './nodes.ts';

/** A node that has none answers at once; one that doesn't answer isn't worth a silent call. */
const WAIT_MS = 4_000;

/**
 * A pass for this call at a node that passes sound on (ADR 0201), as a browser's ICE server; null when
 * none does. Both people ask with the same call id, which is what lets the two of them meet there.
 */
export async function callRelay(callId: string): Promise<RTCIceServer | null> {
  for (const gateway of allGateways()) {
    try {
      const answer = await fetch(new URL('/call/relay', gateway), {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ call: callId }),
        signal: AbortSignal.timeout(WAIT_MS),
      });
      if (answer.ok) return (await answer.json()) as RTCIceServer;
    } catch {
      /* The next one. */
    }
  }
  return null;
}
