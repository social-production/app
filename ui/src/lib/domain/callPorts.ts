/**
 * The likely next ports of a mobile network (ADR 0200).
 *
 * A home router uses one outside port for everyone you talk to, so the port a STUN server sees is
 * the one the other person can use. Many mobile networks take a new outside port for each
 * destination, the next number each time: the port the server saw is then wrong for the other
 * person, but the right one is a little further on. So the ports after it are offered as well.
 *
 * When both are on such networks, every guess one side tries costs it a number too, and the two have
 * to meet. If both counted upwards they would run side by side and miss each other as soon as somebody
 * else took a number. One counts up and the other down, so they cross; whether they cross *on* a number
 * depends on odd and even, so a later try has one guess more. A new try may itself shift the numbers by
 * one, so the second and third do, and the first and fourth don't: one of them fits either way.
 */

/** How many are offered; other customers of the network take some of the numbers. */
const GUESSES = 32;

/** A guess is an ordinary candidate; its foundation starts with this, so it can be told apart. */
const MARK = '1990';
const DOOR = '1991';

/** The ports to add to the one that was seen, in the order the other side tries them. */
export function guesses(caller: boolean, round: number): number[] {
  const more = round % 4 === 1 || round % 4 === 2 ? 1 : 0;
  const count = caller ? GUESSES : GUESSES - 1 + more;
  const up = Array.from({ length: count }, (_, i) => i + 1);
  return caller ? up : up.reverse();
}

/** The candidates to offer after this one: none unless a router changed its port. */
export function likelyAfter(
  candidate: RTCIceCandidateInit,
  steps: readonly number[],
): RTCIceCandidateInit[] {
  const words = (candidate.candidate ?? '').trim().split(/\s+/);
  const [, component, protocol, , ip, port, , type] = words;
  if (type !== 'srflx' || component !== '1' || protocol?.toLowerCase() !== 'udp') return [];
  // A router that keeps the device's own port is a home router, and IPv6 has none in the way.
  const own = words[words.indexOf('rport') + 1];
  if (!ip || ip.includes(':') || own === port) return [];
  return steps
    .map((step) => Number(port) + step)
    .filter((next) => next <= 65_535)
    .map((next, i) => {
      const line = [...words];
      line[0] = `candidate:${MARK}${String(i).padStart(2, '0')}`;
      line[5] = String(next);
      return { ...candidate, candidate: line.join(' ') };
    });
}

/** The outside port of a candidate whose router changed it, else null. How far it moves between
 * tries tells a network that counts from one that picks at random. */
export function changedPort(candidate: RTCIceCandidateInit): number | null {
  const words = (candidate.candidate ?? '').trim().split(/\s+/);
  const [, , protocol, , ip, port, , type] = words;
  if (type !== 'srflx' || protocol?.toLowerCase() !== 'udp' || ip?.includes(':')) return null;
  return words[words.indexOf('rport') + 1] === port ? null : Number(port);
}

/** The device's own IPv4 address and port in a candidate, if it says. */
export function ownSocket(candidate: RTCIceCandidateInit): string | null {
  const words = (candidate.candidate ?? '').trim().split(/\s+/);
  const [, component, protocol, , ip, port, , type] = words;
  if (type !== 'host' || component !== '1' || protocol?.toLowerCase() !== 'udp') return null;
  return /^\d+(\.\d+){3}$/.test(ip ?? '') ? `${ip}:${port}` : null;
}

/** The same candidate at another address of this device ("address:port"): a door on its hotspot. */
export function atDoor(candidate: RTCIceCandidateInit, door: string): RTCIceCandidateInit {
  const words = (candidate.candidate ?? '').trim().split(/\s+/);
  const [ip = '', port = ''] = door.split(':');
  words[0] = `candidate:${DOOR}${port}`;
  words[4] = ip;
  words[5] = port;
  return { ...candidate, candidate: words.join(' ') };
}

/** What sort of candidate this is, without its address. */
export function kindOf(line: string | undefined): string {
  const [foundation, , , , ip, , , type] = (line ?? '').trim().split(/\s+/);
  if (!ip || !type || !/^(host|srflx|prflx|relay)$/.test(type)) return 'other';
  if (new RegExp(`^candidate:${MARK}\\d\\d$`).test(foundation ?? '')) return 'guess';
  if (foundation?.startsWith(`candidate:${DOOR}`)) return 'door';
  if (ip.endsWith('.local')) return `${type}-hidden`;
  return ip.includes(':') ? `${type}6` : type;
}
