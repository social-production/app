/**
 * What a relay says about itself in the directory (health's `announce_relay`, ADR 0209), and which of
 * those notes count. Anyone can write one, so nothing in it is believed that can be checked: who
 * wrote it, and that its address is on the open internet.
 */
export interface RelayNote {
  /** It wakes phones now. */
  wakes: boolean;
  /** It passes calls on now. */
  calls: boolean;
  /** Where, `1.2.3.4:3478`, and the key passes are written to. The seed's has neither. */
  at: string | null;
  key: string | null;
}

/** A relay that members voted on, by its agent's key as text. */
export interface VotedRelay {
  agent: string;
  standing: string;
  founding: boolean;
}

/** A relay a call can go through. */
export interface MemberRelay {
  agent: string;
  at: string;
  key: string;
}

/**
 * `at` if it is an address on the open internet and a port. Otherwise a relay could point people's
 * browsers at something in their own home network. A name is refused too: a page can't see where one
 * leads. As `is_public_v4` in services/call_relay.
 */
export function publicAddress(at: unknown): string | null {
  const parts = typeof at === 'string' ? /^(\d+)\.(\d+)\.(\d+)\.(\d+):(\d+)$/.exec(at) : null;
  if (!parts) return null;
  const [a = 0, b = 0, c = 0, d = 0, port = 0] = parts.slice(1).map(Number);
  if ([a, b, c, d].some((n) => n > 255) || port < 1 || port > 65535) return null;
  const reserved =
    [0, 10, 127].includes(a) ||
    a >= 224 ||
    (a === 100 && b >= 64 && b < 128) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b < 32) ||
    (a === 192 && (b === 168 || (b === 0 && (c === 0 || c === 2)))) ||
    (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) ||
    (a === 203 && b === 0 && c === 113);
  // Written again from the numbers, so that `010.0.0.1` can't mean one thing here and another there.
  return reserved ? null : `${a}.${b}.${c}.${d}:${port}`;
}

export function readNote(text: string): RelayNote | null {
  let note: Record<string, unknown>;
  try {
    note = JSON.parse(text) as Record<string, unknown>;
  } catch {
    return null;
  }
  if (!note || typeof note !== 'object') return null;
  const key = note['key'];
  return {
    wakes: note['wakes'] === true,
    calls: note['calls'] === true,
    at: publicAddress(note['at']),
    // 32 bytes as base64.
    key: typeof key === 'string' && /^[A-Za-z0-9+/]{43}=$/.test(key) ? key : null,
  };
}

/** Members want it: approved, or short of support for a while. */
export const isApproved = (relay: VotedRelay): boolean =>
  relay.founding || relay.standing === 'approved' || relay.standing === 'grace';

/** The relays a call may go through: approved by members, and they say that they pass calls on. */
export function callRelays(
  voted: VotedRelay[],
  notes: { agent: string; note: string }[],
): MemberRelay[] {
  return voted.filter(isApproved).flatMap(({ agent }) => {
    const note = readNote(notes.find((n) => n.agent === agent)?.note ?? '');
    return note?.calls && note.at && note.key ? [{ agent, at: note.at, key: note.key }] : [];
  });
}
