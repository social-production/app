/**
 * The likely next ports of a mobile network (ADR 0200).
 *
 * A home router uses one outside port for everyone you talk to, so the port a STUN server sees is
 * the one the other person can use. Many mobile networks take a new outside port for each
 * destination, the next number each time: the port the server saw is then wrong for the other
 * person, but the right one is a little further on. Two servers that see neighbouring ports for
 * one socket give such a network away, and the ports after them are offered as well.
 */

/** Other customers of the network, and this call's own other checks, take some of the numbers. */
export const GUESSES = 16;

/** Two servers further apart than this say nothing about the next port. */
const NEAR = 40;

/** A guess is an ordinary candidate; its foundation starts with this, so it can be told apart. */
const MARK = '1990';

interface Parts {
  words: string[];
  ip: string;
  port: number;
  type: string;
  /** The socket it belongs to, as far as the browser says. */
  socket: string;
}

/** "candidate:<foundation> <component> <protocol> <priority> <address> <port> typ <type> …" */
function partsOf(line: string | undefined): Parts | null {
  const words = (line ?? '').trim().split(/\s+/);
  const [, component, protocol, , ip, port, , type] = words;
  if (!ip || !type || component !== '1' || protocol?.toLowerCase() !== 'udp') return null;
  const after = (name: string): string => words[words.indexOf(name) + 1] ?? '';
  const base = words.includes('raddr') ? `${after('raddr')} ${after('rport')}` : '';
  return { words, ip, port: Number(port), type, socket: `${ip} ${base}` };
}

export class LikelyPorts {
  private readonly seen = new Map<string, Set<number>>();

  /** The candidates to offer besides this one, usually none. */
  after(candidate: RTCIceCandidateInit): RTCIceCandidateInit[] {
    const parts = partsOf(candidate.candidate);
    if (parts?.type !== 'srflx' || parts.ip.includes(':')) return [];
    const ports = this.seen.get(parts.socket) ?? new Set<number>();
    this.seen.set(parts.socket, ports.add(parts.port));
    const last = Math.max(...ports);
    if (ports.size !== 2 || last - Math.min(...ports) > NEAR) return [];
    const count = Math.min(GUESSES, 65_535 - last);
    return Array.from({ length: count }, (_, i) => {
      const words = [...parts.words];
      words[0] = `candidate:${MARK}${String(i).padStart(2, '0')}`;
      words[5] = String(last + 1 + i);
      return { ...candidate, candidate: words.join(' ') };
    });
  }
}

/** What sort of candidate this is, without its address. */
export function kindOf(line: string | undefined): string {
  const [foundation, , , , ip, , , type] = (line ?? '').trim().split(/\s+/);
  if (!ip || !type || !/^(host|srflx|prflx|relay)$/.test(type)) return 'other';
  if (new RegExp(`^candidate:${MARK}\\d\\d$`).test(foundation ?? '')) return 'guess';
  if (ip.endsWith('.local')) return `${type}-hidden`;
  return ip.includes(':') ? `${type}6` : type;
}
