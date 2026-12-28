import { changedPort, kindOf } from '#lib/domain/callPorts.ts';
import { nearbyAllowed } from '#lib/holo/callDoors.ts';

/**
 * Why the last silent call had no path (ADR 0200), kept on this device only and sent nowhere: how
 * many candidates of each kind went out and came in, and what became of the pairs. Never an
 * address, a name, a time or anything said.
 */
export const PATH_RECORD = 'sp.call.last-no-path';

type Counts = Record<string, number>;

export interface PathRecord {
  sent: Counts;
  received: Counts;
  /** The browser's own words, e.g. "failed / failed". */
  state: string;
  /** Pairs by state, a moment before the end: "in-progress", "waiting", "succeeded"… */
  pairs: Counts;
  /** Checks this side sent, those answered, and those that came in from the other side. */
  checks: { sent: number; answered: number; received: number };
  /** How far the outside port moved from one try to the next; empty when no router changes it. */
  moved: number[];
  /** Android: whether it lets the app reach devices near it. */
  nearby: string;
}

const list = (counts: Counts): string =>
  Object.entries(counts)
    .map(([kind, n]) => `${kind} ${n}`)
    .join(' ') || '0';

/** The record in one line, to read out or photograph. Codes, not sentences: for whoever repairs it. */
export function recordLine({ sent, received, checks, moved, nearby }: PathRecord): string {
  const parts = [
    `> ${list(sent)}`,
    `< ${list(received)}`,
    `${checks.sent}/${checks.answered}/${checks.received}`,
  ];
  if (moved.length > 0) parts.push(`+ ${moved.join(' ')}`);
  if (nearby) parts.push(`near=${nearby}`);
  return parts.join(' | ');
}

const tally = (words: string[]): Counts => {
  const counts: Counts = {};
  for (const word of words) counts[word] = (counts[word] ?? 0) + 1;
  return counts;
};
const kinds = (list: Iterable<RTCIceCandidateInit>): Counts =>
  tally([...list].map((c) => kindOf(c.candidate)));

const NOTHING = { pairs: {} as Counts, checks: { sent: 0, answered: 0, received: 0 } };

export class PathRecorder {
  private last = NOTHING;
  private port: number | null = null;
  private readonly moved: number[] = [];

  constructor(private readonly peer: RTCPeerConnection) {}

  /** Look at the pairs while they are being tried: Chrome forgets them once all have failed. */
  async look(): Promise<void> {
    const states: string[] = [];
    const checks = { sent: 0, answered: 0, received: 0 };
    (await this.peer.getStats()).forEach((stat: Record<string, unknown>) => {
      if (stat['type'] !== 'candidate-pair') return;
      states.push(String(stat['state']));
      checks.sent += Number(stat['requestsSent'] ?? 0);
      checks.answered += Number(stat['responsesReceived'] ?? 0);
      checks.received += Number(stat['requestsReceived'] ?? 0);
    });
    if (states.length > 0) this.last = { pairs: tally(states), checks };
  }

  /** The try has failed: keep what was seen, in place of the last such record. */
  async keep(
    mine: Iterable<RTCIceCandidateInit>,
    theirs: Iterable<RTCIceCandidateInit>,
  ): Promise<PathRecord> {
    this.follow(mine);
    const seen = { sent: kinds(mine), received: kinds(theirs) };
    const state = `${this.peer.iceConnectionState} / ${this.peer.connectionState}`;
    await this.look();
    const record: PathRecord = {
      ...seen,
      state,
      ...this.last,
      moved: this.moved,
      nearby: nearbyAllowed(),
    };
    this.last = NOTHING;
    localStorage.setItem(PATH_RECORD, JSON.stringify(record));
    return record;
  }

  private follow(mine: Iterable<RTCIceCandidateInit>): void {
    for (const candidate of mine) {
      if (kindOf(candidate.candidate) !== 'srflx') continue;
      const port = changedPort(candidate);
      if (port !== null && this.port !== null) this.moved.push(port - this.port);
      this.port = port;
      return;
    }
  }
}
